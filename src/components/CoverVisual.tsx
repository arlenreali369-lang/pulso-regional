import React from "react";
import { formatDatePt } from "@/lib/constants";
import type { Issue } from "@/lib/types";

export function CoverVisual({
  issue,
  className = "h-44 w-full"
}: {
  issue: Issue;
  className?: string;
}) {
  if (issue.image_url) {
    return (
      <div
        className={`relative rounded-lg overflow-hidden border border-zinc-200 bg-zinc-100 ${className}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={issue.image_url}
          alt={issue.title}
          className="w-full h-full object-cover  object-top"
        />
        {issue.image_credit ? (
          <span
            className="absolute bottom-2 right-2 px-2 py-0.5 rounded text-xs text-white"
            style={{ background: "rgba(0,0,0,0.62)" }}
          >
            {issue.image_credit}
          </span>
        ) : null}
      </div>
    );
  }

  const coverClass = issue.cover_style || "editorial-cover";
  return (
    <div
      className={`${coverClass} ${className} rounded-lg p-4 sm:p-5 flex flex-col justify-between text-white relative overflow-hidden`}
    >
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="uppercase tracking-widest font-semibold opacity-90">
          {issue.city}
        </span>
        <span
          className="px-2 py-0.5 rounded-full text-xs font-medium"
          style={{ background: "rgba(255,255,255,0.16)" }}
        >
          {issue.category}
        </span>
      </div>
      <div>
        <p className="font-editorial text-base sm:text-lg font-bold leading-snug line-clamp-3">
          {issue.title}
        </p>
        <p className="mt-1.5 text-xs opacity-75">
          Pulso Regional · {formatDatePt(issue.created_at)}
        </p>
      </div>
    </div>
  );
}
