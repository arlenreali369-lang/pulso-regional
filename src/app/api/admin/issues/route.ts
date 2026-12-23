import { NextResponse } from "next/server";
import { getVerifiedAdmin, safeExternalUrl } from "@/lib/auth";
import { COVER_STYLES } from "@/lib/constants";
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
    title?: string;
    summary?: string;
    city?: string;
    category?: string;
    status?: string;
    goal?: number;
    featured?: boolean;
    source_url?: string;
    image_url?: string | null;
    image_credit?: string;
  } | null;

  const title = (body?.title || "").trim().slice(0, 180);
  const summary = (body?.summary || "").trim().slice(0, 2000);
  if (!title || !summary) {
    return NextResponse.json(
      { error: "Título e texto são obrigatórios." },
      { status: 400 }
    );
  }

  const sb = getServiceSupabase();
  if (body?.featured) {
    await sb.from("issues").update({ featured: false }).eq("featured", true);
  }

  const sourceUrl = safeExternalUrl(body?.source_url);
  const imageUrl = safeExternalUrl(body?.image_url);
  const coverStyle =
    COVER_STYLES[Math.floor(Math.random() * COVER_STYLES.length)];

  const { data, error } = await sb
    .from("issues")
    .insert({
      title,
      summary,
      city: body?.city || "Regional",
      category: body?.category || "Economia",
      status: body?.status || "Em alta",
      goal: Math.max(20, Math.min(100000, Number(body?.goal) || 300)),
      featured: Boolean(body?.featured),
      votes: 0,
      source_type: sourceUrl.includes("instagram")
        ? "Instagram (crédito)"
        : "Redação / Adm",
      source_url: sourceUrl || null,
      source_label: "Publicada pela Área Adm",
      image_url: imageUrl || null,
      image_credit:
        (body?.image_credit || "").trim() ||
        (imageUrl ? "Foto enviada" : "Capa editorial Pulso Regional"),
      cover_style: coverStyle
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ issue: data }, { status: 201 });
}
