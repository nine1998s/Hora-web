import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import type { Locale, Service } from "@/types";
import { formatPrice, getCategoryLabel, pickServiceText } from "@/lib/config";
import { getDictionary, localePath } from "@/lib/i18n";

export function ServiceCard({
  service,
  locale = "th",
}: {
  service: Service;
  locale?: Locale;
}) {
  const dict = getDictionary(locale);
  const text = pickServiceText(service, locale);

  return (
    <article className="card-luxury group flex h-full flex-col overflow-hidden rounded-2xl">
      <Link
        href={localePath(locale, `/services/${service.slug}`)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-navy-deep"
      >
        <Image
          src={service.image_url || "/images/services/natal-chart.jpg"}
          alt={text.name}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/20 to-transparent" aria-hidden="true" />
        <span className="absolute top-3.5 left-3.5 rounded-full border border-gold/30 bg-navy/80 px-3 py-1 text-xs font-medium text-gold backdrop-blur-sm">
          {getCategoryLabel(service.category, locale)}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-6">
        <p className="font-display-serif text-xs font-medium tracking-[0.18em] text-gold/85 uppercase">
          {text.secondaryName}
        </p>
        <h3 className="mt-1.5 text-xl font-semibold text-cream transition-colors group-hover:text-gold-light">
          <Link href={localePath(locale, `/services/${service.slug}`)}>{text.name}</Link>
        </h3>
        <p className="mt-3 flex-1 text-sm leading-relaxed text-muted">{text.shortDescription}</p>

        <div className="mt-6 border-t border-gold/15 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
              {service.duration_minutes
                ? `${dict.services.durationPrefix} ${service.duration_minutes} ${dict.services.durationUnit}`
                : dict.services.durationFlexible}
            </span>
            <span className="font-medium text-gold">
              {formatPrice(service.price_thb, text.priceNote, locale)}
            </span>
          </div>

          <div className="mt-4 flex items-center gap-2.5">
            <Link
              href={localePath(locale, `/services/${service.slug}`)}
              className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full border border-gold/30 px-4 py-2 text-xs font-medium text-cream transition-colors hover:border-gold hover:text-gold"
            >
              {dict.services.details}
            </Link>
            <Link
              href={localePath(locale, `/booking?service=${encodeURIComponent(service.slug)}`)}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-gold px-4 py-2 text-xs font-semibold text-navy transition-colors hover:bg-gold-light"
            >
              {dict.services.bookThis}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
