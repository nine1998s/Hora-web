"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Pause, Play, Sparkles } from "lucide-react";
import { BRAND } from "@/lib/config";
import { getDictionary, localePath, type Locale } from "@/lib/i18n";
import { CelestialSphere } from "./zodiac/CelestialSphere";
import { ZodiacSelector } from "./zodiac/ZodiacSelector";
import { ZodiacInfo } from "./zodiac/ZodiacInfo";
import type { ZodiacSign } from "./zodiac/zodiac-data";

const EASE = [0.22, 1, 0.36, 1] as const;

export function HeroSection({
  locale = "th",
  taglineEn,
  headline,
  subtitle,
}: {
  locale?: Locale;
  taglineEn: string;
  headline: string;
  subtitle: string;
}) {
  const [paused, setPaused] = useState(false);
  const [selectedSign, setSelectedSign] = useState<ZodiacSign | null>(null);
  const dict = getDictionary(locale);

  return (
    <section
      data-testid="hero-section"
      data-selected-zodiac={selectedSign?.id ?? ""}
      className="relative flex min-h-[92dvh] flex-col justify-between overflow-x-clip overflow-y-hidden bg-navy pt-20"
    >
      {/* Subtle deep-navy celestial nebula backdrop */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <Image
          src="/images/backgrounds/navy-celestial-texture.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover opacity-55"
        />
        {/* Soft cosmic sapphire glow behind the 3D sphere on the right */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 72% 48%, rgba(44, 72, 130, 0.36) 0%, rgba(16, 24, 44, 0.25) 38%, rgba(11, 17, 32, 0.92) 78%)",
          }}
        />
      </div>

      {/* Interactive 3D Three.js + GSAP Celestial Armillary Sphere */}
      <CelestialSphere selectedSign={selectedSign} paused={paused} />

      {/* Editorial gradient scrim preserving crisp text contrast on the left & bottom */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[2]"
        style={{
          background:
            "linear-gradient(100deg, rgba(16,24,44,0.92) 0%, rgba(16,24,44,0.78) 38%, rgba(16,24,44,0.18) 66%, rgba(16,24,44,0.08) 100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-40"
        style={{ background: "linear-gradient(to top, #0B1120 0%, transparent 100%)" }}
      />

      {/* Main editorial content (exact preserved layout & hierarchy) */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 items-center px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <div className="max-w-2xl">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="inline-flex items-center gap-2 rounded-full border border-gold/35 bg-navy/70 px-4 py-1.5 text-xs tracking-[0.2em] text-gold uppercase backdrop-blur-sm"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span lang="en">{taglineEn}</span>
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1, ease: EASE }}
            lang="en"
            className="font-display-serif mt-6 text-4xl font-semibold tracking-[0.12em] text-cream sm:text-6xl lg:text-7xl"
          >
            {BRAND.nameEn}
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.18, ease: EASE }}
            className="mt-3 text-2xl font-medium tracking-wide text-gold-light sm:text-3xl lg:text-4xl"
          >
            <span lang="th" className="block text-base font-normal tracking-[0.22em] text-gold sm:text-lg">
              {BRAND.nameTh}
            </span>
            <span className="mt-3 block leading-snug text-cream">{headline}</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.28, ease: EASE }}
            className="mt-6 max-w-xl text-base leading-relaxed text-muted sm:text-lg"
          >
            {subtitle}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.38, ease: EASE }}
            className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center"
          >
            <Link
              href={localePath(locale, "/booking")}
              className="group inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-gold px-7 py-3.5 text-sm font-semibold text-navy shadow-lg shadow-gold/20 transition-all hover:bg-gold-light hover:shadow-gold/35 sm:text-base"
            >
              {dict.hero.ctaPrimary}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
            <Link
              href={localePath(locale, "/services")}
              className="inline-flex min-h-12 items-center justify-center rounded-full border border-gold/40 bg-navy/50 px-7 py-3.5 text-sm font-medium text-cream backdrop-blur-sm transition-colors hover:border-gold hover:bg-deep-blue/80 hover:text-gold sm:text-base"
            >
              {dict.hero.ctaSecondary}
            </Link>
          </motion.div>

          {/* Ambient motion pause button (WCAG 2.2.2) — helper hint stays mounted to prevent layout shift */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.55 }}
            className="mt-7 flex flex-wrap items-center gap-3"
          >
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-full border border-gold/20 bg-navy/60 px-3 py-1.5 text-xs text-muted transition-colors hover:border-gold/50 hover:text-cream"
            >
              {paused ? (
                <>
                  <Play className="h-3 w-3" aria-hidden="true" />
                  {dict.hero.playMotion}
                </>
              ) : (
                <>
                  <Pause className="h-3 w-3" aria-hidden="true" />
                  {dict.hero.pauseMotion}
                </>
              )}
            </button>
            <span
              aria-hidden={Boolean(selectedSign)}
              className={`text-xs text-muted/75 transition-opacity duration-300 ${
                selectedSign ? "pointer-events-none opacity-0" : "opacity-100"
              }`}
            >
              {locale === "en"
                ? "Select a zodiac sign below to reveal its constellation"
                : "เลือกราศีด้านล่างเพื่อชมกลุ่มดาว 3 มิติ"}
            </span>
          </motion.div>
        </div>

        {/* Floating Zodiac Info Overlay — positioned absolutely out of normal flow (0px layout shift) */}
        <div className="pointer-events-none absolute inset-x-4 bottom-4 z-20 flex justify-center sm:left-auto sm:right-6 sm:justify-end lg:bottom-7 lg:right-8">
          <ZodiacInfo sign={selectedSign} onReset={() => setSelectedSign(null)} locale={locale} />
        </div>
      </div>

      {/* Bottom Interactive 12-Zodiac Selector */}
      <ZodiacSelector
        selectedId={selectedSign?.id ?? null}
        onSelect={(sign) => setSelectedSign(sign)}
        locale={locale}
      />
    </section>
  );
}
