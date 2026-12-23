import { NextResponse } from "next/server";
import { getVerifiedAdmin } from "@/lib/auth";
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
    status?: string;
    featured?: boolean;
    title?: string;
    summary?: string;
    goal?: number;
  } | null;

  const sb = getServiceSupabase();
  if (body?.featured === true) {
    await sb.from("issues").update({ featured: false }).eq("featured", true);
  }

  const updateData: Record<string, unknown> = {};
  if (body?.status) updateData.status = body.status;
  if (typeof body?.featured === "boolean") updateData.featured = body.featured;
  if (body?.title) updateData.title = body.title.trim().slice(0, 180);
  if (body?.summary) updateData.summary = body.summary.trim().slice(0, 2000);
  if (typeof body?.goal === "number") {
    updateData.goal = Math.max(20, Math.min(100000, body.goal));
  }

  const { data, error } = await sb
    .from("issues")
    .update(updateData)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ issue: data });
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
  const { error } = await sb.from("issues").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
