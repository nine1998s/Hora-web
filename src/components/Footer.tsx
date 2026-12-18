import Link from "next/link";
import { BrandMark } from "./BrandMark";
import { BRAND, getIntegrations } from "@/lib/config";
import { getDictionary, localePath, type Locale } from "@/lib/i18n";
import { ArrowUpRight, Compass, Lock } from "lucide-react";

export function Footer({ locale = "th" }: { locale?: Locale }) {
  const integrations = getIntegrations();
  const dict = getDictionary(locale);
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-gold/15 bg-navy-deep text-muted">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Link href={localePath(locale, "/")} className="inline-flex items-center gap-3">
              <BrandMark className="h-10 w-10" />
              <div className="flex flex-col leading-none">
                <span lang="en" className="font-display-serif text-xl font-semibold tracking-[0.2em] text-cream">
                  {BRAND.nameEn}
                </span>
                <span className="mt-1 text-xs font-medium tracking-[0.18em] text-gold">
                  {BRAND.nameTh}
                </span>
              </div>
            </Link>
            <p className="mt-5 max-w-md text-sm leading-relaxed text-muted">{dict.footer.description}</p>
            <p className="mt-4 text-xs text-muted/70">{dict.footer.disclaimer}</p>
          </div>

          <nav aria-label={locale === "en" ? "Footer" : "ลิงก์ส่วนท้าย"} className="lg:col-span-3">
            <h2 className="text-xs font-semibold tracking-[0.2em] text-gold uppercase">
              {dict.footer.menuTitle}
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {[
                ["/", dict.nav.home],
                ["/about", dict.nav.about],
                ["/services", dict.nav.services],
                ["/astrology", dict.nav.astrology],
                ["/articles", dict.nav.articles],
                ["/booking", dict.nav.bookNow],
                ["/account", dict.nav.account],
                ["/contact", dict.nav.contact],
              ].map(([path, label]) => (
                <li key={path}>
                  <Link href={localePath(locale, path)} className="transition-colors hover:text-cream">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="lg:col-span-4">
            <h2 className="text-xs font-semibold tracking-[0.2em] text-gold uppercase">
              {dict.footer.contactTitle}
            </h2>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex items-center justify-between gap-2 border-b border-gold/10 pb-2.5">
                <span className="text-cream/85">LINE Official</span>
                {integrations.line.configured && integrations.line.url ? (
                  <a href={integrations.line.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-gold hover:underline">
                    {integrations.line.id || "LINE"}
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                ) : (
                  <span className="rounded-full border border-gold/20 bg-deep-blue px-2.5 py-0.5 text-xs text-muted">
                    {dict.footer.pendingConnect}
                  </span>
                )}
              </li>
              <li className="flex items-center justify-between gap-2 border-b border-gold/10 pb-2.5">
                <span className="text-cream/85">{locale === "en" ? "Email" : "อีเมล"}</span>
                {integrations.email.configured && integrations.email.value ? (
                  <a href={`mailto:${integrations.email.value}`} className="text-gold hover:underline">
                    {integrations.email.value}
                  </a>
                ) : (
                  <span className="text-xs text-muted/80">{dict.footer.pendingVerify}</span>
                )}
              </li>
              <li className="flex items-center justify-between gap-2 border-b border-gold/10 pb-2.5">
                <span className="text-cream/85">{locale === "en" ? "Social" : "โซเชียลมีเดีย"}</span>
                <div className="flex items-center gap-3">
                  {integrations.social.some((s) => s.configured) ? (
                    integrations.social
                      .filter((s) => s.configured && s.url)
                      .map((s) => (
                        <a key={s.key} href={s.url!} target="_blank" rel="noopener noreferrer" className="text-xs text-gold hover:underline">
                          {s.label}
                        </a>
                      ))
                  ) : (
                    <span className="text-xs text-muted/80">{dict.footer.pendingConnect}</span>
                  )}
                </div>
              </li>
            </ul>
            <div className="mt-5">
              <Link href={localePath(locale, "/contact")} className="inline-flex items-center gap-1.5 text-xs font-medium text-gold hover:text-gold-light">
                {dict.footer.contactFormLink}
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-gold/10 pt-8 text-xs text-muted/75 sm:flex-row">
          <p>© {year} {BRAND.nameEn} ({BRAND.nameTh}). {dict.footer.rights}</p>
          <div className="flex flex-wrap items-center gap-5">
            <Link href={localePath(locale, "/privacy")} className="hover:text-cream">
              {dict.footer.privacy}
            </Link>
            <Link href="/astrologer" className="inline-flex items-center gap-1 hover:text-gold">
              <Compass className="h-3 w-3" aria-hidden="true" />
              {dict.footer.astrologer}
            </Link>
            <Link href="/admin" className="inline-flex items-center gap-1 hover:text-gold">
              <Lock className="h-3 w-3" aria-hidden="true" />
              {dict.footer.admin}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
