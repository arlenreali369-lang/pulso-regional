import { NextResponse } from "next/server";
import { getVerifiedAdmin } from "@/lib/auth";
import { getServiceSupabase, isServiceRoleConfigured } from "@/lib/supabase";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getVerifiedAdmin();
  if (!admin) return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  if (!isServiceRoleConfigured()) {
    return NextResponse.json({ error: "SUPABASE_SERVICE_ROLE_KEY ausente." }, { status: 503 });
  }
  const { id } = await params;
  const body = (await req.json().catch(() => null)) as { status?: string } | null;
  if (body?.status !== "approved" && body?.status !== "rejected") {
    return NextResponse.json({ error: "Status inválido." }, { status: 400 });
  }
  const sb = getServiceSupabase();
  const { data, error } = await sb
    .from("issue_reports")
    .update({ status: body.status })
    .eq("id", id)
    .select("*")
    .single();
  if (error) return NextResponse.json({ error: "Erro ao moderar relato." }, { status: 500 });
  return NextResponse.json({ report: data });
}
