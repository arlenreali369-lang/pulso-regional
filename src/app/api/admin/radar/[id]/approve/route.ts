import { NextResponse } from "next/server";
import { getVerifiedAdmin } from "@/lib/auth";
import { COVER_STYLES } from "@/lib/constants";
import { getServiceSupabase, isServiceRoleConfigured } from "@/lib/supabase";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getVerifiedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }
  if (!isServiceRoleConfigured()) {
    return NextResponse.json({ error: "Supabase não configurado." }, { status: 503 });
  }

  const { id } = await params;
  const body = (await req.json().catch(() => null)) as {
    title?: string;
    summary?: string;
  } | null;

  const sb = getServiceSupabase();
  const { data: item, error: fetchErr } = await sb
    .from("radar_queue")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (fetchErr || !item) {
    return NextResponse.json(
      { error: "Item do Radar não encontrado." },
      { status: 404 }
    );
  }

  const coverStyle =
    COVER_STYLES[Math.floor(Math.random() * COVER_STYLES.length)];

  const { data: issue, error: insErr } = await sb
    .from("issues")
    .insert({
      title: (body?.title || item.detected_title).trim(),
      summary: (body?.summary || item.suggested_summary).trim(),
      city: item.city,
      category: item.category,
      status: "Em alta",
      featured: false,
      votes: 0,
      goal: 300,
      source_type: item.channel,
      source_url: item.source_url || null,
      source_label: item.origin || "Radar Diário",
      image_url: null,
      image_credit: "Capa editorial Pulso Regional",
      cover_style: coverStyle
    })
    .select("*")
    .single();

  if (insErr) {
    return NextResponse.json({ error: insErr.message }, { status: 500 });
  }

  await sb.from("radar_queue").delete().eq("id", id);
  return NextResponse.json({ issue }, { status: 201 });
}
