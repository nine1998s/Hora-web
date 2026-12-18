import React from "react";

/**
 * Minimalist geometric celestial emblem placeholder for ARMKANGHORA (โหรทายหนู).
 * Replace with the official brand logo file once extracted/provided.
 */
export function BrandMark({
  className = "h-9 w-9",
  tone = "gold",
}: {
  className?: string;
  tone?: "gold" | "dark";
}) {
  const stroke = tone === "gold" ? "#D6B66C" : "#B89554";
  const accent = tone === "gold" ? "#F3E2B3" : "#10182C";
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle cx="24" cy="24" r="21" stroke={stroke} strokeWidth="1" strokeOpacity="0.65" />
      <circle cx="24" cy="24" r="16.5" stroke={stroke} strokeWidth="0.75" strokeDasharray="2 3" />
      {/* Crescent moon */}
      <path
        d="M27.5 13.5C22.2 14.3 18.2 18.8 18.2 24.1C18.2 29.4 22.2 33.9 27.5 34.7C21.5 35.8 15.2 31.1 15.2 24.1C15.2 17.1 21.5 12.4 27.5 13.5Z"
        fill={stroke}
      />
      {/* Four-point Thai-inspired guiding star */}
      <path
        d="M29.5 17.5L30.8 21.7L35 23L30.8 24.3L29.5 28.5L28.2 24.3L24 23L28.2 21.7L29.5 17.5Z"
        fill={accent}
      />
      {/* Cardinal ticks */}
      <path d="M24 2V5.5M24 42.5V46M2 24H5.5M42.5 24H46" stroke={stroke} strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}

export function SectionDivider({
  tone = "dark",
  className = "",
}: {
  tone?: "dark" | "light";
  className?: string;
}) {
  const lineClass = tone === "dark" ? "gold-hairline" : "gold-hairline-dark";
  const color = tone === "dark" ? "#D6B66C" : "#B89554";
  return (
    <div className={`flex items-center justify-center gap-4 ${className}`} aria-hidden="true">
      <div className={`flex-1 max-w-44 ${lineClass}`} />
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none">
        <path d="M12 2L14 10L22 12L14 14L12 22L10 14L2 12L10 10L12 2Z" fill={color} fillOpacity="0.85" />
      </svg>
      <div className={`flex-1 max-w-44 ${lineClass}`} />
    </div>
  );
}

export function ZodiacStrip() {
  const signs = [
    { symbol: "♈", name: "เมษ" },
    { symbol: "♉", name: "พฤษภ" },
    { symbol: "♊", name: "เมถุน" },
    { symbol: "♋", name: "กรกฎ" },
    { symbol: "♌", name: "สิงห์" },
    { symbol: "♍", name: "กันย์" },
    { symbol: "♎", name: "ตุล" },
    { symbol: "♏", name: "พิจิก" },
    { symbol: "♐", name: "ธนู" },
    { symbol: "♑", name: "มังกร" },
    { symbol: "♒", name: "กุมภ์" },
    { symbol: "♓", name: "มีน" },
  ];
  return (
    <div
      className="relative z-10 border-y border-gold/15 bg-navy-deep/75 backdrop-blur-sm"
      aria-label="ทั้ง 12 ราศีในดวงจักรราศีไทย"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-6 gap-2 px-4 py-3.5 sm:grid-cols-12 sm:px-6 lg:px-8">
        {signs.map((s) => (
          <div
            key={s.name}
            className="flex flex-col items-center justify-center gap-0.5 text-muted/65 transition-colors hover:text-gold"
          >
            <span className="font-display-serif text-lg leading-none" aria-hidden="true">
              {s.symbol}
            </span>
            <span className="text-[11px] tracking-wide">{s.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
