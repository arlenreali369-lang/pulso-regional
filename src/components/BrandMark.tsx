import React from "react";

export function BrandMark({ size = 38 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="1"
        y="1"
        width="34"
        height="34"
        rx="8"
        stroke="#C8432E"
        strokeWidth="1.75"
        fill="rgba(200,67,46,0.08)"
      />
      <circle cx="11" cy="21" r="3" fill="#C8432E" opacity="0.55" />
      <circle cx="18" cy="14" r="3.4" fill="#C8432E" />
      <circle cx="25" cy="21" r="3" fill="#C8432E" opacity="0.8" />
      <path
        d="M11 21L18 14L25 21"
        stroke="#C8432E"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.55"
      />
    </svg>
  );
}
