import { NextResponse } from "next/server";
import { getVerifiedAdmin, safeExternalUrl } from "@/lib/auth";
import { getServiceSupabase, isServiceRoleConfigured } from "@/lib/supabase";

export async function PUT(req: Request) {
  const admin = await getVerifiedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }
  if (!isServiceRoleConfigured()) {
    return NextResponse.json({ error: "Supabase não configurado." }, { status: 503 });
  }

  const body = (await req.json().catch(() => null)) as {
    collab_group_url?: string;
    collab_intro?: string;
    partner_phone?: string;
    partner_message?: string;
    automation_mode?: "review" | "auto-veto";
  } | null;

  const updates: Array<{ key: string; value: unknown }> = [];
  if (typeof body?.collab_group_url === "string") {
    const clean = safeExternalUrl(body.collab_group_url);
    if (clean) updates.push({ key: "collab_group_url", value: clean });
  }
  if (typeof body?.collab_intro === "string") {
    updates.push({
      key: "collab_intro",
      value: body.collab_intro.trim().slice(0, 500)
    });
  }
  if (typeof body?.partner_phone === "string") {
    updates.push({
      key: "partner_phone",
      value: body.partner_phone.replace(/\D/g, "").slice(0, 20)
    });
  }
  if (typeof body?.partner_message === "string") {
    updates.push({
      key: "partner_message",
      value: body.partner_message.trim().slice(0, 300)
    });
  }
  if (
    body?.automation_mode === "review" ||
    body?.automation_mode === "auto-veto"
  ) {
    updates.push({ key: "automation_mode", value: body.automation_mode });
  }

  if (!updates.length) {
    return NextResponse.json(
      { error: "Nenhuma configuração válida enviada." },
      { status: 400 }
    );
  }

  const sb = getServiceSupabase();
  const { error } = await sb
    .from("app_settings")
    .upsert(
      updates.map((u) => ({
        key: u.key,
        value: u.value,
        updated_at: new Date().toISOString()
      }))
    );

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
