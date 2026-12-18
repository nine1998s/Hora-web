import Image from "next/image";
import Link from "next/link";
import { Info } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { ServicesCatalog } from "@/components/ServicesCatalog";
import { listServices } from "@/lib/db";
import { getDictionary, localePath, resolveLocale } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function ServicesPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = resolveLocale((await params).locale);
  const dict = getDictionary(locale);
  const services = await listServices({ activeOnly: true });

  return (
    <PublicShell locale={locale}>
      <section className="relative overflow-hidden bg-navy pt-32 pb-16 sm:pt-40 sm:pb-20">
        <Image src="/images/backgrounds/navy-celestial-texture.jpg" alt="" fill sizes="100vw" className="object-cover opacity-35" />
        <div className="relative z-10 mx-auto max-w-4xl px-4 text-center sm:px-6">
          <p lang="en" className="font-display-serif text-sm tracking-[0.28em] text-gold uppercase">{dict.services.pageEyebrow}</p>
          <h1 className="mt-3 text-3xl font-semibold text-cream sm:text-5xl">{dict.services.pageTitle}</h1>
          <p className="mx-auto mt-5 max-w-2xl text-base text-muted sm:text-lg">{dict.services.pageSubtitle}</p>
        </div>
      </section>

      <section className="bg-navy pb-24 sm:pb-32">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 flex flex-col items-start justify-between gap-4 rounded-2xl border border-gold/30 bg-deep-blue p-6 sm:flex-row sm:items-center">
            <div>
              <p lang="en" className="font-display-serif text-xs tracking-[0.22em] text-gold uppercase">
                Free Interactive Trial
              </p>
              <h2 className="mt-1 text-xl font-semibold text-cream">
                {locale === "en" ? "ARMKANGHORA Horary Astrology (Horathainu)" : "ทดลองใช้งานดวงยามโหรทายหนูฟรี"}
              </h2>
              <p className="mt-1 text-xs text-muted sm:text-sm">
                {locale === "en"
                  ? "Experience the guided horary question and 8-period dial workflow before booking a private session."
                  : "สัมผัสขั้นตอนการตั้งคำถามและดูแผนผังดวงยาม 8 ชั่วยามก่อนตัดสินใจจองคิวพยากรณ์ส่วนตัว"}
              </p>
            </div>
            <Link
              href={localePath(locale, "/horary")}
              className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-gold px-6 text-xs font-semibold text-navy hover:bg-gold-light sm:text-sm"
            >
              {locale === "en" ? "Open Horary Trial →" : "เปิดทดลองดวงยาม →"}
            </Link>
          </div>
          <ServicesCatalog services={services} locale={locale} />

          <div className="mt-14 flex flex-col items-start justify-between gap-4 rounded-2xl border border-gold/20 bg-deep-blue/70 p-6 sm:flex-row sm:items-center sm:p-8">
            <div className="flex items-start gap-3">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-gold" aria-hidden="true" />
              <div className="text-sm text-muted">
                <p className="font-semibold text-cream">{dict.services.pricingNoteTitle}</p>
                <p className="mt-1 leading-relaxed">{dict.services.pricingNoteBody}</p>
              </div>
            </div>
            <Link href={localePath(locale, "/contact")} className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-gold/35 px-5 text-xs font-medium text-gold hover:bg-gold hover:text-navy sm:text-sm">
              {dict.home.ctaContact}
            </Link>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
