import { NextResponse } from "next/server";
import { getVerifiedAdmin } from "@/lib/auth";
import { scanRegionalRss } from "@/lib/radar";
import { getServiceSupabase, isServiceRoleConfigured } from "@/lib/supabase";

export async function POST() {
  const admin = await getVerifiedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }
  if (!isServiceRoleConfigured()) {
    return NextResponse.json({ error: "Supabase não configurado." }, { status: 503 });
  }

  const scanned = await scanRegionalRss(5);
  const sb = getServiceSupabase();
  let insertedCount = 0;

  if (scanned.length > 0) {
    const { data: existingIssues } = await sb
      .from("issues")
      .select("source_url");
    const usedUrls = new Set(
      ((existingIssues || []) as Array<{ source_url: string | null }>)
        .map((x) => x.source_url)
        .filter(Boolean)
    );

    const toInsert = scanned.filter((item) => !usedUrls.has(item.source_url));
    if (toInsert.length > 0) {
      const { data: inserted } = await sb
        .from("radar_queue")
        .upsert(toInsert, {
          onConflict: "source_url",
          ignoreDuplicates: true
        })
        .select("id");
      insertedCount = inserted?.length ?? 0;
    }
  }

  const { data: queue } = await sb
    .from("radar_queue")
    .select("*")
    .order("created_at", { ascending: false });

  return NextResponse.json({
    scannedCount: scanned.length,
    insertedCount,
    radarQueue: queue || []
  });
}
