import type { AppSettings, Category, City, Issue, IssueStatus, Poll, Ad } from "./types";

export const CITIES: City[] = ["João Neiva", "Ibiraçu", "Aracruz", "Regional"];
export const FILTER_CITIES = ["Todas", "João Neiva", "Ibiraçu", "Aracruz"] as const;
export const CATEGORIES: Category[] = [
  "Saúde",
  "Estradas",
  "Transporte",
  "Educação",
  "Segurança",
  "Economia",
  "Política",
  "Cultura",
  "Meio Ambiente",
  "Esporte"
];
export const STATUS_FLOW: IssueStatus[] = [
  "Em alta",
  "Em análise",
  "Encaminhada",
  "Concluída"
];
export const COVER_STYLES = [
  "editorial-cover",
  "editorial-cover-alt",
  "editorial-cover-warm"
] as const;

export const CITY_CODES: Record<string, string> = {
  "João Neiva": "JN",
  "Ibiraçu": "IB",
  "Aracruz": "AR",
  Regional: "3C"
};

export const SITE_NAME = "Pulso Regional";
export const SITE_SLOGAN =
  "O que move João Neiva, Ibiraçu e Aracruz — em um só clique.";

export const DEFAULT_SETTINGS: AppSettings = {
  collab_group_url: "https://chat.whatsapp.com/TROQUE-PELO-LINK-DO-SEU-GRUPO",
  collab_intro:
    "Envie fatos reais, fotos do bairro e notícias importantes de João Neiva, Ibiraçu ou Aracruz. Nosso grupo de colaboradores informativos mantém a região conectada — sem spam, boatos ou ataques pessoais.",
  partner_phone: "5527999990000",
  partner_message:
    "Olá! Tenho interesse em anunciar minha empresa no Pulso Regional (João Neiva, Ibiraçu e Aracruz).",
  automation_mode: "review"
};

export function formatDatePt(iso: string): string {
  try {
    return new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

export function buildPartnerWaUrl(
  phone: string,
  customMessage?: string
): string {
  const digits = (phone || "").replace(/\D/g, "") || "5527999990000";
  const msg = customMessage || DEFAULT_SETTINGS.partner_message;
  return `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
}

// Dados demonstrativos exibidos APENAS enquanto o Supabase ainda não estiver conectado via .env
export const FALLBACK_ISSUES: Issue[] = [
  {
    id: "demo-1",
    title: "Horários e integração de transporte entre João Neiva, Ibiraçu e Aracruz",
    summary:
      "Moradores e trabalhadores que circulam diariamente entre os três municípios relatam atrasos em horários de pico e pedem revisão de linhas e integração regional mais previsível.",
    city: "Regional",
    category: "Transporte",
    status: "Em alta",
    featured: true,
    votes: 128,
    goal: 500,
    source_type: "Exemplo inicial",
    source_url: null,
    source_label: "Configure o Supabase para ativar o banco real",
    image_url: null,
    image_credit: "Capa editorial Pulso Regional",
    cover_style: "editorial-cover",
    created_at: "2026-12-23T10:00:00Z",
    report_count: 1,
    reports: [
      {
        id: "demo-r1",
        issue_id: "demo-1",
        author: "Rafael S.",
        area: "Centro · João Neiva",
        text: "Quem sai cedo para trabalhar em Aracruz precisa de mais opções entre 6h e 7h.",
        created_at: "2026-12-23T09:00:00Z"
      }
    ]
  },
  {
    id: "demo-2",
    title: "Manutenção e sinalização em acessos às comunidades rurais",
    summary:
      "Produtores e famílias do interior destacam trechos com drenagem comprometida após chuvas, dificultando o escoamento e a circulação do transporte escolar.",
    city: "João Neiva",
    category: "Estradas",
    status: "Em análise",
    featured: false,
    votes: 84,
    goal: 300,
    source_type: "Exemplo inicial",
    source_url: null,
    source_label: "Configure o Supabase para ativar o banco real",
    image_url: null,
    image_credit: "Capa editorial Pulso Regional",
    cover_style: "editorial-cover-alt",
    created_at: "2026-12-22T15:00:00Z",
    report_count: 0,
    reports: []
  },
  {
    id: "demo-3",
    title: "Divulgação digital de horários e estoque nas unidades de saúde",
    summary:
      "Pacientes sugerem publicação atualizada dos horários de especialidades e itens básicos disponíveis para evitar deslocamentos desnecessários.",
    city: "Aracruz",
    category: "Saúde",
    status: "Encaminhada",
    featured: false,
    votes: 96,
    goal: 400,
    source_type: "Exemplo inicial",
    source_url: null,
    source_label: "Configure o Supabase para ativar o banco real",
    image_url: null,
    image_credit: "Capa editorial Pulso Regional",
    cover_style: "editorial-cover-warm",
    created_at: "2026-12-21T12:00:00Z",
    report_count: 0,
    reports: []
  },
  {
    id: "demo-4",
    title: "Qualificação profissional e conexão entre comércio local e jovens",
    summary:
      "Comerciantes e estudantes propõem um calendário conjunto de cursos curtos nas áreas de logística, atendimento, tecnologia e turismo regional.",
    city: "Ibiraçu",
    category: "Economia",
    status: "Em alta",
    featured: false,
    votes: 63,
    goal: 250,
    source_type: "Exemplo inicial",
    source_url: null,
    source_label: "Configure o Supabase para ativar o banco real",
    image_url: null,
    image_credit: "Capa editorial Pulso Regional",
    cover_style: "editorial-cover-alt",
    created_at: "2026-12-20T12:00:00Z",
    report_count: 0,
    reports: []
  }
];

export const FALLBACK_POLL: Poll = {
  id: "demo-poll-1",
  week_label: "Semana atual (prévia)",
  question:
    "Qual tema deve ser prioridade em João Neiva, Ibiraçu e Aracruz nesta semana?",
  sponsor_name: "Espaço disponível para patrocinador",
  sponsor_url: "",
  sponsor_clicks: 0,
  status: "active",
  origin: "Prévia",
  created_at: "2026-12-21T08:00:00Z",
  closed_at: null,
  options: [
    { id: "dp-1", poll_id: "demo-poll-1", label: "Transporte entre as 3 cidades", votes: 42, sort_order: 1 },
    { id: "dp-2", poll_id: "demo-poll-1", label: "Saúde e atendimento digital", votes: 35, sort_order: 2 },
    { id: "dp-3", poll_id: "demo-poll-1", label: "Estradas rurais e sinalização", votes: 27, sort_order: 3 },
    { id: "dp-4", poll_id: "demo-poll-1", label: "Emprego e qualificação para jovens", votes: 19, sort_order: 4 }
  ]
};

export const FALLBACK_ADS: Ad[] = [
  {
    id: "demo-ad-1",
    company: "Seu negócio aqui (espaço de exemplo)",
    tagline:
      "Destaque sua empresa para moradores de João Neiva, Ibiraçu e Aracruz com link direto para o seu WhatsApp.",
    city: "Todas",
    cta: "Quero anunciar",
    link: "https://wa.me/5527999990000",
    valid_until: "A combinar",
    image_url: null,
    clicks: 0,
    active: true,
    created_at: "2026-12-20T08:00:00Z"
  }
];
