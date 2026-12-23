import { NextResponse } from "next/server";
import { getVerifiedAdmin } from "@/lib/auth";
import { loadSettings } from "@/lib/data";
import { getServiceSupabase, isServiceRoleConfigured } from "@/lib/supabase";
import type { Poll, PollOption } from "@/lib/types";

export async function GET() {
  const admin = await getVerifiedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }
  if (!isServiceRoleConfigured()) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY ausente." },
      { status: 503 }
    );
  }

  const sb = getServiceSupabase();
  const [issuesRes, pollsRes, optionsRes, adsRes, radarRes, reportsRes, settings] =
    await Promise.all([
      sb
        .from("issues")
        .select("*")
        .order("featured", { ascending: false })
        .order("created_at", { ascending: false }),
      sb.from("polls").select("*").order("created_at", { ascending: false }),
      sb
        .from("poll_options")
        .select("*")
        .order("sort_order", { ascending: true }),
      sb.from("ads").select("*").order("created_at", { ascending: false }),
      sb
        .from("radar_queue")
        .select("*")
        .order("created_at", { ascending: false }),
      sb
        .from("issue_reports")
        .select("*")
        .eq("status", "pending")
        .order("created_at", { ascending: false }),
      loadSettings(true)
    ]);

  const optMap: Record<string, PollOption[]> = {};
  for (const o of (optionsRes.data || []) as PollOption[]) {
    if (!optMap[o.poll_id]) optMap[o.poll_id] = [];
    optMap[o.poll_id].push(o);
  }

  const polls: Poll[] = ((pollsRes.data || []) as Omit<Poll, "options">[]).map(
    (p) => ({
      ...p,
      options: optMap[p.id] || []
    })
  );

  return NextResponse.json({
    admin,
    issues: issuesRes.data || [],
    polls,
    ads: adsRes.data || [],
    radarQueue: radarRes.data || [],
    pendingReports: reportsRes.data || [],
    settings
  });
}
