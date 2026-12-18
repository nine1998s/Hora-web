import type { Metadata } from "next";
import Image from "next/image";
import { PublicShell } from "@/components/PublicShell";
import { HorathainuLiveStudio } from "@/modules/horary/components/HorathainuLiveStudio";
import { BRAND } from "@/lib/config";
import { resolveLocale } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);
  return {
    title:
      locale === "en"
        ? "Horathainu Horary Astrology (LIVE 112-Chart System)"
        : "ดวงยามโหรทายหนู (LIVE 112 ดวง)",
    description:
      locale === "en"
        ? `Authentic ${BRAND.nameEn} Horathainu 112-chart lookup engine with LIVE Asia/Bangkok clock, MANUAL mode, and Time/Zodiac/House outer rings.`
        : `ระบบดวงยามโหรทายหนูต้นฉบับ 112 ดวง โดย ${BRAND.nameEn} แสดงผลแบบ LIVE ตามเวลาไทย พร้อมโหมด MANUAL และวงนอก 3 โหมด (เวลา ราศี เรือนภพ)`,
  };
}

export default async function HoraryPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = resolveLocale((await params).locale);
  const isEn = locale === "en";

  return (
    <PublicShell locale={locale}>
      <section className="relative overflow-hidden bg-navy pt-32 pb-12 sm:pt-40 sm:pb-14">
        <Image
          src="/images/astrology/horathainu-astrolabe.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover opacity-25"
        />
        <div
          className="absolute inset-0"
          style={{ background: "linear-gradient(to bottom, rgba(16,24,44,0.82), #10182C)" }}
        />
        <div className="relative z-10 mx-auto max-w-4xl px-4 text-center sm:px-6">
          <p lang="en" className="font-display-serif text-sm font-medium tracking-[0.28em] text-gold uppercase">
            ARMKANGHORA · Verified 112-Chart Engine
          </p>
          <h1 className="mt-3 text-3xl font-semibold text-cream sm:text-5xl">
            {isEn ? "Horathainu Horary Wheel" : "ดวงยามโหรทายหนู"}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-muted sm:text-lg">
            {isEn
              ? "Authoritative 7-weekday × 16-Yam (112 charts) database with exact 06:00:01 Asia/Bangkok day boundary, 90-minute Yams, and 7m 30s time cells."
              : "ฐานข้อมูลต้นฉบับ 7 วัน × 16 ยาม (112 ดวง) ตามขอบเขตวัน 06:00:01 น. เวลาประเทศไทย ยามละ 90 นาที ช่องละ 7 นาที 30 วินาที"}
          </p>
        </div>
      </section>

      <section className="bg-navy pb-24 sm:pb-32">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <HorathainuLiveStudio locale={locale} />
        </div>
      </section>
    </PublicShell>
  );
}
