import { redirect } from "next/navigation";
import { FileText } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { CustomerPortalNav } from "@/components/CustomerPortalNav";
import { getSession } from "@/lib/auth";
import { listPublishedReportsForUser } from "@/lib/db";
import { formatLocalizedDate } from "@/lib/config";
import { getDictionary, localePath, resolveLocale } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function AccountHistoryPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = resolveLocale((await params).locale);
  const session = await getSession();
  if (!session) redirect(localePath(locale, "/account/login"));
  const reports = await listPublishedReportsForUser(session);
  const dict = getDictionary(locale);

  return (
    <PublicShell locale={locale}>
      <section className="bg-navy pt-28 pb-24">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h1 className="text-2xl font-semibold text-cream sm:text-3xl">{dict.portal.history}</h1>
          <div className="mt-6"><CustomerPortalNav locale={locale} /></div>

          {reports.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-gold/15 bg-deep-blue p-12 text-center">
              <FileText className="mx-auto h-8 w-8 text-gold/60" aria-hidden="true" />
              <p className="mt-3 text-sm text-muted">{dict.portal.noReports}</p>
            </div>
          ) : (
            <div className="mt-8 space-y-6">
              {reports.map((r) => (
                <article key={r.id} className="rounded-2xl border border-gold/25 bg-deep-blue p-6 sm:p-8">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gold">
                    <span>{r.reference_code} · {locale === "en" ? r.service_name_en : r.service_name_th}</span>
                    {r.published_at && <span className="text-muted">{formatLocalizedDate(r.published_at, locale)}</span>}
                  </div>
                  <h2 className="mt-2 text-xl font-semibold text-cream">{r.title}</h2>
                  <p className="mt-3 rounded-xl bg-navy/60 p-4 text-sm leading-relaxed text-cream/90">{r.summary}</p>
                  <div className="mt-4 whitespace-pre-line text-sm leading-relaxed text-muted">{r.interpretation}</div>
                  {r.recommendations && (
                    <div className="mt-5 border-t border-gold/15 pt-4 text-sm text-gold-light">
                      <p className="font-semibold">{locale === "en" ? "Recommendations" : "ข้อแนะนำเพิ่มเติม"}</p>
                      <p className="mt-1 whitespace-pre-line text-cream/90">{r.recommendations}</p>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </PublicShell>
  );
}
