import {
  DEFAULT_SETTINGS,
  FALLBACK_ADS,
  FALLBACK_ISSUES,
  FALLBACK_POLL
} from "./constants";
import { getPublicSupabase, getServiceSupabase, isServiceRoleConfigured, isSupabaseConfigured } from "./supabase";
import type {
  Ad,
  AppSettings,
  HomePayload,
  Issue,
  IssueReport,
  MediaKitStats,
  Poll,
  PollOption
} from "./types";

function parseSettingsRows(
  rows: Array<{ key: string; value: unknown }> | null
): AppSettings {
  const s: AppSettings = { ...DEFAULT_SETTINGS };
  if (!rows) return s;
  for (const row of rows) {
    const val = row.value;
    if (row.key === "collab_group_url" && typeof val === "string") {
      s.collab_group_url = val;
    } else if (row.key === "collab_intro" && typeof val === "string") {
      s.collab_intro = val;
    } else if (row.key === "partner_phone" && typeof val === "string") {
      s.partner_phone = val;
    } else if (row.key === "partner_message" && typeof val === "string") {
      s.partner_message = val;
    } else if (
      row.key === "automation_mode" &&
      (val === "review" || val === "auto-veto")
    ) {
      s.automation_mode = val;
    }
  }
  return s;
}

export async function loadSettings(includePrivate = false): Promise<AppSettings> {
  if (!isSupabaseConfigured()) return { ...DEFAULT_SETTINGS };
  try {
    const sb =
      includePrivate && isServiceRoleConfigured()
        ? getServiceSupabase()
        : getPublicSupabase();
    const { data } = await sb.from("app_settings").select("key, value");
    return parseSettingsRows(data as Array<{ key: string; value: unknown }> | null);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function buildMediaKit(
  issues: Issue[],
  polls: Poll[],
  ads: Ad[]
): MediaKitStats {
  const totalSupports = issues.reduce((acc, i) => acc + (i.votes || 0), 0);
  const totalPollVotes = polls.reduce(
    (acc, p) => acc + p.options.reduce((s, o) => s + (o.votes || 0), 0),
    0
  );
  const adClicks = ads.reduce((acc, a) => acc + (a.clicks || 0), 0);
  const sponsorClicks = polls.reduce(
    (acc, p) => acc + (p.sponsor_clicks || 0),
    0
  );
  return {
    issues: issues.length,
    totalSupports,
    totalPollVotes,
    totalBrandClicks: adClicks + sponsorClicks
  };
}

export async function loadHomeData(
  voterHash: string | null
): Promise<HomePayload> {
  if (!isSupabaseConfigured()) {
    const { automation_mode: _ignored, ...publicSettings } = DEFAULT_SETTINGS;
    void _ignored;
    return {
      demoMode: true,
      issues: FALLBACK_ISSUES,
      activePoll: FALLBACK_POLL,
      archivedPolls: [],
      ads: FALLBACK_ADS,
      settings: publicSettings,
      mediaKit: buildMediaKit(FALLBACK_ISSUES, [FALLBACK_POLL], FALLBACK_ADS),
      supportedIssueIds: [],
      votedPolls: {}
    };
  }

  try {
    const sb = getPublicSupabase();
    const [issuesRes, reportsCountRes, pollsRes, optionsRes, adsRes, settingsRes] =
      await Promise.all([
        sb
          .from("issues")
          .select("*")
          .order("featured", { ascending: false })
          .order("votes", { ascending: false }),
        sb.from("issue_reports").select("issue_id").eq("status", "approved"),
        sb
          .from("polls")
          .select("*")
          .in("status", ["active", "archived"])
          .order("created_at", { ascending: false }),
        sb
          .from("poll_options")
          .select("*")
          .order("sort_order", { ascending: true }),
        sb
          .from("ads")
          .select("*")
          .eq("active", true)
          .order("created_at", { ascending: false }),
        sb.from("app_settings").select("key, value")
      ]);

    const countMap: Record<string, number> = {};
    for (const r of (reportsCountRes.data || []) as Array<{ issue_id: string }>) {
      countMap[r.issue_id] = (countMap[r.issue_id] || 0) + 1;
    }

    const issues: Issue[] = ((issuesRes.data || []) as Issue[]).map((it) => ({
      ...it,
      report_count: countMap[it.id] || 0
    }));

    const optionsByPoll: Record<string, PollOption[]> = {};
    for (const opt of (optionsRes.data || []) as PollOption[]) {
      if (!optionsByPoll[opt.poll_id]) optionsByPoll[opt.poll_id] = [];
      optionsByPoll[opt.poll_id].push(opt);
    }

    const polls: Poll[] = ((pollsRes.data || []) as Omit<Poll, "options">[]).map(
      (p) => ({
        ...p,
        options: optionsByPoll[p.id] || []
      })
    );

    const activePoll = polls.find((p) => p.status === "active") || null;
    const archivedPolls = polls.filter((p) => p.status === "archived");
    const ads = (adsRes.data || []) as Ad[];
    const parsedSettings = parseSettingsRows(
      settingsRes.data as Array<{ key: string; value: unknown }> | null
    );
    const { automation_mode: _ignored, ...publicSettings } = parsedSettings;
    void _ignored;

    let supportedIssueIds: string[] = [];
    const votedPolls: Record<string, string> = {};

    if (voterHash && isServiceRoleConfigured()) {
      const adminSb = getServiceSupabase();
      const [supRes, voteRes] = await Promise.all([
        adminSb
          .from("issue_supports")
          .select("issue_id")
          .eq("voter_hash", voterHash),
        adminSb
          .from("poll_votes")
          .select("poll_id, option_id")
          .eq("voter_hash", voterHash)
      ]);
      supportedIssueIds = ((supRes.data || []) as Array<{ issue_id: string }>).map(
        (x) => x.issue_id
      );
      for (const v of (voteRes.data || []) as Array<{
        poll_id: string;
        option_id: string;
      }>) {
        votedPolls[v.poll_id] = v.option_id;
      }
    }

    // Se houver ads pausados com cliques, contabilizar via publicAds já basta para capa
    return {
      demoMode: false,
      issues,
      activePoll,
      archivedPolls,
      ads,
      settings: publicSettings,
      mediaKit: buildMediaKit(issues, polls, ads),
      supportedIssueIds,
      votedPolls
    };
  } catch {
    const { automation_mode: _ignored, ...publicSettings } = DEFAULT_SETTINGS;
    void _ignored;
    return {
      demoMode: true,
      issues: FALLBACK_ISSUES,
      activePoll: FALLBACK_POLL,
      archivedPolls: [],
      ads: FALLBACK_ADS,
      settings: publicSettings,
      mediaKit: buildMediaKit(FALLBACK_ISSUES, [FALLBACK_POLL], FALLBACK_ADS),
      supportedIssueIds: [],
      votedPolls: {}
    };
  }
}

export async function loadIssueById(
  id: string,
  voterHash: string | null
): Promise<{
  demoMode: boolean;
  issue: Issue | null;
  related: Issue[];
  supported: boolean;
  settings: Omit<AppSettings, "automation_mode">;
}> {
  if (!isSupabaseConfigured()) {
    const { automation_mode: _ignored, ...publicSettings } = DEFAULT_SETTINGS;
    void _ignored;
    const found = FALLBACK_ISSUES.find((i) => i.id === id) || null;
    const related = found
      ? FALLBACK_ISSUES.filter(
          (i) =>
            i.id !== found.id &&
            (i.city === found.city || i.category === found.category)
        ).slice(0, 2)
      : [];
    return {
      demoMode: true,
      issue: found,
      related,
      supported: false,
      settings: publicSettings
    };
  }

  try {
    const sb = getPublicSupabase();
    const [issueRes, reportsRes, allIssuesRes, settingsRes] = await Promise.all([
      sb.from("issues").select("*").eq("id", id).maybeSingle(),
      sb
        .from("issue_reports")
        .select("*")
        .eq("issue_id", id)
        .eq("status", "approved")
        .order("created_at", { ascending: false }),
      sb.from("issues").select("*").neq("id", id).limit(20),
      sb.from("app_settings").select("key, value")
    ]);

    const rawIssue = issueRes.data as Issue | null;
    const parsedSettings = parseSettingsRows(
      settingsRes.data as Array<{ key: string; value: unknown }> | null
    );
    const { automation_mode: _ignored, ...publicSettings } = parsedSettings;
    void _ignored;

    if (!rawIssue) {
      return {
        demoMode: false,
        issue: null,
        related: [],
        supported: false,
        settings: publicSettings
      };
    }

    const issue: Issue = {
      ...rawIssue,
      reports: (reportsRes.data || []) as IssueReport[]
    };

    const related = ((allIssuesRes.data || []) as Issue[])
      .filter((i) => i.city === issue.city || i.category === issue.category)
      .slice(0, 2);

    let supported = false;
    if (voterHash && isServiceRoleConfigured()) {
      const adminSb = getServiceSupabase();
      const { data } = await adminSb
        .from("issue_supports")
        .select("id")
        .eq("issue_id", id)
        .eq("voter_hash", voterHash)
        .maybeSingle();
      supported = Boolean(data);
    }

    return {
      demoMode: false,
      issue,
      related,
      supported,
      settings: publicSettings
    };
  } catch {
    const { automation_mode: _ignored, ...publicSettings } = DEFAULT_SETTINGS;
    void _ignored;
    return {
      demoMode: true,
      issue: null,
      related: [],
      supported: false,
      settings: publicSettings
    };
  }
}
