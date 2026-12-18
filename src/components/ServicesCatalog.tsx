"use client";

import { useMemo, useState } from "react";
import { Search, Sparkles } from "lucide-react";
import type { Locale, Service } from "@/types";
import { getCategoryLabel } from "@/lib/config";
import { getDictionary } from "@/lib/i18n";
import { ServiceCard } from "./ServiceCard";

const CATEGORIES = ["all", "horary", "natal", "forecast", "auspicious"] as const;

export function ServicesCatalog({
  services,
  locale = "th",
}: {
  services: Service[];
  locale?: Locale;
}) {
  const dict = getDictionary(locale);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return services.filter((s) => {
      const matchCat = selectedCategory === "all" || s.category === selectedCategory;
      const matchQuery =
        !q ||
        s.name_th.toLowerCase().includes(q) ||
        s.name_en.toLowerCase().includes(q) ||
        s.short_description.toLowerCase().includes(q) ||
        (s.short_description_en || "").toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [services, selectedCategory, query]);

  return (
    <>
      <search className="mb-10 flex flex-col gap-4 rounded-2xl border border-gold/15 bg-deep-blue/70 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-10 rounded-full px-4 py-2 text-xs font-medium transition-colors sm:text-sm ${
                  active
                    ? "bg-gold text-navy"
                    : "border border-gold/20 bg-navy/60 text-muted hover:border-gold/50 hover:text-cream"
                }`}
              >
                {getCategoryLabel(cat, locale)}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:max-w-xs">
          <label htmlFor="service-search" className="visually-hidden">
            {dict.services.searchPlaceholder}
          </label>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            id="service-search"
            name="q"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={dict.services.searchPlaceholder}
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            className="min-h-11 w-full rounded-full border border-gold/25 bg-navy py-2.5 pr-4 pl-10 text-sm text-cream placeholder:text-muted/65 focus:border-gold"
          />
        </div>
      </search>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-gold/15 bg-deep-blue/50 px-6 py-16 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-gold/60" aria-hidden="true" />
          <h2 className="mt-4 text-lg font-medium text-cream">{dict.services.emptyTitle}</h2>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("all");
              setQuery("");
            }}
            className="mt-6 inline-flex min-h-11 items-center rounded-full border border-gold/40 px-5 py-2 text-sm text-gold transition-colors hover:bg-gold hover:text-navy"
          >
            {dict.services.emptyReset}
          </button>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {filtered.map((service) => (
            <ServiceCard key={service.id} service={service} locale={locale} />
          ))}
        </div>
      )}
    </>
  );
}
