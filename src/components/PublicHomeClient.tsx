"use client";

import Link from "next/link";
import React, { useMemo, useState } from "react";
import {
  buildPartnerWaUrl,
  CATEGORIES,
  FILTER_CITIES,
  formatDatePt,
  SITE_NAME,
  SITE_SLOGAN
} from "@/lib/constants";
import type { HomePayload, Issue } from "@/lib/types";
import { BrandMark } from "./BrandMark";
import { CoverVisual } from "./CoverVisual";
import { CityCodeBadge, GoalBar, statusBadgeClass } from "./GoalBar";
import { Modal } from "./Modal";
import { StoryCardModal } from "./StoryCardModal";

export function PublicHomeClient({ initialData }: { initialData: HomePayload }) {
  const [issues, setIssues] = useState<Issue[]>(initialData.issues);
  const [activePoll, setActivePoll] = useState(initialData.activePoll);
  const [ads, setAds] = useState(initialData.ads);
  const [supportedIds, setSupportedIds] = useState<Set<string>>(
    () => new Set(initialData.supportedIssueIds)
  );
  const [votedPolls, setVotedPolls] = useState<Record<string, string>>(
    initialData.votedPolls
  );
  const [activeCity, setActiveCity] = useState<string>("Todas");
  const [activeCategory, setActiveCategory] = useState<string>("Todos");
  const [sortBy, setSortBy] = useState<"votes" | "recent">("votes");
  const [searchQuery, setSearchQuery] = useState("");
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);

  const [toast, setToast] = useState<string | null>(null);
  const [collabOpen, setCollabOpen] = useState(false);
  const [partnerMode, setPartnerMode] = useState<null | "general" | "poll">(null);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [shareText, setShareText] = useState<{ title: string; text: string } | null>(null);
  const [storyIssue, setStoryIssue] = useState<Issue | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  }

  async function copyToClipboard(txt: string, okMsg: string) {
    try {
      await navigator.clipboard.writeText(txt);
      showToast(okMsg);
    } catch {
      showToast("Selecione e copie o texto acima.");
    }
  }

  const mediaKit = useMemo(() => {
    const totalSupports = issues.reduce((s, i) => s + (i.votes || 0), 0);
    const activeVotes = activePoll
      ? activePoll.options.reduce((s, o) => s + (o.votes || 0), 0)
      : 0;
    const archivedVotes = initialData.archivedPolls.reduce(
      (s, p) => s + p.options.reduce((a, o) => a + (o.votes || 0), 0),
      0
    );
    const adClicks = ads.reduce((s, a) => s + (a.clicks || 0), 0);
    const spClicks =
      (activePoll?.sponsor_clicks || 0) +
      initialData.archivedPolls.reduce((s, p) => s + (p.sponsor_clicks || 0), 0);
    return {
      issues: issues.length,
      totalSupports,
      totalPollVotes: activeVotes + archivedVotes,
      totalBrandClicks: adClicks + spClicks
    };
  }, [issues, activePoll, ads, initialData.archivedPolls]);

  const filteredIssues = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return issues
      .filter((item) => {
        if (
          activeCity !== "Todas" &&
          item.city !== activeCity &&
          item.city !== "Regional"
        ) {
          return false;
        }
        if (activeCategory !== "Todos" && item.category !== activeCategory) {
          return false;
        }
        if (
          q &&
          !(
            item.title +
            " " +
            item.summary +
            " " +
            item.city +
            " " +
            item.category
          )
            .toLowerCase()
            .includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.featured !== b.featured) return a.featured ? -1 : 1;
        if (sortBy === "votes") return b.votes - a.votes;
        return (
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
      });
  }, [issues, activeCity, activeCategory, searchQuery, sortBy]);

  const hero = filteredIssues[0] || null;
  const rest = filteredIssues.slice(1);

  const activeAd = useMemo(() => {
    const list = ads.filter((a) => a.active);
    if (!list.length) return null;
    if (activeCity !== "Todas") {
      return (
        list.find((a) => a.city === activeCity) ||
        list.find((a) => a.city === "Todas") ||
        list[0]
      );
    }
    return list[0];
  }, [ads, activeCity]);

  async function handleSupport(issueId: string) {
    if (busyId === issueId) return;
    setBusyId(issueId);
    try {
      if (initialData.demoMode) {
        setSupportedIds((prev) => {
          const next = new Set(prev);
          const already = next.has(issueId);
          if (already) next.delete(issueId);
          else next.add(issueId);
          setIssues((cur) =>
            cur.map((i) =>
              i.id === issueId
                ? { ...i, votes: Math.max(0, i.votes + (already ? -1 : 1)) }
                : i
            )
          );
          showToast(
            already
              ? "Apoio removido (prévia)."
              : "Apoio registrado (prévia — conecte o Supabase para salvar)."
          );
          return next;
        });
        return;
      }

      const res = await fetch(`/api/issues/${issueId}/support`, {
        method: "POST"
      });
      const json = (await res.json()) as {
        supported?: boolean;
        votes?: number;
        error?: string;
      };
      if (!res.ok) {
        showToast(json.error || "Não foi possível registrar o apoio.");
        return;
      }
      setSupportedIds((prev) => {
        const next = new Set(prev);
        if (json.supported) next.add(issueId);
        else next.delete(issueId);
        return next;
      });
      setIssues((cur) =>
        cur.map((i) =>
          i.id === issueId && typeof json.votes === "number"
            ? { ...i, votes: json.votes }
            : i
        )
      );
      showToast(
        json.supported
          ? "Apoio registrado! Sua voz fortalece a meta."
          : "Apoio removido."
      );
    } catch {
      showToast("Erro de conexão. Tente novamente.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleVote(optionId: string) {
    if (!activePoll || votedPolls[activePoll.id] || busyId === optionId) return;
    setBusyId(optionId);
    try {
      if (initialData.demoMode) {
        setVotedPolls((prev) => ({ ...prev, [activePoll.id]: optionId }));
        setActivePoll((cur) =>
          cur
            ? {
                ...cur,
                options: cur.options.map((o) =>
                  o.id === optionId ? { ...o, votes: o.votes + 1 } : o
                )
              }
            : cur
        );
        showToast("Voto computado (prévia — conecte o Supabase para salvar).");
        return;
      }

      const res = await fetch(`/api/polls/${activePoll.id}/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ optionId })
      });
      const json = (await res.json()) as {
        ok?: boolean;
        alreadyVoted?: boolean;
        poll?: typeof activePoll;
        error?: string;
      };
      if (!res.ok) {
        showToast(json.error || "Não foi possível registrar seu voto.");
        return;
      }
      if (json.poll) setActivePoll(json.poll);
      setVotedPolls((prev) => ({ ...prev, [activePoll.id]: optionId }));
      showToast(
        json.alreadyVoted
          ? "Você já votou nesta enquete."
          : "Voto computado na Enquete da Semana!"
      );
    } catch {
      showToast("Erro de conexão. Tente novamente.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleAdClick(adId: string, url: string) {
    setAds((cur) =>
      cur.map((a) => (a.id === adId ? { ...a, clicks: a.clicks + 1 } : a))
    );
    if (!initialData.demoMode) {
      fetch(`/api/ads/${adId}/click`, { method: "POST" }).catch(() => {});
    }
    if (url && /^https?:\/\//i.test(url)) {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  }

  async function handleSponsorClick() {
    if (!activePoll) return;
    setActivePoll((cur) =>
      cur ? { ...cur, sponsor_clicks: (cur.sponsor_clicks || 0) + 1 } : cur
    );
    if (!initialData.demoMode) {
      fetch(`/api/polls/${activePoll.id}/sponsor-click`, {
        method: "POST"
      }).catch(() => {});
    }
    if (
      activePoll.sponsor_url &&
      /^https?:\/\//i.test(activePoll.sponsor_url)
    ) {
      window.open(activePoll.sponsor_url, "_blank", "noopener,noreferrer");
    } else {
      setPartnerMode("poll");
    }
  }

  function openShareIssue(issue: Issue) {
    const baseUrl =
      typeof window !== "undefined" ? window.location.origin : "";
    const text = [
      `*${issue.title}*`,
      ``,
      `Cidade: ${issue.city} · Tema: ${issue.category} · Status: ${issue.status}`,
      `Meta coletiva: ${issue.votes} de ${issue.goal} apoios no ${SITE_NAME}.`,
      ``,
      issue.summary,
      baseUrl ? `\nLeia e apoie: ${baseUrl}/pauta/${issue.id}` : "",
      ``,
      `${SITE_NAME} — ${SITE_SLOGAN}`
    ]
      .filter(Boolean)
      .join("\n");
    setShareText({ title: "Texto pronto para WhatsApp", text });
  }

  function openSharePoll() {
    if (!activePoll) return;
    const total = activePoll.options.reduce((s, o) => s + o.votes, 0);
    const top = [...activePoll.options].sort((a, b) => b.votes - a.votes)[0];
    const pct = total && top ? Math.round((top.votes / total) * 100) : 0;
    const baseUrl =
      typeof window !== "undefined" ? window.location.origin : "";
    const text = [
      `*Enquete da Semana — ${SITE_NAME}*`,
      `"${activePoll.question}"`,
      ``,
      top ? `Liderando: ${top.label} (${pct}%)` : "",
      `Total: ${total} votos${
        activePoll.sponsor_name
          ? ` · Oferecimento: ${activePoll.sponsor_name}`
          : ""
      }`,
      baseUrl ? `\nVote aqui: ${baseUrl}` : "",
      ``,
      `${SITE_NAME} — ${SITE_SLOGAN}`
    ]
      .filter(Boolean)
      .join("\n");
    setShareText({ title: "Compartilhar Enquete da Semana", text });
  }

  const partnerMessage =
    partnerMode === "poll"
      ? "Olá! Quero patrocinar a próxima Enquete da Semana (Voz da Semana) no Pulso Regional."
      : initialData.settings.partner_message;
  const partnerWaUrl = buildPartnerWaUrl(
    initialData.settings.partner_phone,
    partnerMessage
  );

  const pollTotalVotes = activePoll
    ? activePoll.options.reduce((s, o) => s + o.votes, 0)
    : 0;
  const votedOptId = activePoll ? votedPolls[activePoll.id] : undefined;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pb-10">
      {initialData.demoMode ? (
        <div className="py-2 border-b border-amber-200 bg-amber-50/70 -mx-4 px-4 sm:-mx-6 sm:px-6 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
          <span>
            <strong>Modo prévia:</strong> conecte as variáveis do Supabase na
            Vercel (ou em <code>.env.local</code>) para ativar banco real, login
            Adm e uploads.
          </span>
          <Link href="/admin" className="underline font-semibold">
            Ver Área Adm
          </Link>
        </div>
      ) : null}

      {/* Cabeçalho editorial */}
      <header className="py-5 border-b border-zinc-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              setActiveCity("Todas");
              setActiveCategory("Todos");
              setSearchQuery("");
            }}
            className="text-left group focus:outline-none"
          >
            <div className="flex items-center gap-3">
              <BrandMark size={38} />
              <div>
                <h1 className="font-editorial text-2xl sm:text-3xl font-bold tracking-tight leading-none text-zinc-900 group-hover:opacity-85 transition">
                  Pulso <span className="text-pulso">Regional</span>
                </h1>
                <p className="mt-1.5 text-xs sm:text-sm text-zinc-600 leading-snug">
                  {SITE_SLOGAN}
                </p>
              </div>
            </div>
          </button>

          <div className="flex items-center gap-2 self-start sm:self-center">
            <button
              type="button"
              onClick={() => setCollabOpen(true)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium border border-zinc-200 bg-white hover:border-pulso hover:text-pulso transition whitespace-nowrap"
            >
              Colaborar
            </button>
            <button
              type="button"
              onClick={() => setPartnerMode("general")}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-pulso hover:bg-pulso-dark text-white transition whitespace-nowrap"
            >
              Anunciar
            </button>
          </div>
        </div>
      </header>

      {/* Abas de cidade */}
      <div className="flex items-center justify-between gap-3 border-b border-zinc-200">
        <div className="flex items-center gap-1 sm:gap-3 overflow-x-auto no-scrollbar">
          {FILTER_CITIES.map((city) => {
            const active = activeCity === city;
            return (
              <button
                key={city}
                type="button"
                onClick={() => setActiveCity(city)}
                className={`px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap border-b-2 transition ${
                  active
                    ? "border-pulso font-semibold text-zinc-900"
                    : "border-transparent text-zinc-500 hover:text-zinc-900"
                }`}
              >
                {city}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => setShowFiltersMobile((v) => !v)}
          className="sm:hidden shrink-0 px-2.5 py-1.5 rounded-md text-xs border border-zinc-200 bg-white"
        >
          Filtros
        </button>
      </div>

      {/* Filtros secundários */}
      <div
        className={`${
          showFiltersMobile ? "flex" : "hidden sm:flex"
        } flex-col sm:flex-row sm:items-center justify-between gap-3 py-3 border-b border-zinc-200`}
      >
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {(["Todos", ...CATEGORIES] as const).map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-2.5 py-1 rounded-full text-xs whitespace-nowrap border transition ${
                  active
                    ? "bg-pulso text-white border-transparent font-medium"
                    : "border-zinc-200 bg-white text-zinc-600 hover:text-zinc-900"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar pauta..."
            className="w-full sm:w-40 px-2.5 py-1.5 rounded-md text-xs bg-white border border-zinc-200 focus:outline-none focus:border-pulso"
          />
          <select
            aria-label="Ordenar pautas"
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value === "recent" ? "recent" : "votes")
            }
            className="px-2.5 py-1.5 rounded-md text-xs bg-white border border-zinc-200"
          >
            <option value="votes">Mais apoiadas</option>
            <option value="recent">Mais recentes</option>
          </select>
        </div>
      </div>

      <main className="mt-5 space-y-5">
        {/* Pauta em Destaque */}
        {hero ? (
          <article className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-200">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="uppercase tracking-wider font-bold text-pulso">
                  Pauta em destaque
                </span>
                <CityCodeBadge city={hero.city} />
                <span className="font-semibold text-zinc-900">{hero.city}</span>
                <span className="text-zinc-500">· {hero.category}</span>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${statusBadgeClass(
                  hero.status
                )}`}
              >
                {hero.status}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 md:grid-cols-5 gap-5 items-stretch">
              <Link href={`/pauta/${hero.id}`} className="md:col-span-2 block">
                <CoverVisual
                  issue={hero}
                  className="h-48 md:h-full min-h-[205px] w-full"
                />
              </Link>
              <div className="md:col-span-3 flex flex-col justify-between gap-4">
                <div>
                  <Link href={`/pauta/${hero.id}`} className="group block">
                    <h2 className="font-editorial text-2xl sm:text-3xl font-bold leading-tight text-zinc-900 group-hover:opacity-80 transition">
                      {hero.title}
                    </h2>
                  </Link>
                  <p className="mt-3 text-sm leading-relaxed text-zinc-600">
                    {hero.summary}
                  </p>
                  <p className="mt-2.5 text-xs text-zinc-500">
                    Fonte:{" "}
                    <strong className="text-zinc-800 font-medium">
                      {hero.source_type}
                    </strong>{" "}
                    · {formatDatePt(hero.created_at)} ·{" "}
                    {hero.report_count ?? 0} relato
                    {(hero.report_count ?? 0) === 1 ? "" : "s"}
                  </p>
                </div>

                <div className="pt-3 border-t border-zinc-200 space-y-3">
                  <GoalBar votes={hero.votes} goal={hero.goal} />
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === hero.id}
                      onClick={() => handleSupport(hero.id)}
                      className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${
                        supportedIds.has(hero.id)
                          ? "border border-pulso bg-pulso-soft text-pulso"
                          : "bg-pulso hover:bg-pulso-dark text-white"
                      }`}
                    >
                      {supportedIds.has(hero.id)
                        ? "✓ Apoiada"
                        : "Apoiar pauta"}
                    </button>
                    <Link
                      href={`/pauta/${hero.id}`}
                      className="px-3 py-2 rounded-lg text-xs font-medium border border-zinc-200 hover:bg-zinc-50"
                    >
                      Ler pauta
                    </Link>
                    <button
                      type="button"
                      onClick={() => openShareIssue(hero)}
                      className="px-3 py-2 rounded-lg text-xs font-medium border border-zinc-200 hover:bg-zinc-50"
                    >
                      WhatsApp
                    </button>
                    <button
                      type="button"
                      onClick={() => setStoryIssue(hero)}
                      className="px-3 py-2 rounded-lg text-xs font-medium border border-zinc-200 hover:bg-zinc-50"
                    >
                      Card Stories
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </article>
        ) : (
          <div className="rounded-xl border border-zinc-200 bg-white p-8 text-center">
            <p className="font-editorial text-lg font-bold">
              Nenhuma pauta encontrada.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveCity("Todas");
                setActiveCategory("Todos");
                setSearchQuery("");
              }}
              className="mt-3 px-4 py-2 rounded-lg text-xs font-semibold border border-zinc-200"
            >
              Limpar filtros
            </button>
          </div>
        )}

        {/* Enquete da Semana patrocinada */}
        {activePoll ? (
          <section className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-zinc-200">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="uppercase tracking-wider font-bold text-pulso">
                    Enquete da Semana · Voz da Semana
                  </span>
                  <span className="text-zinc-500">
                    · {activePoll.week_label}
                  </span>
                </div>
                <h2 className="font-editorial text-xl sm:text-2xl font-bold mt-1 leading-snug text-zinc-900">
                  {activePoll.question}
                </h2>
              </div>

              {activePoll.sponsor_name ? (
                <button
                  type="button"
                  onClick={handleSponsorClick}
                  className="text-left px-3 py-1.5 rounded-lg border border-zinc-200 bg-zinc-50 hover:border-pulso transition shrink-0"
                >
                  <span className="block text-xs text-zinc-500">
                    Oferecimento
                  </span>
                  <span className="block text-xs font-semibold text-zinc-900">
                    {activePoll.sponsor_name} ↗
                  </span>
                </button>
              ) : null}
            </div>

            <div className="mt-4 space-y-2.5">
              {activePoll.options.map((opt) => {
                const pct = pollTotalVotes
                  ? Math.round((opt.votes / pollTotalVotes) * 100)
                  : 0;
                const isSelected = votedOptId === opt.id;
                if (votedOptId) {
                  return (
                    <div
                      key={opt.id}
                      className={`rounded-lg border ${
                        isSelected ? "border-pulso" : "border-zinc-200"
                      } bg-zinc-50 p-3 relative overflow-hidden`}
                    >
                      <div
                        className="absolute inset-y-0 left-0 transition-all duration-500"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: isSelected
                            ? "rgba(200,67,46,0.16)"
                            : "rgba(24,24,27,0.08)"
                        }}
                      />
                      <div className="relative flex items-center justify-between gap-3 text-xs sm:text-sm">
                        <span className={isSelected ? "font-semibold" : ""}>
                          {isSelected ? "✓ " : ""}
                          {opt.label}
                        </span>
                        <span className="font-bold tabular-nums shrink-0">
                          {pct}%
                        </span>
                      </div>
                    </div>
                  );
                }
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={busyId === opt.id}
                    onClick={() => handleVote(opt.id)}
                    className="w-full text-left px-3.5 py-2.5 rounded-lg border border-zinc-200 bg-zinc-50 hover:border-pulso hover:text-pulso text-xs sm:text-sm font-medium transition"
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 pt-3 border-t border-zinc-200 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="text-zinc-500 tabular-nums">
                {votedOptId ? (
                  <>
                    Obrigado por votar!{" "}
                    <strong className="text-zinc-900">{pollTotalVotes}</strong>{" "}
                    votos até agora.
                  </>
                ) : (
                  <>
                    <strong className="text-zinc-900">{pollTotalVotes}</strong>{" "}
                    pessoas já participaram
                  </>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <a href="/enquete" className="font-semibold text-pulso hover:underline">
                  Abrir página da enquete
                </a>
                <span className="text-zinc-300">|</span>
                <button
                  type="button"
                  onClick={openSharePoll}
                  className="font-semibold text-pulso hover:underline"
                >
                  Compartilhar no WhatsApp
                </button>
                <span className="text-zinc-300">|</span>
                <button
                  type="button"
                  onClick={() => setPartnerMode("poll")}
                  className="text-zinc-600 hover:text-zinc-900"
                >
                  Patrocinar próxima enquete →
                </button>
              </div>
            </div>
          </section>
        ) : null}

        {/* Publicidade / Apoio local */}
        {activeAd ? (
          <section className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="px-2 py-0.5 rounded text-xs uppercase tracking-wider font-semibold border border-zinc-200 bg-zinc-50 text-zinc-500">
                Publicidade · Apoio local
              </span>
              <span className="text-xs text-zinc-500">
                {activeAd.city === "Todas"
                  ? "João Neiva · Ibiraçu · Aracruz"
                  : activeAd.city}
              </span>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              {activeAd.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={activeAd.image_url}
                  alt={activeAd.company}
                  className="w-full sm:w-44 h-24 rounded-lg object-cover border border-zinc-200 shrink-0"
                />
              ) : null}
              <div className="flex-1 min-w-0">
                <h3 className="font-editorial text-lg font-bold leading-snug text-zinc-900">
                  {activeAd.company}
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-zinc-600 leading-relaxed">
                  {activeAd.tagline}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleAdClick(activeAd.id, activeAd.link)}
                className="shrink-0 px-4 py-2.5 rounded-lg text-xs font-semibold border border-zinc-200 bg-zinc-50 hover:border-pulso hover:text-pulso transition"
              >
                {activeAd.cta || "Saiba mais"} →
              </button>
            </div>
          </section>
        ) : null}

        {/* Demais pautas */}
        {rest.length > 0 ? (
          <section>
            <div className="flex items-baseline justify-between mb-3">
              <h2 className="font-editorial text-xl font-bold text-zinc-900">
                Pulso do Dia
              </h2>
              <span className="text-xs text-zinc-500 tabular-nums">
                {filteredIssues.length} pauta
                {filteredIssues.length === 1 ? "" : "s"}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {rest.map((item) => {
                const sup = supportedIds.has(item.id);
                return (
                  <article
                    key={item.id}
                    className="rounded-xl border border-zinc-200 bg-white p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-3">
                      <Link href={`/pauta/${item.id}`} className="block">
                        <CoverVisual issue={item} className="h-36 w-full" />
                      </Link>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="flex items-center gap-1.5">
                          <CityCodeBadge city={item.city} />
                          <strong className="font-semibold text-zinc-900">
                            {item.city}
                          </strong>
                          <span className="text-zinc-500">
                            · {item.category}
                          </span>
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusBadgeClass(
                            item.status
                          )}`}
                        >
                          {item.status}
                        </span>
                      </div>
                      <Link href={`/pauta/${item.id}`} className="block group">
                        <h3 className="font-editorial text-lg font-bold leading-snug text-zinc-900 group-hover:opacity-80 transition">
                          {item.title}
                        </h3>
                      </Link>
                      <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                        {item.summary}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-zinc-200 space-y-2.5">
                      <GoalBar votes={item.votes} goal={item.goal} />
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => handleSupport(item.id)}
                          className={`px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                            sup
                              ? "border border-pulso bg-pulso-soft text-pulso"
                              : "border border-zinc-200 hover:border-pulso hover:text-pulso"
                          }`}
                        >
                          {sup ? "✓ Apoiada" : "+ Apoiar"}
                        </button>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openShareIssue(item)}
                            className="px-2 py-1.5 rounded-md text-xs text-zinc-500 hover:text-zinc-900"
                          >
                            WhatsApp
                          </button>
                          <Link
                            href={`/pauta/${item.id}`}
                            className="px-2 py-1.5 rounded-md text-xs font-medium hover:text-pulso"
                          >
                            Ler →
                          </Link>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ) : null}

        {/* Colaboradores e Parceiros */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <div className="rounded-xl border border-zinc-200 bg-white p-5 flex flex-col justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-wider font-semibold text-pulso">
                Em uma só voz
              </p>
              <h3 className="font-editorial text-xl font-bold mt-1 text-zinc-900">
                Quero ser colaborador
              </h3>
              <p className="mt-2 text-xs sm:text-sm text-zinc-600 leading-relaxed">
                Ajude a informar sua cidade! Fale direto com a redação pelo
                WhatsApp para enviar fatos, fotos e pautas de João Neiva,
                Ibiraçu e Aracruz.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCollabOpen(true)}
              className="self-start px-4 py-2.5 rounded-lg text-xs font-semibold border border-pulso bg-pulso-soft text-pulso hover:opacity-90 transition"
            >
              Falar com a redação no WhatsApp →
            </button>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-5 flex flex-col justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-wider font-semibold text-pulso">
                Espaço comercial
              </p>
              <h3 className="font-editorial text-xl font-bold mt-1 text-zinc-900">
                Seja um parceiro / Anuncie aqui
              </h3>
              <p className="mt-2 text-xs sm:text-sm text-zinc-600 leading-relaxed">
                Confira o Mini Mídia Kit ao vivo e fale direto conosco pelo
                WhatsApp para patrocinar a Enquete da Semana ou banners locais.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPartnerMode("general")}
              className="self-start px-4 py-2.5 rounded-lg text-xs font-semibold bg-pulso hover:bg-pulso-dark text-white transition"
            >
              Ver Mídia Kit e anunciar →
            </button>
          </div>
        </section>
      </main>

      {/* Rodapé discreto */}
      <footer className="mt-10 pt-5 border-t border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-zinc-500">
        <div>
          <span className="font-editorial font-bold text-zinc-900">
            {SITE_NAME}
          </span>
          <span className="mx-1.5">·</span>
          <span>João Neiva · Ibiraçu · Aracruz</span>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <button
            type="button"
            onClick={() => setCollabOpen(true)}
            className="hover:text-zinc-900 transition"
          >
            Quero ser colaborador
          </button>
          <button
            type="button"
            onClick={() => setPartnerMode("general")}
            className="hover:text-zinc-900 transition"
          >
            Seja um parceiro
          </button>
          <button
            type="button"
            onClick={() => setPrivacyOpen(true)}
            className="hover:text-zinc-900 transition"
          >
            Privacidade (LGPD)
          </button>
          <span className="text-zinc-300">|</span>
          <Link
            href="/admin"
            className="hover:text-pulso font-medium transition"
          >
            Área Adm
          </Link>
        </div>
      </footer>

      {/* Modal Colaboradores */}
      <Modal
        open={collabOpen}
        kicker="Mobilização coletiva · em uma só voz"
        title="Quero ser colaborador"
        onClose={() => setCollabOpen(false)}
      >
        <p className="text-sm text-zinc-600 leading-relaxed">
          {initialData.settings.collab_intro}
        </p>
        <div className="mt-4 rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs space-y-1.5">
          <p className="font-semibold text-zinc-900">
            Combinados rápidos:
          </p>
          <p>• Priorize fatos, locais e datas (foto própria ajuda muito).</p>
          <p>• Sem boatos, corrente, spam ou ataques pessoais.</p>
          <p>• Tudo passa por checagem antes de ir para a capa.</p>
        </div>
        {true ? (
          <div className="mt-4 flex flex-wrap gap-2">
            <a
              href="https://wa.me/5527992563216?text=Ol%C3%A1%2C%20quero%20ser%20colaborador%20do%20Pulso%20Regional.%20Tenho%20uma%20pauta%2Ffato%20para%20enviar."
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 text-center px-4 py-2.5 rounded-lg text-xs font-semibold bg-pulso hover:bg-pulso-dark text-white transition"
            >
              Enviar pauta no WhatsApp
            </a>
            <button
              type="button"
              onClick={() =>
                copyToClipboard(
                  "https://wa.me/5527992563216",
                  "Link do WhatsApp copiado!"
                )
              }
              className="px-3 py-2.5 rounded-lg text-xs font-medium border border-zinc-200 hover:bg-zinc-50"
            >
              Copiar link
            </button>
          </div>
        ) : (
          <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
            Grupo de colaboradores em breve. O canal oficial será divulgado
            aqui assim que estiver pronto.
          </p>
        )}
      </Modal>

      {/* Modal Parceiros + Mini Mídia Kit */}
      <Modal
        open={partnerMode !== null}
        kicker={
          partnerMode === "poll"
            ? "Cota especial · Enquete da Semana"
            : "Mini Mídia Kit · Alcance nas 3 cidades"
        }
        title={
          partnerMode === "poll"
            ? "Patrocine a próxima Enquete da Semana"
            : "Seja um parceiro do Pulso Regional"
        }
        onClose={() => setPartnerMode(null)}
      >
        <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
          Sua marca aparece para moradores de{" "}
          <strong>João Neiva, Ibiraçu e Aracruz</strong> com segmentação por
          cidade, atenção ativa e contador real de cliques.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2.5 text-center">
          <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3">
            <p className="font-editorial text-xl font-bold tabular-nums">
              {mediaKit.totalPollVotes}
            </p>
            <p className="text-xs text-zinc-500">votos em enquetes</p>
          </div>
          <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3">
            <p className="font-editorial text-xl font-bold tabular-nums">
              {mediaKit.totalSupports}
            </p>
            <p className="text-xs text-zinc-500">apoios em pautas</p>
          </div>
          <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3">
            <p className="font-editorial text-xl font-bold tabular-nums text-pulso">
              {mediaKit.totalBrandClicks}
            </p>
            <p className="text-xs text-zinc-500">cliques em marcas</p>
          </div>
          <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3">
            <p className="font-editorial text-xl font-bold tabular-nums">
              {mediaKit.issues}
            </p>
            <p className="text-xs text-zinc-500">pautas publicadas</p>
          </div>
        </div>
        <div className="mt-3 rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs space-y-1">
          <p className="font-semibold text-zinc-900">Mensagem pronta:</p>
          <p className="italic text-zinc-600">&ldquo;{partnerMessage}&rdquo;</p>
        </div>
        {partnerWaUrl ? (
          <div className="mt-4 flex flex-wrap gap-2">
            <a
              href={partnerWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 text-center px-4 py-2.5 rounded-lg text-xs font-semibold bg-pulso hover:bg-pulso-dark text-white transition"
            >
              Falar no WhatsApp comercial
            </a>
            <button
              type="button"
              onClick={() =>
                copyToClipboard(partnerWaUrl, "Link comercial copiado!")
              }
              className="px-3 py-2.5 rounded-lg text-xs font-medium border border-zinc-200 hover:bg-zinc-50"
            >
              Copiar link
            </button>
          </div>
        ) : (
          <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
            WhatsApp comercial em breve. O canal oficial de anúncios será
            divulgado aqui assim que estiver pronto.
          </p>
        )}
      </Modal>

      {/* Modal Privacidade */}
      <Modal
        open={privacyOpen}
        kicker="Transparência & LGPD"
        title="Privacidade no Pulso Regional"
        onClose={() => setPrivacyOpen(false)}
      >
        <div className="space-y-2.5 text-xs sm:text-sm text-zinc-600 leading-relaxed">
          <p>
            • <strong className="text-zinc-900">Leitura aberta:</strong> navegar
            pelas pautas, votar e compartilhar não exige cadastro.
          </p>
          <p>
            • <strong className="text-zinc-900">Anti-duplicidade discreta:</strong>{" "}
            usamos apenas um identificador técnico criptografado em cookie para
            evitar votos repetidos no mesmo aparelho.
          </p>
          <p>
            • <strong className="text-zinc-900">Relatos protegidos:</strong>{" "}
            publicamos apenas nome/inicial + bairro e cidade (nunca telefone ou
            e-mail).
          </p>
          <p>
            • <strong className="text-zinc-900">Publicidade clara:</strong>{" "}
            anúncios e oferecimentos sempre exibem selo próprio.
          </p>
        </div>
      </Modal>

      {/* Modal Compartilhar WhatsApp */}
      <Modal
        open={Boolean(shareText)}
        kicker="Compartilhar"
        title={shareText?.title || ""}
        onClose={() => setShareText(null)}
      >
        <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3.5 text-xs sm:text-sm leading-relaxed whitespace-pre-line">
          {shareText?.text}
        </div>
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={() => {
              if (shareText) {
                copyToClipboard(
                  shareText.text,
                  "Mensagem copiada para o WhatsApp!"
                );
              }
              setShareText(null);
            }}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-pulso hover:bg-pulso-dark text-white"
          >
            Copiar mensagem
          </button>
        </div>
      </Modal>

      {/* Modal Card Stories PNG */}
      <StoryCardModal
        issue={storyIssue}
        onClose={() => setStoryIssue(null)}
        onDownloaded={() => showToast("Card PNG baixado!")}
      />

      {/* Toast */}
      {toast ? (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-lg text-xs font-medium bg-zinc-900 text-white shadow-lg max-w-sm text-center">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
