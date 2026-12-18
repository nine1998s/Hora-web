"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, Search, Sparkles } from "lucide-react";
import type { ArticleWithCategory, Category, GlossaryTerm, Locale } from "@/types";
import { formatLocalizedDate, pickArticleText } from "@/lib/config";
import { getDictionary, localePath } from "@/lib/i18n";

export function KnowledgeExplorer({
  articles,
  categories,
  glossary,
  locale = "th",
}: {
  articles: ArticleWithCategory[];
  categories: Category[];
  glossary: GlossaryTerm[];
  locale?: Locale;
}) {
  const dict = getDictionary(locale);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [query, setQuery] = useState("");

  const filteredArticles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((a) => {
      const matchCat = selectedCategory === "all" || a.category_id === selectedCategory;
      const t = pickArticleText(a, locale);
      const matchQ =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.excerpt.toLowerCase().includes(q) ||
        a.title.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [articles, selectedCategory, query, locale]);

  const filteredGlossary = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return glossary;
    return glossary.filter(
      (g) =>
        g.term_th.toLowerCase().includes(q) ||
        g.term_en.toLowerCase().includes(q) ||
        g.short_meaning.toLowerCase().includes(q) ||
        (g.short_meaning_en || "").toLowerCase().includes(q)
    );
  }, [glossary, query]);

  return (
    <>
      <search className="mb-10 flex flex-col gap-4 rounded-2xl border border-antique-gold/25 bg-white/80 p-4 shadow-sm sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter articles">
          <button
            type="button"
            aria-pressed={selectedCategory === "all"}
            onClick={() => setSelectedCategory("all")}
            className={`min-h-10 rounded-full px-4 py-2 text-xs font-medium transition-colors sm:text-sm ${
              selectedCategory === "all"
                ? "bg-navy text-cream"
                : "border border-antique-gold/30 bg-ivory text-ink-muted hover:border-navy hover:text-ink"
            }`}
          >
            {dict.articles.allCategories}
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              aria-pressed={selectedCategory === cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`min-h-10 rounded-full px-4 py-2 text-xs font-medium transition-colors sm:text-sm ${
                selectedCategory === cat.id
                  ? "bg-navy text-cream"
                  : "border border-antique-gold/30 bg-ivory text-ink-muted hover:border-navy hover:text-ink"
              }`}
            >
              {locale === "en" ? cat.name_en : cat.name_th}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:max-w-xs">
          <label htmlFor="knowledge-search" className="visually-hidden">
            {dict.articles.searchPlaceholder}
          </label>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
          <input
            id="knowledge-search"
            name="q"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={dict.articles.searchPlaceholder}
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            className="min-h-11 w-full rounded-full border border-antique-gold/35 bg-ivory py-2.5 pr-4 pl-10 text-sm text-ink placeholder:text-ink-muted/70 focus:border-navy"
          />
        </div>
      </search>

      <h2 className="text-2xl font-semibold text-ink">{dict.articles.sectionTitle}</h2>
      {filteredArticles.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-antique-gold/25 bg-white/70 px-6 py-14 text-center">
          <Sparkles className="mx-auto h-7 w-7 text-antique-gold" aria-hidden="true" />
          <p className="mt-3 text-base font-medium text-ink">{dict.articles.empty}</p>
        </div>
      ) : (
        <div className="mt-6 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {filteredArticles.map((article) => {
            const t = pickArticleText(article, locale);
            return (
              <article
                key={article.id}
                className="group flex h-full flex-col overflow-hidden rounded-2xl border border-antique-gold/25 bg-white/85 shadow-sm transition-all hover:-translate-y-1 hover:border-antique-gold hover:shadow-xl"
              >
                <Link
                  href={localePath(locale, `/articles/${article.slug}`)}
                  className="relative aspect-[16/10] w-full overflow-hidden bg-navy"
                >
                  <Image
                    src={article.cover_image_url}
                    alt={t.title}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                </Link>
                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-center gap-2 text-xs text-antique-gold-dark">
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {locale === "en"
                        ? article.category?.name_en || "Thai Astrology"
                        : article.category?.name_th || "โหราศาสตร์ไทย"}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {article.reading_time_minutes} {dict.home.readMin}
                    </span>
                  </div>
                  <h3 className="mt-3 text-lg font-semibold leading-snug text-ink group-hover:text-antique-gold-dark">
                    <Link href={localePath(locale, `/articles/${article.slug}`)}>{t.title}</Link>
                  </h3>
                  <p className="mt-2.5 flex-1 text-sm leading-relaxed text-ink-muted">{t.excerpt}</p>
                  <div className="mt-5 flex items-center justify-between border-t border-antique-gold/15 pt-4 text-xs text-ink-muted">
                    <span>
                      {article.published_at ? formatLocalizedDate(article.published_at, locale) : ""}
                    </span>
                    <Link
                      href={localePath(locale, `/articles/${article.slug}`)}
                      className="inline-flex items-center gap-1 font-semibold text-navy hover:text-antique-gold-dark"
                    >
                      {dict.home.readMore}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="mt-20 border-t border-antique-gold/25 pt-16">
        <p lang="en" className="font-display-serif text-sm font-semibold tracking-[0.22em] text-antique-gold-dark uppercase">
          {dict.articles.glossaryEyebrow}
        </p>
        <h2 className="mt-1.5 text-2xl font-semibold text-ink sm:text-3xl">
          {dict.articles.glossaryTitle}
        </h2>
        <dl className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredGlossary.map((term) => (
            <div key={term.id} className="rounded-xl border border-antique-gold/25 bg-white/80 p-5">
              <span className="inline-block rounded-full bg-ivory px-2.5 py-0.5 text-[11px] font-medium text-antique-gold-dark">
                {locale === "en" ? term.category_en || term.category : term.category}
              </span>
              <dt className="mt-3 text-base font-semibold text-ink">
                {locale === "en" ? term.term_en : term.term_th}
                <span className="ml-2 text-xs font-normal text-ink-muted">
                  {locale === "en" ? term.term_th : term.term_en}
                </span>
              </dt>
              <dd className="mt-2 text-xs leading-relaxed text-ink-muted sm:text-sm">
                {locale === "en" ? term.short_meaning_en || term.short_meaning : term.short_meaning}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </>
  );
}
