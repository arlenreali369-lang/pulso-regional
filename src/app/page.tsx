import React from "react";
import { PublicHomeClient } from "@/components/PublicHomeClient";
import { getExistingVoterHash } from "@/lib/auth";
import { loadHomeData } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const voterHash = await getExistingVoterHash();
  const data = await loadHomeData(voterHash);
  return <PublicHomeClient initialData={data} />;
}
