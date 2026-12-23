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
    company?: string;
    tagline?: string;
    city?: string;
    cta?: string;
    link?: string;
    valid_until?: string;
    image_url?: string | null;
  } | null;

  const company = (body?.company || "").trim().slice(0, 120);
  const tagline = (body?.tagline || "").trim().slice(0, 260);
  const link = safeExternalUrl(body?.link) || "https://wa.me/5527999990000";

  if (!company || !tagline) {
    return NextResponse.json(
      { error: "Informe nome da empresa e texto do anúncio." },
      { status: 400 }
    );
  }

  const sb = getServiceSupabase();
  const { data, error } = await sb
    .from("ads")
    .insert({
      company,
      tagline,
      city: body?.city || "Todas",
      cta: (body?.cta || "Entrar em contato").trim().slice(0, 40),
      link,
      valid_until: (body?.valid_until || "A combinar").trim().slice(0, 40),
      image_url: safeExternalUrl(body?.image_url) || null,
      clicks: 0,
      active: true
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ad: data }, { status: 201 });
}
