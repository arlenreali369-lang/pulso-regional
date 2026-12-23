import { NextResponse } from "next/server";
import { getServiceSupabase, isServiceRoleConfigured } from "@/lib/supabase";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isServiceRoleConfigured()) {
    return NextResponse.json(
      { error: "Supabase não configurado no servidor." },
      { status: 503 }
    );
  }

  const { id } = await params;
  const body = (await req.json().catch(() => null)) as {
    author?: string;
    area?: string;
    text?: string;
  } | null;

  const author = (body?.author || "").trim().slice(0, 60) || "Morador(a)";
  const area = (body?.area || "").trim().slice(0, 80);
  const text = (body?.text || "").trim().slice(0, 400);

  if (!area || text.length < 5) {
    return NextResponse.json(
      { error: "Informe seu bairro/cidade e um relato válido." },
      { status: 400 }
    );
  }

  const sb = getServiceSupabase();
  const { data, error } = await sb
    .from("issue_reports")
    .insert({ issue_id: id, author, area, text, status: "pending" })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json(
      { error: "Erro ao salvar relato." },
      { status: 500 }
    );
  }

  return NextResponse.json({ report: data, message: "Relato recebido e aguardando moderação." }, { status: 201 });
}
