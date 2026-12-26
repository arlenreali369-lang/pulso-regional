"use client";

import type { Ad } from "@/lib/types";

export function cleanSummary(summary: string): string {
  return summary
    .split(/\n+/)
    .filter((line) => !/publicidade/i.test(line) && !/s\.shopee\.com\.br/i.test(line))
    .join("\n\n")
    .trim();
}

export default function ProductAdCard({ ad }: { ad: Ad }) {
  const isShopee = /shopee/i.test(`${ad.company} ${ad.link}`);
  return (
    <a
      href={ad.link}
      target="_blank"
      rel="noopener noreferrer sponsored"
      onClick={() => {
        fetch(`/api/ads/${ad.id}/click`, { method: "POST", keepalive: true }).catch(() => undefined);
      }}
      className="group block overflow-hidden rounded-3xl border-2 border-orange-300 bg-white shadow-lg transition hover:shadow-xl"
      aria-label={`${ad.tagline} — ver oferta`}
    >
      {ad.image_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={ad.image_url} alt={ad.tagline} className="h-80 w-full object-cover sm:h-96" />
      ) : null}
      <div className="space-y-3 p-5 sm:p-6">
        <span className="inline-block rounded-full bg-orange-100 px-3 py-1 text-xs font-black uppercase tracking-wide text-orange-700">
          {isShopee ? "Publicidade · Shopee (afiliado)" : "Publicidade"}
        </span>
        <p className="text-xl font-black leading-snug text-zinc-900 sm:text-2xl">{ad.tagline}</p>
        <span className="block rounded-2xl bg-orange-500 px-5 py-4 text-center text-lg font-black text-white transition group-hover:bg-orange-600">
          {isShopee ? "Ver oferta na Shopee →" : ad.cta || "Ver oferta →"}
        </span>
      </div>
    </a>
  );
}
