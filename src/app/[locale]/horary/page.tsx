import type { Metadata } from "next";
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
        : `เครื่องมือพยากรณ์ยามอัฐกาล 7 วัน / 112 ดวงยาม โดย ${BRAND.nameEn} แสดงผลแบบ LIVE ตามเวลาไทย พร้อมโหมดเลือกเองและวงนอก 3 โหมด`,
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
      <section className="min-h-screen bg-[#1A1324] pt-28 pb-16 sm:pt-32 sm:pb-24">
        <div className="mx-auto max-w-[1060px] px-4 sm:px-6">
          {/* 1:1 Centered Header matching ARMKANGHORA V2.6 FINAL */}
          <header className="border-b border-[#DFB870]/35 pb-6 text-center">
            <p className="text-xs font-medium tracking-[0.26em] text-[#DFB870] uppercase">
              ❖ ARMKANGHORA ❖
            </p>
            <h1
              style={{ fontFamily: "var(--font-charm), serif" }}
              className="mt-2 text-4xl font-bold text-[#E5C27D] sm:text-5xl"
            >
              {isEn ? "Horathainu Horary Astrology" : "ดวงยามโหรทายหนู"}
            </h1>
            <p
              style={{ fontFamily: "var(--font-sarabun), 'TH SarabunPSK', sans-serif" }}
              className="mt-2.5 text-sm text-[#D5CBB8] sm:text-base"
            >
              {isEn
                ? "Eight-Yam Horary Astrology Instrument • 7 Weekdays / 112 Charts"
                : "เครื่องมือพยากรณ์ยามอัฐกาล • 7 วัน / 112 ดวงยาม"}
            </p>
          </header>

          <div className="mt-6">
            <HorathainuLiveStudio locale={locale} />
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
