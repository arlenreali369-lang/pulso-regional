import React from "react";
import type { Metadata } from "next";
import { PollPageClient } from "@/components/PollPageClient";
import { getExistingVoterHash } from "@/lib/auth";
import { loadHomeData } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const data = await loadHomeData(null);
  const question = data.activePoll?.question || "Enquete da Semana";
  return {
    title: `${question} | Pulso Regional`,
    description: "Vote na Enquete da Semana do Pulso Regional e compartilhe sua opinião sobre João Neiva, Ibiraçu e Aracruz.",
    openGraph: { title: question, description: "Vote e compartilhe no Pulso Regional.", type: "website" }
  };
}

export default async function PollPage() {
  const voterHash = await getExistingVoterHash();
  const data = await loadHomeData(voterHash);
  const related = data.issues.filter(i => i.category === "Segurança" || i.city === "Aracruz").slice(0,3);
  return <PollPageClient poll={data.activePoll} votedOptionId={data.activePoll ? data.votedPolls[data.activePoll.id] : undefined} related={related} />;
}
