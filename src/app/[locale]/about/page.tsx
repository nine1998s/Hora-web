import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Info } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { SectionDivider } from "@/components/BrandMark";
import { getSiteContent } from "@/lib/db";
import { BRAND } from "@/lib/config";
import { localePath, resolveLocale } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = resolveLocale((await params).locale);
  const content = await getSiteContent();

  return (
    <PublicShell locale={locale}>
      <section className="relative overflow-hidden bg-navy pt-32 pb-20 sm:pt-40 sm:pb-24">
        <Image src="/images/backgrounds/navy-celestial-texture.jpg" alt="" fill sizes="100vw" className="object-cover opacity-35" />
        <div className="relative z-10 mx-auto max-w-4xl px-4 text-center sm:px-6">
          <p lang="en" className="font-display-serif text-sm font-medium tracking-[0.28em] text-gold uppercase">
            About {BRAND.nameEn}
          </p>
          <h1 className="mt-3 text-3xl font-semibold text-cream sm:text-5xl">
            {locale === "en" ? `Story & Philosophy of ${BRAND.nameEn}` : `เรื่องราวและปรัชญาของ ${BRAND.nameTh}`}
          </h1>
        </div>
      </section>

      <section className="bg-ivory py-24 text-ink">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-6">
            <h2 className="text-3xl font-semibold text-ink">
              {locale === "en" && content.brand_intro_title_en ? content.brand_intro_title_en : content.brand_intro_title}
            </h2>
            <p className="mt-5 text-base leading-relaxed text-ink-muted">
              {locale === "en" && content.brand_intro_body_en ? content.brand_intro_body_en : content.brand_intro_body}
            </p>
            <p className="mt-4 text-base leading-relaxed text-ink-muted">
              {locale === "en" && content.philosophy_body_en ? content.philosophy_body_en : content.philosophy_body}
            </p>
          </div>
          <div className="lg:col-span-6">
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-antique-gold/30 shadow-xl">
              <Image src="/images/astrology/horathainu-astrolabe.jpg" alt="Horathainu golden astrolabe" fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-gold/15 bg-deep-blue py-24">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="rounded-3xl border border-gold/25 bg-navy/80 p-8 sm:p-12">
            <p lang="en" className="font-display-serif text-sm tracking-[0.24em] text-gold uppercase">Astrologer Profile</p>
            <h2 className="mt-2 text-2xl font-semibold text-cream sm:text-3xl">{content.astrologer_name}</h2>
            <p className="mt-1 text-sm text-gold/90">
              {locale === "en" && content.astrologer_title_en ? content.astrologer_title_en : content.astrologer_title}
            </p>
            <SectionDivider className="my-6 max-w-xs justify-start" />
            <p className="text-base leading-relaxed text-cream/90">
              {locale === "en" && content.astrologer_bio_en ? content.astrologer_bio_en : content.astrologer_bio}
            </p>
            <div className="mt-6 flex items-start gap-3 rounded-xl border border-gold/25 bg-deep-blue/80 p-4 text-xs text-muted sm:text-sm">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
              <p>
                {locale === "en" && content.astrologer_credentials_note_en
                  ? content.astrologer_credentials_note_en
                  : content.astrologer_credentials_note}
              </p>
            </div>
            <div className="mt-8">
              <Link href={localePath(locale, "/booking")} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-gold px-7 text-sm font-semibold text-navy hover:bg-gold-light">
                {locale === "en" ? "Book a Private Reading" : "จองคิวพยากรณ์ส่วนตัว"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
