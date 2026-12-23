import { NextResponse } from "next/server";
import { attachVoterCookie, getOrCreateVoterRaw } from "@/lib/auth";
import { getServiceSupabase, isServiceRoleConfigured } from "@/lib/supabase";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isServiceRoleConfigured()) {
    return NextResponse.json(
      { error: "Supabase não configurado no servidor." },
      { status: 503 }
    );
  }

  const { id } = await params;
  if (!id) {
    return NextResponse.json({ error: "ID inválido." }, { status: 400 });
  }

  const voter = await getOrCreateVoterRaw();
  const sb = getServiceSupabase();

  const { data, error } = await sb.rpc("toggle_issue_support", {
    p_issue_id: id,
    p_voter_hash: voter.hash
  });

  if (error) {
    return NextResponse.json(
      { error: "Não foi possível registrar o apoio." },
      { status: 500 }
    );
  }

  const row = Array.isArray(data) ? data[0] : data;
  const res = NextResponse.json({
    supported: Boolean(row?.supported),
    votes: Number(row?.votes ?? 0)
  });

  if (voter.isNew) attachVoterCookie(res, voter.raw);
  return res;
}
