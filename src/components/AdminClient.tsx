"use client";

import Link from "next/link";
import React, { useCallback, useEffect, useState } from "react";
import { CATEGORIES, CITIES, STATUS_FLOW } from "@/lib/constants";
import type {
  Ad,
  AdCity,
  AppSettings,
  Category,
  City,
  Issue,
  IssueReport,
  IssueStatus,
  Poll,
  RadarItem
} from "@/lib/types";
import { BrandMark } from "./BrandMark";
import { CityCodeBadge } from "./GoalBar";

type AdminTab = "polls" | "new" | "radar" | "reports" | "ads" | "manage";

export function AdminClient() {
  const [loading, setLoading] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [loginErr, setLoginErr] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [tab, setTab] = useState<AdminTab>("polls");
  const [issues, setIssues] = useState<Issue[]>([]);
  const [polls, setPolls] = useState<Poll[]>([]);
  const [ads, setAds] = useState<Ad[]>([]);
  const [radarQueue, setRadarQueue] = useState<RadarItem[]>([]);
  const [pendingReports, setPendingReports] = useState<IssueReport[]>([]);
  const [settings, setSettings] = useState<AppSettings>({
    collab_group_url: "",
    collab_intro: "",
    partner_phone: "",
    partner_message: "",
    automation_mode: "review"
  });
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Nova matéria
  const [newTitle, setNewTitle] = useState("");
  const [newSummary, setNewSummary] = useState("");
  const [newCity, setNewCity] = useState<City>("João Neiva");
  const [newCategory, setNewCategory] = useState<Category>("Transporte");
  const [newStatus, setNewStatus] = useState<IssueStatus>("Em alta");
  const [newGoal, setNewGoal] = useState(300);
  const [newSourceUrl, setNewSourceUrl] = useState("");
  const [newImageUrl, setNewImageUrl] = useState<string | null>(null);
  const [newImageCredit, setNewImageCredit] = useState("");
  const [newFeatured, setNewFeatured] = useState(false);

  // Novo anúncio
  const [adCompany, setAdCompany] = useState("");
  const [adTagline, setAdTagline] = useState("");
  const [adCity, setAdCity] = useState<AdCity>("Todas");
  const [adLink, setAdLink] = useState("");
  const [adValidUntil, setAdValidUntil] = useState("");
  const [adImageUrl, setAdImageUrl] = useState<string | null>(null);

  // Edição inline de item do Radar
  const [editingRadarId, setEditingRadarId] = useState<string | null>(null);
  const [editRadarTitle, setEditRadarTitle] = useState("");
  const [editRadarSummary, setEditRadarSummary] = useState("");

  // Patrocinador da enquete ativa
  const [sponsorInput, setSponsorInput] = useState("");
  const [sponsorUrlInput, setSponsorUrlInput] = useState("");

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast((p) => (p === msg ? null : p)), 3000);
  }

  const loadOverview = useCallback(async () => {
    const res = await fetch("/api/admin/overview");
    if (!res.ok) return false;
    const json = (await res.json()) as {
      admin: { email: string };
      issues: Issue[];
      polls: Poll[];
      ads: Ad[];
      radarQueue: RadarItem[];
      pendingReports: IssueReport[];
      settings: AppSettings;
    };
    setAdminEmail(json.admin.email);
    setIssues(json.issues);
    setPolls(json.polls);
    setAds(json.ads);
    setRadarQueue(json.radarQueue);
    setPendingReports(json.pendingReports || []);
    setSettings(json.settings);
    const activeP = json.polls.find((p) => p.status === "active");
    setSponsorInput(activeP?.sponsor_name || "");
    setSponsorUrlInput(activeP?.sponsor_url || "");
    return true;
  }, []);

  useEffect(() => {
    async function init() {
      try {
        const res = await fetch("/api/admin/me");
        const json = (await res.json()) as {
          configured: boolean;
          admin: { email: string } | null;
        };
        setConfigured(json.configured);
        if (json.configured && json.admin) {
          await loadOverview();
        }
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [loadOverview]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginErr(null);
    setLoggingIn(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPass })
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setLoginErr(json.error || "Falha ao entrar.");
        return;
      }
      await loadOverview();
      showToast("Bem-vindo à Área Adm!");
    } catch {
      setLoginErr("Erro de conexão.");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setAdminEmail(null);
    setLoginPass("");
  }

  async function uploadImageFile(file: File): Promise<string | null> {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const json = (await res.json()) as { url?: string; error?: string };
    if (!res.ok || !json.url) {
      showToast(json.error || "Falha no upload da imagem.");
      return null;
    }
    return json.url;
  }

  async function handleCreateIssue(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/issues", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle,
          summary: newSummary,
          city: newCity,
          category: newCategory,
          status: newStatus,
          goal: newGoal,
          featured: newFeatured,
          source_url: newSourceUrl,
          image_url: newImageUrl,
          image_credit: newImageCredit
        })
      });
      const json = (await res.json()) as { issue?: Issue; error?: string };
      if (!res.ok || !json.issue) {
        showToast(json.error || "Erro ao publicar matéria.");
        return;
      }
      setNewTitle("");
      setNewSummary("");
      setNewSourceUrl("");
      setNewImageUrl(null);
      setNewImageCredit("");
      setNewFeatured(false);
      await loadOverview();
      showToast("Matéria publicada na capa!");
    } finally {
      setBusy(false);
    }
  }

  async function handleGeneratePoll() {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/polls/generate", { method: "POST" });
      if (!res.ok) {
        showToast("Erro ao gerar sugestão de enquete.");
        return;
      }
      await loadOverview();
      showToast("Rascunho de enquete gerado com base nas pautas mais apoiadas!");
    } finally {
      setBusy(false);
    }
  }

  async function handlePollPatch(
    pollId: string,
    payload: Record<string, unknown>,
    okMsg: string
  ) {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/polls/${pollId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (!res.ok) {
        showToast("Erro ao atualizar enquete.");
        return;
      }
      await loadOverview();
      showToast(okMsg);
    } finally {
      setBusy(false);
    }
  }

  async function handleScanRadar() {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/radar/scan", { method: "POST" });
      const json = (await res.json()) as {
        scannedCount?: number;
        insertedCount?: number;
        radarQueue?: RadarItem[];
        error?: string;
      };
      if (!res.ok) {
        showToast(json.error || "Erro ao varrer RSS.");
        return;
      }
      if (json.radarQueue) setRadarQueue(json.radarQueue);
      showToast(
        `Radar finalizado: ${json.scannedCount ?? 0} lidas, ${json.insertedCount ?? 0} novas na fila.`
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleApproveRadar(
    id: string,
    title?: string,
    summary?: string
  ) {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/radar/${id}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, summary })
      });
      if (!res.ok) {
        showToast("Erro ao aprovar pauta.");
        return;
      }
      setEditingRadarId(null);
      await loadOverview();
      showToast("Pauta aprovada e publicada na capa!");
    } finally {
      setBusy(false);
    }
  }

  async function handleModerateReport(id: string, status: "approved" | "rejected") {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/reports/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status })
      });
      if (!res.ok) {
        showToast("Não foi possível moderar o relato.");
        return;
      }
      setPendingReports((cur) => cur.filter((r) => r.id !== id));
      showToast(status === "approved" ? "Relato aprovado e publicado." : "Relato rejeitado.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDiscardRadar(id: string) {
    const res = await fetch(`/api/admin/radar/${id}`, { method: "DELETE" });
    if (res.ok) {
      setRadarQueue((cur) => cur.filter((r) => r.id !== id));
      showToast("Item removido da fila.");
    }
  }

  async function handleCreateAd(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/ads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company: adCompany,
          tagline: adTagline,
          city: adCity,
          link: adLink,
          valid_until: adValidUntil || "A combinar",
          image_url: adImageUrl
        })
      });
      if (!res.ok) {
        showToast("Erro ao cadastrar publicidade.");
        return;
      }
      setAdCompany("");
      setAdTagline("");
      setAdLink("");
      setAdValidUntil("");
      setAdImageUrl(null);
      await loadOverview();
      showToast("Publicidade cadastrada e ativa na capa!");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings)
      });
      if (!res.ok) {
        showToast("Erro ao salvar configurações.");
        return;
      }
      showToast("Configurações e links do WhatsApp salvos!");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center text-sm text-zinc-500">
        Verificando sessão administrativa...
      </div>
    );
  }

  if (!configured) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12 space-y-4">
        <Link href="/" className="text-xs text-zinc-500 hover:text-zinc-900">
          ← Voltar para a capa
        </Link>
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 space-y-3">
          <p className="text-xs uppercase tracking-wider font-bold text-amber-800">
            Configuração pendente
          </p>
          <h1 className="font-editorial text-2xl font-bold text-zinc-900">
            Conecte o Supabase para ativar a Área Adm
          </h1>
          <p className="text-sm text-zinc-700 leading-relaxed">
            Para proteger seu login e salvar pautas, fotos, votos, enquetes e
            anúncios de verdade, configure as variáveis{" "}
            <code>NEXT_PUBLIC_SUPABASE_URL</code>,{" "}
            <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> e{" "}
            <code>SUPABASE_SERVICE_ROLE_KEY</code> na Vercel (ou em{" "}
            <code>.env.local</code>) e execute o arquivo{" "}
            <code>supabase/schema.sql</code> no Supabase.
          </p>
        </div>
      </div>
    );
  }

  if (!adminEmail) {
    return (
      <div className="max-w-md mx-auto px-4 py-10">
        <Link
          href="/"
          className="inline-block text-xs text-zinc-500 hover:text-zinc-900 mb-4"
        >
          ← Voltar para a capa pública
        </Link>
        <div className="rounded-xl border border-zinc-200 bg-white p-6">
          <div className="flex items-center gap-2.5 mb-4">
            <BrandMark size={32} />
            <span className="font-editorial text-xl font-bold">
              Pulso <span className="text-pulso">Regional</span>
            </span>
          </div>
          <p className="text-xs uppercase tracking-wider font-semibold text-pulso">
            Acesso restrito
          </p>
          <h1 className="font-editorial text-2xl font-bold mt-0.5 text-zinc-900">
            Área Adm
          </h1>
          <p className="mt-1.5 text-xs text-zinc-600 leading-relaxed">
            Use o e-mail e senha criados no <strong>Supabase Auth</strong> para
            gerenciar pautas, enquetes, publicidades e o Radar.
          </p>

          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1">E-mail</label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="seu-email@exemplo.com"
                className="w-full px-3 py-2 rounded-lg text-sm bg-zinc-50 border border-zinc-200"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Senha</label>
              <input
                type="password"
                required
                value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2 rounded-lg text-sm bg-zinc-50 border border-zinc-200"
              />
            </div>
            {loginErr ? (
              <p className="text-xs text-red-600 font-medium">{loginErr}</p>
            ) : null}
            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-2.5 rounded-lg text-xs font-semibold bg-pulso hover:bg-pulso-dark text-white transition"
            >
              {loggingIn ? "Entrando..." : "Entrar no painel Adm"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const activePoll = polls.find((p) => p.status === "active") || null;
  const draftPolls = polls.filter((p) => p.status === "draft");
  const archivedPolls = polls.filter((p) => p.status === "archived");
  const totalSupports = issues.reduce((s, i) => s + i.votes, 0);
  const totalPollVotes = polls.reduce(
    (s, p) => s + p.options.reduce((a, o) => a + o.votes, 0),
    0
  );
  const totalBrandClicks =
    ads.reduce((s, a) => s + a.clicks, 0) +
    polls.reduce((s, p) => s + p.sponsor_clicks, 0);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pb-12">
      <header className="py-5 border-b border-zinc-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <BrandMark size={34} />
          <div>
            <p className="text-xs uppercase tracking-wider font-semibold text-pulso">
              Área Adm · {adminEmail}
            </p>
            <h1 className="font-editorial text-2xl font-bold text-zinc-900 leading-tight">
              Gestão do Pulso Regional
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="px-3 py-1.5 rounded-lg text-xs border border-zinc-200 bg-white hover:bg-zinc-50"
          >
            Ver capa pública
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="px-3 py-1.5 rounded-lg text-xs text-zinc-500 hover:text-red-600"
          >
            Sair
          </button>
        </div>
      </header>

      {/* Resumo ao vivo */}
      <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
        <div className="rounded-lg border border-zinc-200 bg-white p-3">
          <p className="font-editorial text-xl font-bold tabular-nums">
            {totalPollVotes}
          </p>
          <p className="text-xs text-zinc-500">votos em enquetes</p>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-3">
          <p className="font-editorial text-xl font-bold tabular-nums">
            {totalSupports}
          </p>
          <p className="text-xs text-zinc-500">apoios em pautas</p>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-3">
          <p className="font-editorial text-xl font-bold tabular-nums text-pulso">
            {totalBrandClicks}
          </p>
          <p className="text-xs text-zinc-500">cliques em marcas</p>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-3">
          <p className="font-editorial text-xl font-bold tabular-nums">
            {radarQueue.length}
          </p>
          <p className="text-xs text-zinc-500">na fila do Radar</p>
        </div>
      </div>

      {/* Abas */}
      <div className="mt-5 flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-zinc-200 pb-3">
        {(
          [
            { id: "polls", label: "Enquetes" },
            { id: "new", label: "Nova matéria" },
            { id: "radar", label: `Fila do Radar (${radarQueue.length})` },
            { id: "reports", label: `Relatos (${pendingReports.length})` },
            { id: "ads", label: `Publicidades (${ads.length})` },
            { id: "manage", label: "Pautas & WhatsApp" }
          ] as Array<{ id: AdminTab; label: string }>
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition ${
              tab === t.id
                ? "bg-zinc-900 text-white font-semibold"
                : "border border-zinc-200 bg-white text-zinc-600 hover:text-zinc-900"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <main className="mt-5 space-y-5">
        {tab === "polls" ? (
          <>
            <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-wider font-semibold text-pulso">
                    Geração autônoma
                  </p>
                  <h2 className="font-editorial text-lg font-bold">
                    Enquete da Semana (Voz da Semana)
                  </h2>
                  <p className="text-xs text-zinc-600 mt-1">
                    Gera automaticamente um rascunho com base nas pautas mais
                    apoiadas de João Neiva, Ibiraçu e Aracruz.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleGeneratePoll}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-pulso hover:bg-pulso-dark text-white shrink-0"
                >
                  Gerar sugestão de enquete
                </button>
              </div>
              <div className="pt-3 border-t border-zinc-200 flex flex-wrap items-center gap-2 text-xs">
                <span className="text-zinc-500">Modo do Radar:</span>
                <button
                  type="button"
                  onClick={async () => {
                    setSettings((s) => ({ ...s, automation_mode: "review" }));
                    await fetch("/api/admin/settings", {
                      method: "PUT",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ automation_mode: "review" })
                    });
                    showToast("Modo Revisão ativado (1 clique).");
                  }}
                  className={`px-3 py-1.5 rounded-md border ${
                    settings.automation_mode === "review"
                      ? "border-pulso bg-pulso-soft text-pulso font-semibold"
                      : "border-zinc-200 bg-zinc-50"
                  }`}
                >
                  Revisão (1 clique)
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    setSettings((s) => ({ ...s, automation_mode: "auto-veto" }));
                    await fetch("/api/admin/settings", {
                      method: "PUT",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ automation_mode: "auto-veto" })
                    });
                    showToast("Modo Automático com janela de veto ativado.");
                  }}
                  className={`px-3 py-1.5 rounded-md border ${
                    settings.automation_mode === "auto-veto"
                      ? "border-pulso bg-pulso-soft text-pulso font-semibold"
                      : "border-zinc-200 bg-zinc-50"
                  }`}
                >
                  Automático c/ veto
                </button>
              </div>
            </div>

            {draftPolls.map((dp) => (
              <div
                key={dp.id}
                className="rounded-xl border border-pulso bg-white p-5 space-y-3"
              >
                <p className="text-xs font-bold uppercase tracking-wider text-pulso">
                  Rascunho aguardando aprovação · {dp.week_label}
                </p>
                <h3 className="font-editorial text-lg font-bold">
                  {dp.question}
                </h3>
                <ul className="text-xs text-zinc-700 space-y-1">
                  {dp.options.map((o) => (
                    <li key={o.id}>• {o.label}</li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      handlePollPatch(
                        dp.id,
                        { status: "active" },
                        "Enquete publicada na capa!"
                      )
                    }
                    className="px-4 py-2 rounded-lg text-xs font-semibold bg-pulso hover:bg-pulso-dark text-white"
                  >
                    Aprovar e colocar no ar
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/admin/polls/${dp.id}`, {
                        method: "DELETE"
                      });
                      await loadOverview();
                      showToast("Rascunho descartado.");
                    }}
                    className="px-3 py-2 rounded-lg text-xs text-zinc-500 hover:text-red-600"
                  >
                    Descartar
                  </button>
                </div>
              </div>
            ))}

            {activePoll ? (
              <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-zinc-200">
                  <div>
                    <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-pulso-soft text-pulso border border-pulso/30">
                      No ar · {activePoll.week_label}
                    </span>
                    <h3 className="font-editorial text-lg font-bold mt-2">
                      {activePoll.question}
                    </h3>
                    <p className="text-xs text-zinc-500 mt-1">
                      Oferecimento:{" "}
                      <strong className="text-zinc-900">
                        {activePoll.sponsor_name || "Sem patrocinador"}
                      </strong>{" "}
                      · {activePoll.sponsor_clicks} cliques
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handlePollPatch(
                        activePoll.id,
                        { status: "archived" },
                        "Enquete encerrada e arquivada!"
                      )
                    }
                    className="px-3 py-1.5 rounded-md text-xs border border-zinc-200 hover:border-pulso"
                  >
                    Encerrar e arquivar
                  </button>
                </div>

                <div className="space-y-1.5 text-xs">
                  {activePoll.options.map((o) => (
                    <div
                      key={o.id}
                      className="flex items-center justify-between gap-3"
                    >
                      <span>{o.label}</span>
                      <span className="font-semibold tabular-nums">
                        {o.votes} votos
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-zinc-200 grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={sponsorInput}
                    onChange={(e) => setSponsorInput(e.target.value)}
                    placeholder="Nome do patrocinador"
                    className="px-3 py-2 rounded-lg text-xs bg-zinc-50 border border-zinc-200"
                  />
                  <input
                    type="text"
                    value={sponsorUrlInput}
                    onChange={(e) => setSponsorUrlInput(e.target.value)}
                    placeholder="Link WhatsApp/site do patrocinador"
                    className="px-3 py-2 rounded-lg text-xs bg-zinc-50 border border-zinc-200"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      handlePollPatch(
                        activePoll.id,
                        {
                          sponsor_name: sponsorInput,
                          sponsor_url: sponsorUrlInput
                        },
                        "Patrocinador atualizado!"
                      )
                    }
                    className="px-4 py-2 rounded-lg text-xs font-semibold border border-zinc-200 bg-zinc-50 hover:border-pulso"
                  >
                    Salvar patrocinador
                  </button>
                </div>
              </div>
            ) : null}

            {archivedPolls.length > 0 ? (
              <div className="rounded-xl border border-zinc-200 bg-white p-5">
                <h3 className="font-editorial text-base font-bold pb-2 border-b border-zinc-200">
                  Histórico de enquetes
                </h3>
                <div className="mt-3 space-y-2 text-xs">
                  {archivedPolls.map((p) => {
                    const tot = p.options.reduce((s, o) => s + o.votes, 0);
                    return (
                      <div
                        key={p.id}
                        className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div>
                          <p className="font-semibold text-zinc-900">
                            {p.question}
                          </p>
                          <p className="text-zinc-500">
                            {p.week_label} · Patrocínio:{" "}
                            {p.sponsor_name || "Nenhum"}
                          </p>
                        </div>
                        <span className="font-semibold tabular-nums">
                          {tot} votos · {p.sponsor_clicks} cliques
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </>
        ) : null}

        {tab === "new" ? (
          <form
            onSubmit={handleCreateIssue}
            className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6 space-y-4"
          >
            <div className="pb-3 border-b border-zinc-200">
              <h2 className="font-editorial text-xl font-bold">
                Inserir matéria / pauta principal
              </h2>
              <p className="text-xs text-zinc-500 mt-1">
                Suba uma foto (Supabase Storage) ou deixe sem foto para usar a
                capa editorial automática em terracota.
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Título *
              </label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Manchete direta e clara"
                className="w-full px-3 py-2 rounded-lg text-sm bg-zinc-50 border border-zinc-200"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Cidade
                </label>
                <select
                  value={newCity}
                  onChange={(e) => setNewCity(e.target.value as City)}
                  className="w-full px-3 py-2 rounded-lg text-sm bg-zinc-50 border border-zinc-200"
                >
                  {CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Tema</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as Category)}
                  className="w-full px-3 py-2 rounded-lg text-sm bg-zinc-50 border border-zinc-200"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Status
                </label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as IssueStatus)}
                  className="w-full px-3 py-2 rounded-lg text-sm bg-zinc-50 border border-zinc-200"
                >
                  {STATUS_FLOW.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Meta de apoios
                </label>
                <input
                  type="number"
                  min={20}
                  value={newGoal}
                  onChange={(e) => setNewGoal(Number(e.target.value) || 300)}
                  className="w-full px-3 py-2 rounded-lg text-sm bg-zinc-50 border border-zinc-200"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Texto / resumo *
              </label>
              <textarea
                rows={4}
                required
                value={newSummary}
                onChange={(e) => setNewSummary(e.target.value)}
                placeholder="Principais fatos em linguagem direta..."
                className="w-full px-3 py-2 rounded-lg text-sm bg-zinc-50 border border-zinc-200"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Upload de foto (opcional, até 5 MB)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const url = await uploadImageFile(f);
                    if (url) {
                      setNewImageUrl(url);
                      showToast("Foto enviada com sucesso!");
                    }
                  }}
                  className="w-full text-xs text-zinc-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-md file:border file:border-zinc-200 file:bg-zinc-50 file:text-xs"
                />
                {newImageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={newImageUrl}
                    alt="Prévia"
                    className="mt-2 h-24 rounded-lg object-cover border border-zinc-200"
                  />
                ) : (
                  <p className="mt-1 text-xs text-zinc-500">
                    Sem foto → capa editorial automática.
                  </p>
                )}
              </div>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Crédito da foto
                  </label>
                  <input
                    type="text"
                    value={newImageCredit}
                    onChange={(e) => setNewImageCredit(e.target.value)}
                    placeholder="Ex.: Colaborador / Divulgação"
                    className="w-full px-3 py-2 rounded-lg text-xs bg-zinc-50 border border-zinc-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Link da fonte (portal ou Instagram)
                  </label>
                  <input
                    type="text"
                    value={newSourceUrl}
                    onChange={(e) => setNewSourceUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 rounded-lg text-xs bg-zinc-50 border border-zinc-200"
                  />
                </div>
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={newFeatured}
                onChange={(e) => setNewFeatured(e.target.checked)}
                className="accent-pulso"
              />
              Fixar como <strong>Pauta em destaque</strong> na capa
            </label>
            <div className="pt-2">
              <button
                type="submit"
                disabled={busy}
                className="px-5 py-2.5 rounded-lg text-xs font-semibold bg-pulso hover:bg-pulso-dark text-white"
              >
                {busy ? "Publicando..." : "Publicar na capa"}
              </button>
            </div>
          </form>
        ) : null}

        {tab === "radar" ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-zinc-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-zinc-600 max-w-xl">
                Lê em tempo real os feeds RSS públicos filtrados para{" "}
                <strong>João Neiva, Ibiraçu e Aracruz</strong>. Nada vai ao ar
                sem sua aprovação.
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={handleScanRadar}
                className="px-4 py-2 rounded-lg text-xs font-semibold border border-pulso bg-pulso-soft text-pulso shrink-0"
              >
                {busy ? "Varrendo feeds..." : "Varrer RSS agora"}
              </button>
            </div>

            {radarQueue.length > 0 ? (
              radarQueue.map((item) => {
                const editing = editingRadarId === item.id;
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs pb-2 border-b border-zinc-200">
                      <span className="flex items-center gap-1.5">
                        <CityCodeBadge city={item.city} />
                        <strong>{item.channel}</strong> · {item.city} ·{" "}
                        {item.category}
                      </span>
                      <span className="text-zinc-500">{item.origin}</span>
                    </div>

                    {editing ? (
                      <div className="space-y-2.5">
                        <input
                          type="text"
                          value={editRadarTitle}
                          onChange={(e) => setEditRadarTitle(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg text-sm bg-zinc-50 border border-zinc-200"
                        />
                        <textarea
                          rows={3}
                          value={editRadarSummary}
                          onChange={(e) => setEditRadarSummary(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg text-xs bg-zinc-50 border border-zinc-200"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingRadarId(null)}
                            className="px-3 py-1.5 rounded-lg text-xs border border-zinc-200"
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              handleApproveRadar(
                                item.id,
                                editRadarTitle,
                                editRadarSummary
                              )
                            }
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-pulso text-white"
                          >
                            Salvar e publicar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <h3 className="font-editorial text-lg font-bold text-zinc-900">
                          {item.detected_title}
                        </h3>
                        <p className="text-xs sm:text-sm text-zinc-600">
                          {item.suggested_summary}
                        </p>
                        {item.source_url ? (
                          <a
                            href={item.source_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-block text-xs text-pulso hover:underline break-all"
                          >
                            Ver notícia original ↗
                          </a>
                        ) : null}
                        <div className="flex flex-wrap gap-2 pt-1">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleApproveRadar(item.id)}
                            className="px-4 py-2 rounded-lg text-xs font-semibold bg-pulso hover:bg-pulso-dark text-white"
                          >
                            Aprovar e publicar
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingRadarId(item.id);
                              setEditRadarTitle(item.detected_title);
                              setEditRadarSummary(item.suggested_summary);
                            }}
                            className="px-3 py-2 rounded-lg text-xs border border-zinc-200"
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDiscardRadar(item.id)}
                            className="px-3 py-2 rounded-lg text-xs text-zinc-500 hover:text-red-600"
                          >
                            Descartar
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="rounded-xl border border-zinc-200 bg-white p-6 text-center text-xs text-zinc-500">
                Nenhum item pendente. Clique em <strong>Varrer RSS agora</strong>{" "}
                para buscar notícias recentes das 3 cidades.
              </div>
            )}
          </div>
        ) : null}

                {tab === "reports" ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-zinc-200 bg-white p-4">
              <h2 className="font-editorial text-lg font-bold">Relatos aguardando moderação</h2>
              <p className="text-xs text-zinc-600 mt-1">Nada aparece na pauta pública sem sua aprovação.</p>
            </div>
            {pendingReports.length > 0 ? pendingReports.map((r) => (
              <div key={r.id} className="rounded-xl border border-zinc-200 bg-white p-4 space-y-2">
                <p className="text-xs text-zinc-500">{issues.find((i) => i.id === r.issue_id)?.title || "Pauta"}</p>
                <p className="text-sm text-zinc-800">{r.text}</p>
                <p className="text-xs text-zinc-500">{r.author} · {r.area}</p>
                <div className="flex gap-2 pt-1">
                  <button type="button" disabled={busy} onClick={() => handleModerateReport(r.id, "approved")} className="px-4 py-2 rounded-lg text-xs font-semibold bg-pulso text-white">Aprovar e publicar</button>
                  <button type="button" disabled={busy} onClick={() => handleModerateReport(r.id, "rejected")} className="px-4 py-2 rounded-lg text-xs font-semibold border border-zinc-200 bg-white text-zinc-700">Rejeitar</button>
                </div>
              </div>
            )) : <p className="text-sm text-zinc-500">Nenhum relato pendente.</p>}
          </div>
        ) : null}

        {tab === "ads" ? (
          <div className="space-y-5">
            <div className="rounded-xl border border-zinc-200 bg-white p-5">
              <h2 className="font-editorial text-lg font-bold pb-3 border-b border-zinc-200">
                Anúncios cadastrados
              </h2>
              <div className="mt-3 space-y-3">
                {ads.map((ad) => (
                  <div
                    key={ad.id}
                    className="rounded-lg border border-zinc-200 bg-zinc-50 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <strong>{ad.company}</strong>
                        <span className="px-2 py-0.5 rounded-full border border-zinc-200 bg-white">
                          {ad.city}
                        </span>
                        <span
                          className={
                            ad.active
                              ? "text-emerald-700 font-semibold"
                              : "text-zinc-500 font-semibold"
                          }
                        >
                          {ad.active ? "Ativo" : "Pausado"}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-500 mt-1">
                        Validade: {ad.valid_until} ·{" "}
                        <strong className="text-zinc-900 tabular-nums">
                          {ad.clicks} cliques
                        </strong>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch(`/api/admin/ads/${ad.id}`, {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ active: !ad.active })
                          });
                          await loadOverview();
                        }}
                        className="px-3 py-1.5 rounded-md text-xs border border-zinc-200 bg-white"
                      >
                        {ad.active ? "Pausar" : "Ativar"}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch(`/api/admin/ads/${ad.id}`, {
                            method: "DELETE"
                          });
                          await loadOverview();
                        }}
                        className="px-2.5 py-1.5 rounded-md text-xs text-zinc-500 hover:text-red-600"
                      >
                        Remover
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <form
              onSubmit={handleCreateAd}
              className="rounded-xl border border-zinc-200 bg-white p-5 space-y-3"
            >
              <h2 className="font-editorial text-lg font-bold pb-2 border-b border-zinc-200">
                Inserir nova publicidade
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={adCompany}
                  onChange={(e) => setAdCompany(e.target.value)}
                  placeholder="Nome da empresa"
                  className="px-3 py-2 rounded-lg text-xs bg-zinc-50 border border-zinc-200"
                />
                <select
                  value={adCity}
                  onChange={(e) => setAdCity(e.target.value as AdCity)}
                  className="px-3 py-2 rounded-lg text-xs bg-zinc-50 border border-zinc-200"
                >
                  <option value="Todas">Todas as 3 cidades</option>
                  <option value="João Neiva">Só João Neiva</option>
                  <option value="Ibiraçu">Só Ibiraçu</option>
                  <option value="Aracruz">Só Aracruz</option>
                </select>
              </div>
              <textarea
                rows={2}
                required
                value={adTagline}
                onChange={(e) => setAdTagline(e.target.value)}
                placeholder="Texto curto do anúncio"
                className="w-full px-3 py-2 rounded-lg text-xs bg-zinc-50 border border-zinc-200"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={adLink}
                  onChange={(e) => setAdLink(e.target.value)}
                  placeholder="Link WhatsApp / Instagram / site"
                  className="px-3 py-2 rounded-lg text-xs bg-zinc-50 border border-zinc-200"
                />
                <input
                  type="text"
                  value={adValidUntil}
                  onChange={(e) => setAdValidUntil(e.target.value)}
                  placeholder="Validade (ex.: 28/02/2027)"
                  className="px-3 py-2 rounded-lg text-xs bg-zinc-50 border border-zinc-200"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Banner / imagem (opcional)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const url = await uploadImageFile(f);
                    if (url) {
                      setAdImageUrl(url);
                      showToast("Banner enviado!");
                    }
                  }}
                  className="w-full text-xs text-zinc-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-md file:border file:border-zinc-200 file:bg-zinc-50 file:text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-pulso hover:bg-pulso-dark text-white"
              >
                Cadastrar publicidade
              </button>
            </form>
          </div>
        ) : null}

        {tab === "manage" ? (
          <div className="space-y-5">
            <form
              onSubmit={handleSaveSettings}
              className="rounded-xl border border-zinc-200 bg-white p-5 space-y-4"
            >
              <h2 className="font-editorial text-lg font-bold pb-2 border-b border-zinc-200">
                Links de WhatsApp (Colaboradores &amp; Parceiros)
              </h2>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Link do grupo de WhatsApp (Quero ser colaborador)
                </label>
                <input
                  type="text"
                  value={settings.collab_group_url}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      collab_group_url: e.target.value
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg text-xs bg-zinc-50 border border-zinc-200"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Texto de convite aos colaboradores
                </label>
                <textarea
                  rows={2}
                  value={settings.collab_intro}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, collab_intro: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg text-xs bg-zinc-50 border border-zinc-200"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    WhatsApp comercial (com DDI 55)
                  </label>
                  <input
                    type="text"
                    value={settings.partner_phone}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        partner_phone: e.target.value
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg text-xs bg-zinc-50 border border-zinc-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Mensagem padrão para parceiros
                  </label>
                  <input
                    type="text"
                    value={settings.partner_message}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        partner_message: e.target.value
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg text-xs bg-zinc-50 border border-zinc-200"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-pulso hover:bg-pulso-dark text-white"
              >
                Salvar configurações
              </button>
            </form>

            <div className="rounded-xl border border-zinc-200 bg-white p-5">
              <h2 className="font-editorial text-lg font-bold pb-3 border-b border-zinc-200">
                Pautas publicadas ({issues.length})
              </h2>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[580px]">
                  <thead className="text-zinc-500 border-b border-zinc-200">
                    <tr>
                      <th className="py-2 pr-3 font-medium">Pauta</th>
                      <th className="py-2 pr-3 font-medium">Cidade</th>
                      <th className="py-2 pr-3 font-medium">Apoios / Meta</th>
                      <th className="py-2 pr-3 font-medium">Status</th>
                      <th className="py-2 font-medium">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200">
                    {issues.map((i) => (
                      <tr key={i.id}>
                        <td className="py-2.5 pr-3 font-medium max-w-[230px]">
                          {i.title}
                        </td>
                        <td className="py-2.5 pr-3 whitespace-nowrap text-zinc-500">
                          {i.city}
                        </td>
                        <td className="py-2.5 pr-3 tabular-nums font-semibold">
                          {i.votes} / {i.goal}
                        </td>
                        <td className="py-2.5 pr-3">
                          <select
                            value={i.status}
                            onChange={async (e) => {
                              await fetch(`/api/admin/issues/${i.id}`, {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ status: e.target.value })
                              });
                              await loadOverview();
                              showToast("Status atualizado!");
                            }}
                            className="px-2 py-1 rounded text-xs bg-zinc-50 border border-zinc-200"
                          >
                            {STATUS_FLOW.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2.5 whitespace-nowrap flex items-center gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              await fetch(`/api/admin/issues/${i.id}`, {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ featured: true })
                              });
                              await loadOverview();
                              showToast("Fixada como destaque!");
                            }}
                            className={`px-2 py-1 rounded text-xs border ${
                              i.featured
                                ? "border-pulso bg-pulso-soft text-pulso font-semibold"
                                : "border-zinc-200"
                            }`}
                          >
                            {i.featured ? "★ Destaque" : "Destacar"}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await fetch(`/api/admin/issues/${i.id}`, {
                                method: "DELETE"
                              });
                              await loadOverview();
                              showToast("Pauta removida.");
                            }}
                            className="text-zinc-400 hover:text-red-600"
                          >
                            Excluir
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : null}
      </main>

      {toast ? (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-lg text-xs font-medium bg-zinc-900 text-white shadow-lg max-w-sm text-center">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
