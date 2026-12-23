"use client";

import React from "react";

export function Modal({
  open,
  kicker,
  title,
  onClose,
  children
}: {
  open: boolean;
  kicker: string;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-xl bg-white border border-zinc-200 p-5 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-zinc-200">
          <div>
            <p className="text-xs uppercase tracking-wider font-semibold text-pulso">
              {kicker}
            </p>
            <h3 className="font-editorial text-lg font-bold text-zinc-900 mt-0.5">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-xs px-2.5 py-1 rounded-md border border-zinc-200 text-zinc-500 hover:text-zinc-900 shrink-0"
          >
            Fechar
          </button>
        </div>
        <div className="mt-4 text-sm leading-relaxed text-zinc-800">
          {children}
        </div>
      </div>
    </div>
  );
}
