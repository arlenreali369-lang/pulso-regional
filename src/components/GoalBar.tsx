import React from "react";

export function GoalBar({ votes, goal }: { votes: number; goal: number }) {
  const safeGoal = Math.max(1, goal || 300);
  const pct = Math.min(100, Math.round((votes / safeGoal) * 100));
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span>
          <strong className="text-zinc-900 tabular-nums">{votes}</strong>{" "}
          <span className="text-zinc-500">de {safeGoal} apoios</span>
        </span>
        <span className="text-zinc-500 tabular-nums">{pct}%</span>
      </div>
      <div className="h-1.5 rounded-full bg-zinc-100 border border-zinc-200 overflow-hidden">
        <div
          className="h-full rounded-full bg-pulso transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function statusBadgeClass(status: string): string {
  switch (status) {
    case "Em alta":
      return "bg-pulso-soft text-pulso border border-pulso/30";
    case "Em análise":
      return "bg-zinc-100 text-zinc-800 border border-zinc-200";
    case "Encaminhada":
      return "bg-amber-50 text-amber-800 border border-amber-200";
    case "Concluída":
      return "bg-emerald-50 text-emerald-800 border border-emerald-200";
    default:
      return "bg-zinc-100 text-zinc-600 border border-zinc-200";
  }
}

export function CityCodeBadge({ city }: { city: string }) {
  const code =
    city === "João Neiva"
      ? "JN"
      : city === "Ibiraçu"
      ? "IB"
      : city === "Aracruz"
      ? "AR"
      : "3C";
  return (
    <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded text-xs font-bold border border-zinc-200 bg-zinc-50 text-zinc-800">
      {code}
    </span>
  );
}
