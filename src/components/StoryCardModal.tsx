"use client";

import React, { useEffect, useRef } from "react";
import { CITY_CODES, SITE_SLOGAN } from "@/lib/constants";
import type { Issue } from "@/lib/types";
import { Modal } from "./Modal";

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function StoryCardModal({
  issue,
  onClose,
  onDownloaded
}: {
  issue: Issue | null;
  onClose: () => void;
  onDownloaded?: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!issue || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, "#1E1716");
    grad.addColorStop(0.58, "#7D2C1F");
    grad.addColorStop(1, "#C8432E");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.beginPath();
    ctx.arc(W - 60, 80, 140, 0, Math.PI * 2);
    ctx.fill();

    const code = CITY_CODES[issue.city] || "3C";
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fillRect(42, 46, 232, 36);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 17px sans-serif";
    ctx.fillText(`PULSO REGIONAL · ${code}`, 58, 70);

    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = "600 18px sans-serif";
    ctx.fillText(
      `${issue.city.toUpperCase()}  •  ${issue.category.toUpperCase()}`,
      42,
      132
    );

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 36px Georgia, serif";
    const lines = wrapCanvasText(ctx, issue.title, W - 84).slice(0, 5);
    let y = 192;
    for (const line of lines) {
      ctx.fillText(line, 42, y);
      y += 46;
    }

    const pct = Math.min(
      100,
      Math.round((issue.votes / Math.max(1, issue.goal)) * 100)
    );
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fillRect(42, H - 180, W - 84, 14);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(42, H - 180, ((W - 84) * pct) / 100, 14);

    ctx.font = "bold 26px Georgia, serif";
    ctx.fillText(`${issue.votes} / ${issue.goal} apoios`, 42, H - 128);
    ctx.font = "18px sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.fillText(`Status: ${issue.status}`, 42, H - 96);

    ctx.fillStyle = "rgba(255,255,255,0.68)";
    ctx.font = "14px sans-serif";
    ctx.fillText(SITE_SLOGAN, 42, H - 40);
  }, [issue]);

  function handleDownload() {
    if (!canvasRef.current || !issue) return;
    const link = document.createElement("a");
    link.download = `pulso-regional-${CITY_CODES[issue.city] || "3C"}.png`;
    link.href = canvasRef.current.toDataURL("image/png");
    link.click();
    onDownloaded?.();
  }

  return (
    <Modal
      open={Boolean(issue)}
      kicker="Card pronto para Stories & WhatsApp"
      title="Prévia da arte editorial"
      onClose={onClose}
    >
      <div className="flex flex-col items-center gap-4">
        <canvas
          ref={canvasRef}
          width={540}
          height={675}
          className="w-full max-w-[270px] rounded-xl border border-zinc-200 shadow-sm"
        />
        <button
          type="button"
          onClick={handleDownload}
          className="w-full px-4 py-2.5 rounded-lg text-xs font-semibold bg-pulso hover:bg-pulso-dark text-white transition"
        >
          Baixar imagem PNG
        </button>
        <p className="text-xs text-zinc-500 text-center">
          Gerado no seu aparelho — pronto para compartilhar nos Stories ou grupos.
        </p>
      </div>
    </Modal>
  );
}
