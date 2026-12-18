import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen, Clock } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { getArticleBySlug, listArticles } from "@/lib/db";
import { BRAND, formatLocalizedDate, getSiteUrl, pickArticleText } from "@/lib/config";
import { getDictionary, localePath, resolveLocale } from "@/lib/i18n";

export const dynamic = "force-dynamic";

function renderInlineBold(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={i} className="font-semibold text-ink">{part.slice(2, -2)}</strong>
    ) : (
      part
    )
  );
}

export default async function ArticleDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: raw, slug } = await params;
  const locale = resolveLocale(raw);
  const dict = getDictionary(locale);
  const article = await getArticleBySlug(slug);
  if (!article) notFound();

  const t = pickArticleText(article, locale);
  const related = (await listArticles({ publishedOnly: true })).filter((a) => a.id !== article.id).slice(0, 2);
  const siteUrl = getSiteUrl();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: t.title,
    description: t.excerpt,
    image: `${siteUrl}${article.cover_image_url}`,
    author: { "@type": "Organization", name: article.author_name || BRAND.nameEn },
    inLanguage: locale,
  };

  const blocks = t.content.split(/\n\n+/).filter(Boolean);

  return (
    <PublicShell locale={locale}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <article className="bg-ivory pt-28 pb-24 text-ink sm:pt-36">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <Link href={localePath(locale, "/articles")} className="inline-flex items-center gap-1.5 text-sm font-medium text-antique-gold-dark hover:text-navy">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {dict.articles.backToAll}
          </Link>

          <div className="mt-6 flex flex-wrap items-center gap-3 text-xs text-antique-gold-dark">
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 font-medium shadow-xs">
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              {locale === "en" ? article.category?.name_en || "Astrology" : article.category?.name_th || "โหราศาสตร์ไทย"}
            </span>
            <span className="inline-flex items-center gap-1 text-ink-muted">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {article.reading_time_minutes} {dict.home.readMin}
            </span>
            {article.published_at && (
              <span className="text-ink-muted">{formatLocalizedDate(article.published_at, locale)}</span>
            )}
          </div>

          <h1 className="mt-4 text-3xl font-semibold leading-tight text-ink sm:text-4xl">{t.title}</h1>
          <p className="mt-4 text-base leading-relaxed text-ink-muted sm:text-lg">{t.excerpt}</p>
          <p className="mt-3 text-xs text-ink-muted">{dict.articles.by} {article.author_name}</p>

          <div className="relative mt-8 aspect-[16/9] w-full overflow-hidden rounded-2xl border border-antique-gold/25 bg-navy shadow-lg">
            <Image src={article.cover_image_url} alt={t.title} fill priority sizes="(max-width: 768px) 100vw, 768px" className="object-cover" />
          </div>

          <div className="mt-10 space-y-6 text-base leading-relaxed text-ink-muted sm:text-[17px] sm:leading-[1.85]">
            {blocks.map((block, idx) => {
              const trimmed = block.trim();
              if (trimmed.startsWith("## ")) {
                return <h2 key={idx} className="pt-4 text-2xl font-semibold text-ink">{trimmed.slice(3)}</h2>;
              }
              return <p key={idx}>{renderInlineBold(trimmed)}</p>;
            })}
          </div>

          <div className="mt-14 rounded-2xl bg-navy p-8 text-center text-cream">
            <h2 className="text-2xl font-semibold">{dict.home.ctaTitle}</h2>
            <Link href={localePath(locale, "/booking")} className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-gold px-7 text-sm font-semibold text-navy hover:bg-gold-light">
              {dict.nav.bookNow}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {related.length > 0 && (
          <div className="mx-auto mt-16 max-w-5xl border-t border-antique-gold/25 px-4 pt-12 sm:px-6">
            <h2 className="text-2xl font-semibold text-ink">{dict.articles.relatedTitle}</h2>
            <div className="mt-6 grid gap-6 md:grid-cols-2">
              {related.map((item) => {
                const rt = pickArticleText(item, locale);
                return (
                  <Link key={item.id} href={localePath(locale, `/articles/${item.slug}`)} className="rounded-2xl border border-antique-gold/25 bg-white/80 p-6 hover:border-antique-gold">
                    <h3 className="text-lg font-semibold text-ink">{rt.title}</h3>
                    <p className="mt-2 text-sm text-ink-muted line-clamp-2">{rt.excerpt}</p>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </article>
    </PublicShell>
  );
}
