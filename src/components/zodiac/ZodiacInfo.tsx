"use client";

import { AnimatePresence, motion } from "framer-motion";
import { RotateCcw } from "lucide-react";
import type { ZodiacSign } from "./zodiac-data";
import type { Locale } from "@/types";

export function ZodiacInfo({
  sign,
  onReset,
  locale = "th",
}: {
  sign: ZodiacSign | null;
  onReset: () => void;
  locale?: Locale;
}) {
  const isEn = locale === "en";

  return (
    <AnimatePresence mode="wait">
      {sign && (
        <motion.aside
          key={sign.id}
          data-testid="zodiac-info-panel"
          initial={{ opacity: 0, y: 14, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.97 }}
          transition={{ duration: 0.38, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
          aria-live="polite"
          className="pointer-events-auto w-full max-w-sm rounded-2xl border border-gold/35 bg-navy/82 px-5 py-4 shadow-2xl shadow-black/40 backdrop-blur-md"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="font-display-serif inline-flex h-10 w-10 items-center justify-center rounded-full border border-gold/40 bg-gold/15 text-2xl text-gold"
              >
                {sign.symbol}
              </span>
              <div>
                <p className="text-sm font-semibold text-cream">
                  {sign.name_th}{" "}
                  <span lang="en" className="font-display-serif ml-1 font-medium text-gold">
                    {sign.name_en}
                  </span>
                </p>
                <p className="text-[11px] text-gold/80">
                  {isEn ? sign.element_en : sign.element_th} ·{" "}
                  {isEn ? "Illustrative constellation" : "กลุ่มดาวจำลองเชิงทัศนศิลป์"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onReset}
              aria-label={isEn ? "Reset constellation view" : "รีเซ็ตมุมมองกลุ่มดาว"}
              className="inline-flex h-8 items-center gap-1 rounded-full border border-gold/25 px-2.5 text-[11px] text-muted transition-colors hover:border-gold hover:text-gold"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              {isEn ? "Reset" : "รีเซ็ต"}
            </button>
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-muted">
            {isEn ? sign.description_en : sign.description_th}
          </p>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
