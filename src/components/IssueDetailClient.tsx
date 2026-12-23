"use client";

import Link from "next/link";
import React, { useState } from "react";
import {
  formatDatePt,
  SITE_NAME,
  SITE_SLOGAN,
  STATUS_FLOW
} from "@/lib/constants";
import type { Issue, IssueReport } from "@/lib/types";
import { BrandMark } from "./BrandMark";
import { CoverVisual } from "./CoverVisual";
import { CityCodeBadge, GoalBar, statusBadgeClass } from "./GoalBar";
import { Modal } from "./Modal";
import { StoryCardModal } from "./StoryCardModal";

export function IssueDetailClient({
  initialIssue,
  related,
  initialSupported,
  demoMode
}: {
  initialIssue: Issue;
  related: Issue[];
  initialSupported: boolean;
  demoMode: boolean;
}) {
  const [issue, setIssue] = useState<Issue>(initialIssue);
  const [reports, setReports] = useState<IssueReport[]>(
    initialIssue.reports || []
  );
  const [supported, setSupported] = useState(initialSupported);
  const [busy, setBusy] = useState(false);
  const [author, setAuthor] = useState("");
  const [area, setArea] = useState("");
  const [text, setText] = useState("");
  const [postingReport, setPostingReport] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [storyOpen, setStoryOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast((p) => (p === msg ? null : p)), 2800);
  }

  async function handleSupport() {
    if (busy) return;
    setBusy(true);
    try {
      if (demoMode) {
        const next = !supported;
        setSupported(next);
        setIssue((cur) => ({
          ...cur,
          votes: Math.max(0, cur.votes + (next ? 1 : -1))
        }));
        showToast(next ? "Apoio registrado (prévia)." : "Apoio removido.");
        return;
      }

      const res = await fetch(`/api/issues/${issue.id}/support`, {
        method: "POST"
      });
      const json = (await res.json()) as {
        supported?: boolean;
        votes?: number;
        error?: string;
      };
      if (!res.ok) {
        showToast(json.error || "Erro ao registrar apoio.");
        return;
      }
      setSupported(Boolean(json.supported));
      if (typeof json.votes === "number") {
        setIssue((cur) => ({ ...cur, votes: json.votes! }));
      }
      showToast(
        json.supported
          ? "Apoio registrado! Sua voz fortalece a meta."
          : "Apoio removido."
      );
    } catch {
      showToast("Erro de conexão.");
    } finally {
      setBusy(false);
    }
  }

  async function handleReportSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!area.trim() || !text.trim() || postingReport) return;
    setPostingReport(true);
    try {
      if (demoMode) {
        setReports((cur) => [
          {
            id: "demo-" + Date.now(),
            issue_id: issue.id,
            author: author.trim() || "Morador(a)",
            area: area.trim(),
            text: text.trim(),
            created_at: new Date().toISOString()
          },
          ...cur
        ]);
        setAuthor("");
        setArea("");
        setText("");
        showToast("Relato adicionado (prévia).");
        return;
      }

      const res = await fetch(`/api/issues/${issue.id}/reports`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          author: author.trim() || "Morador(a)",
          area: area.trim(),
          text: text.trim()
        })
      });
      const json = (await res.json()) as {
        report?: IssueReport;
        error?: string;
      };
      if (!res.ok || !json.report) {
        showToast(json.error || "Não foi possível publicar o relato.");
        return;
      }
      setAuthor("");
      setArea("");
      setText("");
      showToast("Relato recebido! Ele aparece após moderação.");
    } catch {
      showToast("Erro de conexão.");
    } finally {
      setPostingReport(false);
    }
  }

  const stepIdx = STATUS_FLOW.indexOf(issue.status);
  const shareUrl =
    typeof window !== "undefined" ? window.location.href : "";
  const shareMsg = [
    `*${issue.title}*`,
    ``,
    `Cidade: ${issue.city} · Tema: ${issue.category} · Status: ${issue.status}`,
    `Meta coletiva: ${issue.votes} de ${issue.goal} apoios.`,
    ``,
    issue.summary,
    shareUrl ? `\nLeia e apoie: ${shareUrl}` : "",
    ``,
    `${SITE_NAME} — ${SITE_SLOGAN}`
  ]
    .filter(Boolean)
    .join("\n");

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pb-12">
      <header className="py-4 border-b border-zinc-200 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5">
          <BrandMark size={30} />
          <span className="font-editorial text-lg font-bold text-zinc-900">
            Pulso <span className="text-pulso">Regional</span>
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="text-xs font-medium text-zinc-600 hover:text-zinc-900"
          >
            ← Voltar para a capa
          </Link>
          <button
            type="button"
            aria-label="Compartilhar matéria"
            onClick={async () => {
              if (navigator.share) {
                try {
                  await navigator.share({
                    title: issue.title,
                    text: issue.summary,
                    url: shareUrl
                  });
                  return;
                } catch {
                  return;
                }
              }
              setShareOpen(true);
            }}
            className="rounded-full bg-pulso px-3.5 py-2 text-xs font-semibold text-white hover:bg-pulso-dark"
          >
            Compartilhar
          </button>
        </div>
      </header>

      <main className="mt-5 space-y-5">
        <article className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-200">
            <div className="text-xs flex flex-wrap items-center gap-2">
              <CityCodeBadge city={issue.city} />
              <span className="uppercase tracking-wider font-bold text-pulso">
                {issue.city}
              </span>
              <span className="text-zinc-500">
                · {issue.category} · {formatDatePt(issue.created_at)}
              </span>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${statusBadgeClass(
                issue.status
              )}`}
            >
              {issue.status}
            </span>
          </div>

          <h1 className="font-editorial text-2xl sm:text-3xl font-bold leading-tight text-zinc-900">
            {issue.title}
          </h1>

          <CoverVisual issue={issue} className="h-56 sm:h-72 w-full" />

          {/* Linha do tempo */}
          <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4">
            <p className="text-xs uppercase tracking-wider font-semibold text-zinc-500 mb-3">
              Andamento da pauta
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {STATUS_FLOW.map((st, idx) => {
                const done = idx <= stepIdx;
                return (
                  <div key={st} className="flex items-center gap-2">
                    <span
                      className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                        done
                          ? "bg-pulso text-white"
                          : "border border-zinc-300 bg-white text-zinc-400"
                      }`}
                    >
                      {done ? "✓" : idx + 1}
                    </span>
                    <span
                      className={`text-xs ${
                        idx === stepIdx
                          ? "font-bold text-zinc-900"
                          : done
                          ? "text-zinc-800"
                          : "text-zinc-400"
                      }`}
                    >
                      {st}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-4">
              <div>
                <h2 className="text-xs uppercase tracking-wider font-semibold text-zinc-500">
                  Resumo editorial
                </h2>
                <p className="mt-2 text-sm sm:text-base leading-relaxed text-zinc-800 whitespace-pre-line">
                  {issue.summary}
                </p>
              </div>
              <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3.5 text-xs space-y-1">
                <p>
                  <span className="text-zinc-500">Fonte e crédito:</span>{" "}
                  <strong>{issue.source_type}</strong>
                  {issue.source_label ? ` — ${issue.source_label}` : ""}
                </p>
                {issue.source_url ? (
                  <a
                    href={issue.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block text-pulso hover:underline break-all"
                  >
                    Abrir referência original ↗
                  </a>
                ) : null}
              </div>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <p className="text-xs uppercase tracking-wider font-semibold text-zinc-500">
                  Meta coletiva
                </p>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-editorial text-4xl font-bold tabular-nums text-zinc-900">
                    {issue.votes}
                  </span>
                  <span className="text-xs text-zinc-500">apoios</span>
                </div>
                <GoalBar votes={issue.votes} goal={issue.goal} />
              </div>
              <div className="space-y-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSupport}
                  className={`w-full py-2.5 rounded-lg text-xs font-semibold transition ${
                    supported
                      ? "border border-pulso bg-pulso-soft text-pulso"
                      : "bg-pulso hover:bg-pulso-dark text-white"
                  }`}
                >
                  {supported ? "✓ Você apoia esta pauta" : "Apoiar esta pauta"}
                </button>
                <button
                  type="button"
                  onClick={() => setShareOpen(true)}
                  className="w-full py-2 rounded-lg text-xs font-medium border border-zinc-200 bg-white hover:bg-zinc-50"
                >
                  Compartilhar no WhatsApp
                </button>
                <button
                  type="button"
                  onClick={() => setStoryOpen(true)}
                  className="w-full py-2 rounded-lg text-xs font-medium border border-zinc-200 bg-white hover:bg-zinc-50"
                >
                  Gerar Card para Stories
                </button>
              </div>
            </div>
          </div>
        </article>

        {/* Relatos comunitários */}
        <section className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6">
          <h2 className="font-editorial text-lg font-bold pb-3 border-b border-zinc-200 text-zinc-900">
            Relatos da comunidade ({reports.length})
          </h2>
          <div className="mt-4 space-y-3">
            {reports.length > 0 ? (
              reports.map((r) => (
                <div
                  key={r.id}
                  className="rounded-lg border border-zinc-200 bg-zinc-50 p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span>
                      <strong>{r.author}</strong> ·{" "}
                      <span className="text-zinc-500">{r.area}</span>
                    </span>
                    <span className="text-zinc-400">
                      {formatDatePt(r.created_at)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-800">
                    {r.text}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-xs text-zinc-500">
                Nenhum relato ainda. Seja o primeiro a contar como esse tema
                aparece no seu bairro.
              </p>
            )}
          </div>

          <form
            onSubmit={handleReportSubmit}
            className="mt-5 pt-4 border-t border-zinc-200 space-y-3"
          >
            <p className="text-xs font-semibold text-zinc-900">
              Enviar relato rápido
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                maxLength={60}
                placeholder="Seu primeiro nome / inicial (opcional)"
                className="px-3 py-2 rounded-lg text-xs bg-zinc-50 border border-zinc-200"
              />
              <input
                type="text"
                required
                value={area}
                onChange={(e) => setArea(e.target.value)}
                maxLength={80}
                placeholder="Bairro e cidade (ex.: Centro, Ibiraçu)"
                className="px-3 py-2 rounded-lg text-xs bg-zinc-50 border border-zinc-200"
              />
            </div>
            <textarea
              rows={2}
              required
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={400}
              placeholder="Seu relato curto..."
              className="w-full px-3 py-2 rounded-lg text-xs bg-zinc-50 border border-zinc-200"
            />
            <button
              type="submit"
              disabled={postingReport}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-pulso hover:bg-pulso-dark text-white"
            >
              {postingReport ? "Publicando..." : "Publicar relato"}
            </button>
          </form>
        </section>

        {/* Pautas relacionadas */}
        {related.length > 0 ? (
          <section className="space-y-3">
            <h2 className="font-editorial text-lg font-bold text-zinc-900">
              Pautas relacionadas
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {related.map((r) => (
                <Link
                  key={r.id}
                  href={`/pauta/${r.id}`}
                  className="block rounded-xl border border-zinc-200 bg-white p-4 hover:border-pulso transition"
                >
                  <div className="flex items-center gap-1.5 text-xs mb-1.5">
                    <CityCodeBadge city={r.city} />
                    <span className="font-semibold">{r.city}</span>
                    <span className="text-zinc-500">· {r.category}</span>
                  </div>
                  <p className="font-editorial text-base font-bold leading-snug text-zinc-900">
                    {r.title}
                  </p>
                  <p className="mt-2 text-xs text-zinc-500">
                    {r.votes} apoios · {r.status}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
      </main>

      <Modal
        open={shareOpen}
        kicker="Compartilhar pauta"
        title="Texto pronto para WhatsApp"
        onClose={() => setShareOpen(false)}
      >
        <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3.5 text-xs sm:text-sm leading-relaxed whitespace-pre-line">
          {shareMsg}
        </div>
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(shareMsg);
                showToast("Mensagem copiada para o WhatsApp!");
              } catch {
                showToast("Selecione e copie o texto acima.");
              }
              setShareOpen(false);
            }}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-pulso hover:bg-pulso-dark text-white"
          >
            Copiar mensagem
          </button>
        </div>
      </Modal>

      <StoryCardModal
        issue={storyOpen ? issue : null}
        onClose={() => setStoryOpen(false)}
        onDownloaded={() => showToast("Card PNG baixado!")}
      />

      {toast ? (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-lg text-xs font-medium bg-zinc-900 text-white shadow-lg max-w-sm text-center">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
