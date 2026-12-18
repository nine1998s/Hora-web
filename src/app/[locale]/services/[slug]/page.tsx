import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, MapPin } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { getServiceBySlug } from "@/lib/db";
import { formatPrice, getCategoryLabel, pickServiceText } from "@/lib/config";
import { getDictionary, localePath, resolveLocale } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: rawLocale, slug } = await params;
  const locale = resolveLocale(rawLocale);
  const dict = getDictionary(locale);
  const service = await getServiceBySlug(slug);
  if (!service) notFound();

  const text = pickServiceText(service, locale);

  return (
    <PublicShell locale={locale}>
      <section className="bg-navy pt-28 pb-24 sm:pt-36">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <Link href={localePath(locale, "/services")} className="inline-flex items-center gap-1.5 text-sm text-gold hover:underline">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {dict.services.backToAll}
          </Link>

          <div className="mt-8 grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-gold/25 bg-navy-deep shadow-2xl">
                <Image src={service.image_url} alt={text.name} fill priority sizes="(max-width: 1024px) 100vw, 40vw" className="object-cover" />
              </div>
            </div>

            <div className="lg:col-span-7">
              <p className="text-xs font-medium tracking-[0.2em] text-gold uppercase">
                {getCategoryLabel(service.category, locale)} · {text.secondaryName}
              </p>
              <h1 className="mt-2 text-3xl font-semibold text-cream sm:text-4xl">{text.name}</h1>

              <div className="mt-5 flex flex-wrap gap-3 text-xs text-muted">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/20 bg-deep-blue px-3.5 py-1.5">
                  <Clock className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                  {service.duration_minutes
                    ? `${dict.services.durationPrefix} ${service.duration_minutes} ${dict.services.durationUnit}`
                    : dict.services.durationFlexible}
                </span>
                <span className="inline-flex items-center rounded-full border border-gold/30 bg-deep-blue px-3.5 py-1.5 font-semibold text-gold">
                  {formatPrice(service.price_thb, text.priceNote, locale)}
                </span>
                {service.requires_birthplace && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/20 bg-deep-blue px-3.5 py-1.5">
                    <MapPin className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                    {dict.services.requiresBirthplace}
                  </span>
                )}
              </div>

              <p className="mt-6 text-base leading-relaxed text-cream/90">{text.description}</p>

              <div className="mt-7 rounded-2xl border border-gold/15 bg-deep-blue/80 p-6">
                <h2 className="text-sm font-semibold text-gold">{dict.services.highlightsTitle}</h2>
                <ul className="mt-3 space-y-2.5 text-sm text-cream/90">
                  {text.highlights.map((h, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8">
                <Link
                  href={localePath(locale, `/booking?service=${encodeURIComponent(service.slug)}`)}
                  className="inline-flex min-h-12 items-center gap-2 rounded-full bg-gold px-8 text-sm font-semibold text-navy hover:bg-gold-light sm:text-base"
                >
                  {dict.services.bookThis}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
