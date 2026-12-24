import { NextResponse } from "next/server";
import { attachVoterCookie, getOrCreateVoterRaw } from "@/lib/auth";
import { getServiceSupabase, isServiceRoleConfigured } from "@/lib/supabase";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isServiceRoleConfigured()) return NextResponse.json({ error: "Supabase não configurado no servidor." }, { status: 503 });
  const { id: pollId } = await params;
  const body = (await req.json().catch(() => null)) as { optionId?: string } | null;
  const optionId = (body?.optionId || "").trim();
  if (!pollId || !optionId) return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
  const voter = await getOrCreateVoterRaw();
  const sb = getServiceSupabase();
  const { data: option } = await sb.from("poll_options").select("id,votes").eq("id", optionId).eq("poll_id", pollId).maybeSingle();
  if (!option) return NextResponse.json({ error: "Opção não encontrada." }, { status: 404 });
  const { error: insertError } = await sb.from("poll_votes").insert({ poll_id: pollId, option_id: optionId, voter_hash: voter.hash });
  let alreadyVoted = false;
  if (insertError) {
    if (insertError.code === "23505") alreadyVoted = true;
    else return NextResponse.json({ error: "Não foi possível computar o voto." }, { status: 500 });
  } else {
    const { error: updateError } = await sb.from("poll_options").update({ votes: (option.votes || 0) + 1 }).eq("id", optionId);
    if (updateError) return NextResponse.json({ error: "Não foi possível computar o voto." }, { status: 500 });
  }
  const [pollRes, optsRes] = await Promise.all([
    sb.from("polls").select("*").eq("id", pollId).maybeSingle(),
    sb.from("poll_options").select("*").eq("poll_id", pollId).order("sort_order", { ascending: true })
  ]);
  const poll = pollRes.data ? { ...pollRes.data, options: optsRes.data || [] } : null;
  const res = NextResponse.json({ ok: true, alreadyVoted, poll });
  if (voter.isNew) attachVoterCookie(res, voter.raw);
  return res;
}
