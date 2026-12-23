import { NextResponse } from "next/server";
import { getVerifiedAdmin, safeExternalUrl } from "@/lib/auth";
import { getServiceSupabase, isServiceRoleConfigured } from "@/lib/supabase";

export async function PATCH(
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
    status?: "active" | "draft" | "archived";
    sponsor_name?: string;
    sponsor_url?: string;
    question?: string;
    week_label?: string;
  } | null;

  const sb = getServiceSupabase();
  if (body?.status === "active") {
    await sb
      .from("polls")
      .update({ status: "archived", closed_at: new Date().toISOString() })
      .eq("status", "active")
      .neq("id", id);
  }

  const updateData: Record<string, unknown> = {};
  if (body?.status) {
    updateData.status = body.status;
    if (body.status === "archived") {
      updateData.closed_at = new Date().toISOString();
    }
  }
  if (typeof body?.sponsor_name === "string") {
    updateData.sponsor_name = body.sponsor_name.trim();
  }
  if (typeof body?.sponsor_url === "string") {
    updateData.sponsor_url = safeExternalUrl(body.sponsor_url);
  }
  if (typeof body?.question === "string" && body.question.trim()) {
    updateData.question = body.question.trim();
  }
  if (typeof body?.week_label === "string" && body.week_label.trim()) {
    updateData.week_label = body.week_label.trim();
  }

  const { data, error } = await sb
    .from("polls")
    .update(updateData)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ poll: data });
}

export async function DELETE(
  _req: Request,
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
  const sb = getServiceSupabase();
  const { error } = await sb.from("polls").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
