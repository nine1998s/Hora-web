"use client";

import { useRef } from "react";
import { motion } from "framer-motion";
import { ZODIAC_SIGNS, type ZodiacSign } from "./zodiac-data";
import { ZodiacIcon } from "./ZodiacIcon";
import type { Locale } from "@/types";

export function ZodiacSelector({
  selectedId,
  onSelect,
  locale = "th",
}: {
  selectedId: string | null;
  onSelect: (sign: ZodiacSign) => void;
  locale?: Locale;
}) {
  const btnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const isEn = locale === "en";

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      const next = (idx + 1) % ZODIAC_SIGNS.length;
      btnRefs.current[next]?.focus();
      onSelect(ZODIAC_SIGNS[next]);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const prev = (idx - 1 + ZODIAC_SIGNS.length) % ZODIAC_SIGNS.length;
      btnRefs.current[prev]?.focus();
      onSelect(ZODIAC_SIGNS[prev]);
    }
  };

  return (
    <div
      data-testid="zodiac-selector"
      className="relative z-20 border-y border-gold/20 bg-navy-deep/82 backdrop-blur-md"
      role="region"
      aria-label={isEn ? "Select a zodiac constellation" : "เลือกราศีเพื่อดูกลุ่มดาว 3 มิติ"}
    >
      <div className="mx-auto max-w-7xl px-2 py-2.5 sm:px-6 lg:px-8">
        <div
          role="group"
          aria-label={isEn ? "Twelve zodiac signs" : "ทั้ง 12 ราศี"}
          className="flex gap-1 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:grid lg:grid-cols-12 lg:overflow-visible"
        >
          {ZODIAC_SIGNS.map((sign, idx) => {
            const active = selectedId === sign.id;
            return (
              <button
                key={sign.id}
                ref={(el) => {
                  btnRefs.current[idx] = el;
                }}
                type="button"
                aria-pressed={active}
                aria-label={`${sign.name_th} — ${sign.name_en}`}
                onClick={() => onSelect(sign)}
                onKeyDown={(e) => handleKeyDown(e, idx)}
                className={`group relative flex min-h-14 min-w-[74px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1.5 transition-all duration-200 active:scale-95 lg:min-w-0 ${
                  active
                    ? "bg-gold/12 text-gold"
                    : "text-muted/75 hover:bg-deep-blue/70 hover:text-cream"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="zodiac-active-pill"
                    transition={{ type: "spring", stiffness: 360, damping: 30 }}
                    className="pointer-events-none absolute inset-0 rounded-xl border border-gold/60 bg-gold/10 shadow-[inset_0_0_18px_rgba(214,182,108,0.18)]"
                  />
                )}
                <ZodiacIcon symbol={sign.symbol} active={active} />
                <span className="relative z-10 text-[11px] font-medium leading-tight tracking-wide">
                  {isEn ? sign.name_en : sign.name_th}
                </span>
                <span
                  className={`relative z-10 text-[9px] leading-none ${
                    active ? "text-gold-light/90" : "text-muted/50"
                  }`}
                >
                  {isEn ? sign.name_th : sign.name_en}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
