import { NextResponse } from "next/server";
import { attachVoterCookie, getOrCreateVoterRaw } from "@/lib/auth";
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

  const { id: pollId } = await params;
  const body = (await req.json().catch(() => null)) as {
    optionId?: string;
  } | null;

  const optionId = (body?.optionId || "").trim();
  if (!pollId || !optionId) {
    return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
  }

  const voter = await getOrCreateVoterRaw();
  const sb = getServiceSupabase();

  const { data: castOk, error } = await sb.rpc("cast_poll_vote", {
    p_poll_id: pollId,
    p_option_id: optionId,
    p_voter_hash: voter.hash
  });

  if (error) {
    return NextResponse.json(
      { error: "Não foi possível computar o voto." },
      { status: 500 }
    );
  }

  const [pollRes, optsRes] = await Promise.all([
    sb.from("polls").select("*").eq("id", pollId).maybeSingle(),
    sb
      .from("poll_options")
      .select("*")
      .eq("poll_id", pollId)
      .order("sort_order", { ascending: true })
  ]);

  const poll = pollRes.data
    ? { ...pollRes.data, options: optsRes.data || [] }
    : null;

  const res = NextResponse.json({
    ok: true,
    alreadyVoted: !castOk,
    poll
  });

  if (voter.isNew) attachVoterCookie(res, voter.raw);
  return res;
}
