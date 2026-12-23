import { NextResponse } from "next/server";
import { getVerifiedAdmin, safeExternalUrl } from "@/lib/auth";
import { getServiceSupabase, isServiceRoleConfigured } from "@/lib/supabase";

export async function POST(req: Request) {
  const admin = await getVerifiedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }
  if (!isServiceRoleConfigured()) {
    return NextResponse.json({ error: "Supabase não configurado." }, { status: 503 });
  }

  const body = (await req.json().catch(() => null)) as {
    week_label?: string;
    question?: string;
    sponsor_name?: string;
    sponsor_url?: string;
    options?: string[];
    publishNow?: boolean;
  } | null;

  const question = (body?.question || "").trim();
  const options = (body?.options || [])
    .map((o) => o.trim())
    .filter(Boolean)
    .slice(0, 4);

  if (!question || options.length < 2) {
    return NextResponse.json(
      { error: "Informe a pergunta e pelo menos 2 opções." },
      { status: 400 }
    );
  }

  const sb = getServiceSupabase();
  const status = body?.publishNow ? "active" : "draft";

  if (status === "active") {
    await sb
      .from("polls")
      .update({ status: "archived", closed_at: new Date().toISOString() })
      .eq("status", "active");
  }

  const { data: poll, error } = await sb
    .from("polls")
    .insert({
      week_label: (body?.week_label || "Nova semana").trim(),
      question,
      sponsor_name: (body?.sponsor_name || "").trim(),
      sponsor_url: safeExternalUrl(body?.sponsor_url),
      status,
      origin: "Painel Adm"
    })
    .select("*")
    .single();

  if (error || !poll) {
    return NextResponse.json(
      { error: error?.message || "Erro ao criar enquete." },
      { status: 500 }
    );
  }

  const { data: createdOpts } = await sb
    .from("poll_options")
    .insert(
      options.map((label, idx) => ({
        poll_id: poll.id,
        label,
        votes: 0,
        sort_order: idx + 1
      }))
    )
    .select("*");

  return NextResponse.json(
    { poll: { ...poll, options: createdOpts || [] } },
    { status: 201 }
  );
}
