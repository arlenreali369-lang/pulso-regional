import { NextResponse } from "next/server";
import { getServiceSupabase, isServiceRoleConfigured } from "@/lib/supabase";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isServiceRoleConfigured()) {
    return NextResponse.json({ clicks: 0 });
  }
  const { id } = await params;
  const sb = getServiceSupabase();
  const { data, error } = await sb.rpc("increment_ad_click", {
    p_ad_id: id
  });
  if (error) {
    return NextResponse.json({ error: "Erro ao contabilizar clique." }, { status: 500 });
  }
  return NextResponse.json({ clicks: Number(data ?? 0) });
}
