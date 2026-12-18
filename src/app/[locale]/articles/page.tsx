import Image from "next/image";
import { PublicShell } from "@/components/PublicShell";
import { KnowledgeExplorer } from "@/components/KnowledgeExplorer";
import { listArticles, listCategories } from "@/lib/db";
import { GLOSSARY_TERMS } from "@/lib/seed-data";
import { getDictionary, resolveLocale } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function ArticlesPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = resolveLocale((await params).locale);
  const dict = getDictionary(locale);
  const [articles, categories] = await Promise.all([
    listArticles({ publishedOnly: true }),
    listCategories(),
  ]);

  return (
    <PublicShell locale={locale}>
      <section className="relative overflow-hidden bg-navy pt-32 pb-16 sm:pt-40 sm:pb-20">
        <Image src="/images/backgrounds/navy-celestial-texture.jpg" alt="" fill sizes="100vw" className="object-cover opacity-35" />
        <div className="relative z-10 mx-auto max-w-4xl px-4 text-center sm:px-6">
          <p lang="en" className="font-display-serif text-sm tracking-[0.28em] text-gold uppercase">{dict.articles.pageEyebrow}</p>
          <h1 className="mt-3 text-3xl font-semibold text-cream sm:text-5xl">{dict.articles.pageTitle}</h1>
          <p className="mx-auto mt-5 max-w-2xl text-base text-muted sm:text-lg">{dict.articles.pageSubtitle}</p>
        </div>
      </section>
      <section className="bg-ivory py-16 text-ink sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <KnowledgeExplorer articles={articles} categories={categories} glossary={GLOSSARY_TERMS} locale={locale} />
        </div>
      </section>
    </PublicShell>
  );
}
