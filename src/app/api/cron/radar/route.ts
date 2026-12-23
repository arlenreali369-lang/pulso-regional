import { NextResponse } from "next/server";
import { scanRegionalRss } from "@/lib/radar";
import { getServiceSupabase, isServiceRoleConfigured } from "@/lib/supabase";

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");
  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }
  if (!isServiceRoleConfigured()) {
    return NextResponse.json({ skipped: true, reason: "Supabase não configurado" });
  }

  const scanned = await scanRegionalRss(6);
  const sb = getServiceSupabase();
  let insertedCount = 0;

  if (scanned.length > 0) {
    const { data: inserted } = await sb
      .from("radar_queue")
      .upsert(scanned, { onConflict: "source_url", ignoreDuplicates: true })
      .select("id");
    insertedCount = inserted?.length ?? 0;
  }

  return NextResponse.json({
    ok: true,
    scannedCount: scanned.length,
    insertedCount
  });
}
