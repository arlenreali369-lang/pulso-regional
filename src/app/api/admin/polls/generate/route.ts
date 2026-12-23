import { NextResponse } from "next/server";
import { getVerifiedAdmin } from "@/lib/auth";
import { CITY_CODES } from "@/lib/constants";
import { getServiceSupabase, isServiceRoleConfigured } from "@/lib/supabase";

export async function POST() {
  const admin = await getVerifiedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }
  if (!isServiceRoleConfigured()) {
    return NextResponse.json({ error: "Supabase não configurado." }, { status: 503 });
  }

  const sb = getServiceSupabase();
  const { data: topIssues } = await sb
    .from("issues")
    .select("title, category, city, votes")
    .order("votes", { ascending: false })
    .limit(4);

  const options =
    topIssues && topIssues.length >= 2
      ? topIssues.map(
          (t: { title: string; category: string; city: string }) =>
            `${t.category} (${CITY_CODES[t.city] || "3C"}): ${t.title.slice(0, 52)}${t.title.length > 52 ? "…" : ""}`
        )
      : [
          "Transporte entre as 3 cidades",
          "Saúde e atendimento digital",
          "Estradas rurais e sinalização",
          "Emprego e qualificação para jovens"
        ];

  const { data: poll, error } = await sb
    .from("polls")
    .insert({
      week_label: "Próxima semana (rascunho)",
      question:
        "Entre os assuntos mais apoiados agora nas 3 cidades, qual merece ação imediata?",
      sponsor_name: "",
      sponsor_url: "",
      status: "draft",
      origin: "Gerada automaticamente com base nas pautas mais apoiadas"
    })
    .select("*")
    .single();

  if (error || !poll) {
    return NextResponse.json(
      { error: error?.message || "Erro ao gerar rascunho." },
      { status: 500 }
    );
  }

  const { data: createdOpts } = await sb
    .from("poll_options")
    .insert(
      options.map((label, idx) => ({
        poll_id: poll.id,
        label,
        votes: 0,
        sort_order: idx + 1
      }))
    )
    .select("*");

  return NextResponse.json(
    { poll: { ...poll, options: createdOpts || [] } },
    { status: 201 }
  );
}
