import type { Metadata } from "next";
import Link from "next/link";
import React from "react";
import { IssueDetailClient } from "@/components/IssueDetailClient";
import { getExistingVoterHash } from "@/lib/auth";
import { SITE_NAME } from "@/lib/constants";
import { loadHomeData, loadIssueById } from "@/lib/data";
import { PollEmbed } from "@/components/PollEmbed";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const { issue } = await loadIssueById(id, null);
  if (!issue) {
    return { title: `Pauta não encontrada — ${SITE_NAME}` };
  }
  return {
    title: `${issue.title} — ${SITE_NAME}`,
    description: issue.summary.slice(0, 160),
    openGraph: {
      title: `${issue.title} (${issue.city})`,
      description: issue.summary.slice(0, 160),
      type: "article",
      images: issue.image_url ? [issue.image_url] : undefined
    }
  };
}

export default async function IssueDetailPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const voterHash = await getExistingVoterHash();
  const { issue, related, supported, demoMode } = await loadIssueById(
    id,
    voterHash
  );

  if (!issue) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-editorial text-2xl font-bold text-zinc-900">
          Pauta não encontrada
        </h1>
        <p className="text-sm text-zinc-600">
          Este link pode ter sido removido ou alterado.
        </p>
        <Link
          href="/"
          className="inline-block px-4 py-2 rounded-lg text-xs font-semibold bg-pulso text-white"
        >
          Voltar para a capa
        </Link>
      </div>
    );
  }

  const pollIssueIds = new Set([
    "968122ab-873f-47de-9d7b-bca309de8091",
    "84a9fbe0-3727-4621-bc45-af6479b2fe1d"
  ]);
 const  home  =  await  loadHomeData(voterHash);
  const  ad  =  pickAd(home.ads,  issue.city);
  return (
    <>
      <IssueDetailClient initialIssue={issue} related={related} initialSupported={supported} demoMode={demoMode}  ad={  ad}  />
      {home?.activePoll ? (
        <div className="mx-auto max-w-3xl px-4 pb-12">
          <PollEmbed poll={home.activePoll} votedOptionId={home.votedPolls[home.activePoll.id]} />
        </div>
      ) : null}
    </>
  );
}
function pickAd(ads: Awaited<ReturnType<typeof loadHomeData>>["ads"], city: string) {
  const active = ads.filter((ad) => ad.active !== false && ad.link);
  const byCity = active.filter((ad) => ad.city === city);
  const all = active.filter((ad) => ad.city === "Todas");
  return (
    byCity.find((ad) => ad.image_url) ??
    all.find((ad) => ad.image_url) ??
    byCity[0] ??
    all[0] ??
    null
  );
}
