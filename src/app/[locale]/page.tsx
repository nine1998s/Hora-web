import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Compass,
  Eye,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { HeroSection } from "@/components/HeroSection";
import { SectionDivider } from "@/components/BrandMark";
import { FadeUp, StaggerGrid, StaggerItem } from "@/components/Motion";
import { ServiceCard } from "@/components/ServiceCard";
import { FaqAccordion } from "@/components/FaqAccordion";
import { getSiteContent, listArticles, listServices, listTestimonials } from "@/lib/db";
import { BRAND, formatLocalizedDate, getSiteUrl, pickArticleText } from "@/lib/config";
import { getDictionary, localePath, resolveLocale } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function LocalizedHomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = resolveLocale((await params).locale);
  const dict = getDictionary(locale);

  const [content, services, articles, testimonials] = await Promise.all([
    getSiteContent(),
    listServices({ activeOnly: true }),
    listArticles({ publishedOnly: true }),
    listTestimonials({ publicOnly: true }),
  ]);

  const featuredServices = services.filter((s) => s.is_featured).slice(0, 4);
  const latestArticles = articles.slice(0, 3);
  const siteUrl = getSiteUrl();

  const whyChoose =
    locale === "en"
      ? [
          { icon: Compass, title: "Rooted in Thai Tradition", description: "Grounded in classical Thai astrology, Horathainu horary methods, and transparent calculation conventions." },
          { icon: Eye, title: "Built for Self-Understanding", description: "Reframes consultation from superstition into clear insight, timing, and thoughtful life planning." },
          { icon: ShieldCheck, title: "PDPA-Aligned Privacy", description: "Confidential birth data is protected with RBAC, audit logs, and self-service export or deletion." },
          { icon: HeartHandshake, title: "Ethical & Compassionate", description: "Free from fear-mongering — honest, constructive guidance that always respects your free will." },
        ]
      : [
          { icon: Compass, title: "มีหลักการตามตำราโหราศาสตร์ไทย", description: "วิเคราะห์อย่างเป็นระบบทั้งศาสตร์ดวงยามโหรทายหนู พื้นดวงลัคนาราศี และดาวจร พร้อมอธิบายเหตุและผลชัดเจน" },
          { icon: Eye, title: "มุ่งเน้นการเข้าใจตนเอง", description: "เปลี่ยนการดูดวงจากการรอคอยโชคชะตา ให้เป็นการมองเห็นจุดแข็ง จังหวะโอกาส และวิธีวางแผนชีวิตอย่างมีสติ" },
          { icon: ShieldCheck, title: "คุ้มครองข้อมูลตามแนวทาง PDPA", description: "ข้อมูลวันเวลาเกิดถูกควบคุมสิทธิ์ด้วย RBAC บันทึก Audit Log และสามารถดาวน์โหลดหรือขอลบได้ทุกเมื่อ" },
          { icon: HeartHandshake, title: "สื่อสารอย่างสุภาพและมีจริยธรรม", description: "ไม่ใช้ถ้อยคำข่มขู่หรือสร้างความหวาดกลัว ให้มุมมองที่ตรงไปตรงมาและเคารพการตัดสินใจของคุณ" },
        ];

  const localizedFaqs = content.faqs.map((f) => ({
    id: f.id,
    question: locale === "en" && f.question_en ? f.question_en : f.question,
    answer: locale === "en" && f.answer_en ? f.answer_en : f.answer,
  }));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    name: `${BRAND.nameEn} (${BRAND.nameTh})`,
    url: `${siteUrl}/${locale}`,
    image: `${siteUrl}/images/hero/celestial-sphere.jpg`,
    inLanguage: locale,
  };

  return (
    <PublicShell locale={locale}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <HeroSection
        locale={locale}
        taglineEn={content.hero_tagline_en}
        headline={locale === "en" && content.hero_headline_en ? content.hero_headline_en : content.hero_tagline_th}
        subtitle={locale === "en" && content.hero_subtitle_en ? content.hero_subtitle_en : content.hero_subtitle}
      />

      {/* Brand Intro (Warm Ivory) */}
      <section className="relative overflow-hidden bg-ivory py-24 text-ink sm:py-32">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <FadeUp className="lg:col-span-6">
            <p lang="en" className="font-display-serif text-sm font-semibold tracking-[0.24em] text-antique-gold-dark uppercase">
              {dict.home.introEyebrow}
            </p>
            <h2 className="mt-3 text-3xl font-semibold leading-tight text-ink sm:text-4xl">
              {locale === "en" && content.brand_intro_title_en ? content.brand_intro_title_en : content.brand_intro_title}
            </h2>
            <p className="mt-6 text-base leading-relaxed text-ink-muted sm:text-lg">
              {locale === "en" && content.brand_intro_body_en ? content.brand_intro_body_en : content.brand_intro_body}
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <Link href={localePath(locale, "/services")} className="group rounded-xl border border-antique-gold/30 bg-ivory-soft/70 p-4 transition-all hover:border-antique-gold hover:bg-white/80">
                <p className="text-sm font-semibold text-ink">{dict.home.introCard1Title}</p>
                <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-antique-gold-dark">
                  {dict.home.introCard1Link}
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </p>
              </Link>
              <Link href={localePath(locale, "/astrology")} className="group rounded-xl border border-antique-gold/30 bg-ivory-soft/70 p-4 transition-all hover:border-antique-gold hover:bg-white/80">
                <p className="text-sm font-semibold text-ink">{dict.home.introCard2Title}</p>
                <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-antique-gold-dark">
                  {dict.home.introCard2Link}
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </p>
              </Link>
            </div>
            <div className="mt-8">
              <Link href={localePath(locale, "/about")} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-navy px-7 py-3 text-sm font-semibold text-cream hover:bg-deep-blue">
                {dict.home.introMoreBtn}
                <ArrowRight className="h-4 w-4 text-gold" aria-hidden="true" />
              </Link>
            </div>
          </FadeUp>

          <FadeUp delay={0.15} className="lg:col-span-6">
            <div className="relative mx-auto aspect-square max-w-lg">
              <div className="animate-orbit-slow absolute inset-4 rounded-full border border-dashed border-antique-gold/30" aria-hidden="true" />
              <Image
                src="/images/astrology/thai-zodiac-wheel-ivory.jpg"
                alt="Traditional Thai zodiac wheel illustration"
                fill
                sizes="(max-width: 1024px) 90vw, 512px"
                className="rounded-3xl object-contain mix-blend-multiply"
              />
            </div>
          </FadeUp>
        </div>
      </section>

      {/* Philosophy */}
      <section className="relative overflow-hidden bg-deep-blue py-20 sm:py-24">
        <Image src="/images/backgrounds/navy-celestial-texture.jpg" alt="" fill sizes="100vw" className="object-cover opacity-35" />
        <div className="relative z-10 mx-auto max-w-4xl px-4 text-center sm:px-6">
          <FadeUp>
            <p className="font-display-serif text-sm font-medium tracking-[0.28em] text-gold uppercase">
              {dict.home.philosophyEyebrow}
            </p>
            <blockquote className="mt-6 text-xl font-medium leading-relaxed text-cream sm:text-2xl lg:text-3xl">
              {dict.home.philosophyQuote}
            </blockquote>
            <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
              {locale === "en" && content.philosophy_body_en ? content.philosophy_body_en : content.philosophy_body}
            </p>
            <SectionDivider className="mt-10" />
          </FadeUp>
        </div>
      </section>

      {/* Featured Services */}
      <section className="bg-navy py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <FadeUp className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p lang="en" className="font-display-serif text-sm font-medium tracking-[0.24em] text-gold uppercase">
                {dict.home.servicesEyebrow}
              </p>
              <h2 className="mt-2.5 text-3xl font-semibold text-cream sm:text-4xl">{dict.home.servicesTitle}</h2>
              <p className="mt-3 text-sm text-muted sm:text-base">{dict.home.servicesSubtitle}</p>
            </div>
            <Link href={localePath(locale, "/services")} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-gold/35 px-6 py-2.5 text-sm font-medium text-gold hover:bg-gold hover:text-navy">
              {dict.home.servicesAllBtn}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </FadeUp>

          <StaggerGrid className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {featuredServices.map((service) => (
              <StaggerItem key={service.id}>
                <ServiceCard service={service} locale={locale} />
              </StaggerItem>
            ))}
          </StaggerGrid>

          {/* Featured Interactive Horary Trial Spotlight */}
          <FadeUp className="mt-12 overflow-hidden rounded-3xl border border-gold/30 bg-gradient-to-r from-deep-blue via-navy to-deep-blue p-8 sm:p-10">
            <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <p lang="en" className="font-display-serif text-xs font-semibold tracking-[0.24em] text-gold uppercase">
                  Verified 112-Chart System · LIVE & MANUAL
                </p>
                <h3 className="mt-2 text-2xl font-semibold text-cream sm:text-3xl">
                  {locale === "en" ? "Explore the Horathainu Horary Wheel" : "เปิดดูดวงยามโหรทายหนูแบบ LIVE (112 ดวง)"}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {locale === "en"
                    ? "Authoritative 7-weekday × 16-Yam database with exact 06:00:01 Asia/Bangkok day boundary, 12-cell counter-clockwise wheel, and Time/Zodiac/House outer rings."
                    : "ฐานข้อมูลต้นฉบับ 7 วัน × 16 ยาม (112 ดวง) ตามเวลาไทย Asia/Bangkok ขอบเขตวัน 06:00:01 น. พร้อมจักรราศี 12 ช่อง โหมด LIVE/MANUAL และวงนอก 3 โหมด"}
                </p>
              </div>
              <Link
                href={localePath(locale, "/horary")}
                className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-full bg-gold px-7 text-sm font-semibold text-navy shadow-lg shadow-gold/20 hover:bg-gold-light"
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                {locale === "en" ? "Launch Free Trial" : "เริ่มทดลองฟรี"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </FadeUp>
        </div>
      </section>

      {/* Articles Preview (Warm Ivory) */}
      <section className="bg-ivory py-24 text-ink sm:py-32">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <FadeUp className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p lang="en" className="font-display-serif text-sm font-semibold tracking-[0.24em] text-antique-gold-dark uppercase">
                {dict.home.articlesEyebrow}
              </p>
              <h2 className="mt-2.5 text-3xl font-semibold text-ink sm:text-4xl">{dict.home.articlesTitle}</h2>
              <p className="mt-3 text-sm text-ink-muted sm:text-base">{dict.home.articlesSubtitle}</p>
            </div>
            <Link href={localePath(locale, "/articles")} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-navy/30 px-6 py-2.5 text-sm font-medium text-navy hover:bg-navy hover:text-cream">
              {dict.home.articlesAllBtn}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </FadeUp>

          <StaggerGrid className="mt-12 grid gap-8 md:grid-cols-3">
            {latestArticles.map((article) => {
              const t = pickArticleText(article, locale);
              return (
                <StaggerItem key={article.id}>
                  <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-antique-gold/25 bg-white/80 shadow-sm transition-all hover:-translate-y-1 hover:border-antique-gold hover:shadow-xl">
                    <Link href={localePath(locale, `/articles/${article.slug}`)} className="relative aspect-[16/10] w-full overflow-hidden bg-navy">
                      <Image src={article.cover_image_url} alt={t.title} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                    </Link>
                    <div className="flex flex-1 flex-col p-6">
                      <div className="flex items-center gap-2 text-xs text-antique-gold-dark">
                        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{locale === "en" ? article.category?.name_en || "Astrology" : article.category?.name_th || "โหราศาสตร์ไทย"}</span>
                        <span aria-hidden="true">·</span>
                        <span>{article.reading_time_minutes} {dict.home.readMin}</span>
                      </div>
                      <h3 className="mt-3 text-lg font-semibold leading-snug text-ink group-hover:text-antique-gold-dark">
                        <Link href={localePath(locale, `/articles/${article.slug}`)}>{t.title}</Link>
                      </h3>
                      <p className="mt-2.5 flex-1 text-sm leading-relaxed text-ink-muted">{t.excerpt}</p>
                      <div className="mt-5 flex items-center justify-between border-t border-antique-gold/15 pt-4 text-xs text-ink-muted">
                        <span>{article.published_at ? formatLocalizedDate(article.published_at, locale) : ""}</span>
                        <Link href={localePath(locale, `/articles/${article.slug}`)} className="inline-flex items-center gap-1 font-semibold text-navy hover:text-antique-gold-dark">
                          {dict.home.readMore}
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </article>
                </StaggerItem>
              );
            })}
          </StaggerGrid>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="bg-navy py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <FadeUp className="mx-auto max-w-2xl text-center">
            <p lang="en" className="font-display-serif text-sm font-medium tracking-[0.24em] text-gold uppercase">
              {dict.home.whyEyebrow}
            </p>
            <h2 className="mt-2.5 text-3xl font-semibold text-cream sm:text-4xl">{dict.home.whyTitle}</h2>
          </FadeUp>
          <StaggerGrid className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {whyChoose.map((item) => {
              const Icon = item.icon;
              return (
                <StaggerItem key={item.title}>
                  <div className="h-full rounded-2xl border border-gold/15 bg-deep-blue/65 p-7 transition-colors hover:border-gold/40">
                    <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-gold/30 bg-navy text-gold">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="mt-5 text-lg font-semibold text-cream">{item.title}</h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-muted">{item.description}</p>
                  </div>
                </StaggerItem>
              );
            })}
          </StaggerGrid>
        </div>
      </section>

      {/* Testimonials */}
      <section className="border-y border-gold/15 bg-deep-blue py-24 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <FadeUp className="mx-auto max-w-2xl text-center">
            <p lang="en" className="font-display-serif text-sm font-medium tracking-[0.24em] text-gold uppercase">
              {dict.home.testimonialsEyebrow}
            </p>
            <h2 className="mt-2.5 text-3xl font-semibold text-cream sm:text-4xl">{dict.home.testimonialsTitle}</h2>
          </FadeUp>
          {testimonials.length === 0 ? (
            <FadeUp className="mx-auto mt-10 max-w-xl rounded-2xl border border-dashed border-gold/25 bg-navy/55 px-8 py-12 text-center">
              <Sparkles className="mx-auto h-7 w-7 text-gold/70" aria-hidden="true" />
              <p className="mt-4 text-base font-medium text-cream">{dict.home.testimonialsEmptyTitle}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted">{dict.home.testimonialsEmptyBody}</p>
            </FadeUp>
          ) : (
            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {testimonials.slice(0, 6).map((t) => (
                <figure key={t.id} className="flex h-full flex-col rounded-2xl border border-gold/20 bg-navy/70 p-7">
                  {t.rating && (
                    <div className="flex gap-1 text-gold">
                      {Array.from({ length: t.rating }).map((_, i) => (
                        <Star key={i} className="h-4 w-4 fill-gold" aria-hidden="true" />
                      ))}
                    </div>
                  )}
                  <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-cream/90">&ldquo;{t.quote}&rdquo;</blockquote>
                  <figcaption className="mt-6 border-t border-gold/10 pt-4 text-xs">
                    <p className="font-semibold text-cream">{t.client_display_name}</p>
                    {t.service_name && <p className="mt-0.5 text-muted">{t.service_name}</p>}
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-navy py-24 sm:py-32">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <FadeUp className="text-center">
            <p lang="en" className="font-display-serif text-sm font-medium tracking-[0.24em] text-gold uppercase">
              {dict.home.faqEyebrow}
            </p>
            <h2 className="mt-2.5 text-3xl font-semibold text-cream sm:text-4xl">{dict.home.faqTitle}</h2>
          </FadeUp>
          <FadeUp delay={0.1} className="mt-12">
            <FaqAccordion items={localizedFaqs} />
          </FadeUp>
        </div>
      </section>

      {/* CTA */}
      <section className="relative overflow-hidden bg-navy-deep py-24 sm:py-28">
        <Image src="/images/backgrounds/navy-celestial-texture.jpg" alt="" fill sizes="100vw" className="object-cover opacity-50" />
        <div className="relative z-10 mx-auto max-w-3xl px-4 text-center sm:px-6">
          <FadeUp>
            <SectionDivider className="mb-8" />
            <p lang="en" className="font-display-serif text-sm font-medium tracking-[0.28em] text-gold uppercase">
              {dict.home.ctaEyebrow}
            </p>
            <h2 className="mt-3 text-3xl font-semibold text-cream sm:text-4xl lg:text-5xl">{dict.home.ctaTitle}</h2>
            <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-muted sm:text-base">{dict.home.ctaSubtitle}</p>
            <div className="mt-9 flex flex-col justify-center gap-3.5 sm:flex-row">
              <Link href={localePath(locale, "/booking")} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-gold px-8 py-3.5 text-sm font-semibold text-navy hover:bg-gold-light sm:text-base">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                {dict.home.ctaBook}
              </Link>
              <Link href={localePath(locale, "/contact")} className="inline-flex min-h-12 items-center justify-center rounded-full border border-gold/40 px-8 py-3.5 text-sm font-medium text-cream hover:border-gold hover:text-gold sm:text-base">
                {dict.home.ctaContact}
              </Link>
            </div>
          </FadeUp>
        </div>
      </section>
    </PublicShell>
  );
}
