export type City = "João Neiva" | "Ibiraçu" | "Aracruz" | "Regional";
export type AdCity = "Todas" | "João Neiva" | "Ibiraçu" | "Aracruz";
export type Category =
  | "Saúde"
  | "Estradas"
  | "Transporte"
  | "Educação"
  | "Segurança"
  | "Economia"
  | "Política"
  | "Cultura"
  | "Meio Ambiente"
  | "Esporte";
export type IssueStatus = "Em alta" | "Em análise" | "Encaminhada" | "Concluída";
export type AutomationMode = "review" | "auto-veto";

export interface IssueReport {
  id: string;
  issue_id: string;
  author: string;
  area: string;
  text: string;
  status?: "pending" | "approved" | "rejected";
  created_at: string;
}

export interface Issue {
  id: string;
  title: string;
  summary: string;
  city: City;
  category: Category;
  status: IssueStatus;
  featured: boolean;
  votes: number;
  goal: number;
  source_type: string;
  source_url: string | null;
  source_label: string;
  image_url: string | null;
  image_credit: string;
  cover_style: string;
  created_at: string;
  report_count?: number;
  reports?: IssueReport[];
}

export interface PollOption {
  id: string;
  poll_id: string;
  label: string;
  votes: number;
  sort_order: number;
}

export interface Poll {
  id: string;
  week_label: string;
  question: string;
  sponsor_name: string;
  sponsor_url: string;
  sponsor_clicks: number;
  status: "active" | "draft" | "archived";
  origin: string;
  created_at: string;
  closed_at: string | null;
  options: PollOption[];
}

export interface Ad {
  id: string;
  company: string;
  tagline: string;
  city: AdCity;
  cta: string;
  link: string;
  valid_until: string;
  image_url: string | null;
  clicks: number;
  active: boolean;
  created_at: string;
}

export interface RadarItem {
  id: string;
  channel: string;
  detected_title: string;
  suggested_summary: string;
  city: City;
  category: Category;
  origin: string;
  source_url: string;
  created_at: string;
}

export interface AppSettings {
  collab_group_url: string;
  collab_intro: string;
  partner_phone: string;
  partner_message: string;
  automation_mode: AutomationMode;
}

export interface MediaKitStats {
  issues: number;
  totalSupports: number;
  totalPollVotes: number;
  totalBrandClicks: number;
}

export interface HomePayload {
  demoMode: boolean;
  issues: Issue[];
  activePoll: Poll | null;
  archivedPolls: Poll[];
  ads: Ad[];
  settings: Omit<AppSettings, "automation_mode">;
  mediaKit: MediaKitStats;
  supportedIssueIds: string[];
  votedPolls: Record<string, string>;
}
