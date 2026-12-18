import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Calendar, FileText, Sparkles } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { CustomerPortalNav } from "@/components/CustomerPortalNav";
import { getSession } from "@/lib/auth";
import { getCustomerForUser, listBookingsForUser, listPublishedReportsForUser } from "@/lib/db";
import { BOOKING_STATUS_LABELS, formatLocalizedDate } from "@/lib/config";
import { getDictionary, localePath, resolveLocale } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function AccountOverviewPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = resolveLocale((await params).locale);
  const session = await getSession();
  if (!session) redirect(localePath(locale, "/account/login"));
  const dict = getDictionary(locale);

  const [profile, bookings, reports] = await Promise.all([
    getCustomerForUser(session),
    listBookingsForUser(session),
    listPublishedReportsForUser(session),
  ]);

  return (
    <PublicShell locale={locale}>
      <section className="bg-navy pt-24 pb-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          {/* Generated Portal Sanctuary Banner */}
          <div className="relative overflow-hidden rounded-3xl border border-gold/25 bg-deep-blue p-8 sm:p-12">
            <Image src="/images/portal/sanctuary-banner.jpg" alt="" fill sizes="100vw" className="object-cover opacity-55" />
            <div className="absolute inset-0 bg-gradient-to-r from-navy/95 via-navy/75 to-transparent" />
            <div className="relative z-10">
              <p lang="en" className="font-display-serif text-xs tracking-[0.24em] text-gold uppercase">
                {dict.portal.eyebrow}
              </p>
              <h1 className="mt-2 text-2xl font-semibold text-cream sm:text-3xl">
                {locale === "en" ? `Welcome, ${profile?.full_name || session.name}` : `สวัสดีคุณ ${profile?.full_name || session.name}`}
              </h1>
              <p className="mt-1 text-xs text-muted">{session.email}</p>
            </div>
          </div>

          <div className="mt-8">
            <CustomerPortalNav locale={locale} />
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-gold/15 bg-deep-blue p-6">
              <Calendar className="h-5 w-5 text-gold" aria-hidden="true" />
              <p className="mt-3 text-xs text-muted">{dict.portal.bookings}</p>
              <p className="mt-1 text-3xl font-semibold text-cream">{bookings.length}</p>
            </div>
            <div className="rounded-2xl border border-gold/15 bg-deep-blue p-6">
              <FileText className="h-5 w-5 text-gold" aria-hidden="true" />
              <p className="mt-3 text-xs text-muted">{dict.portal.history}</p>
              <p className="mt-1 text-3xl font-semibold text-gold">{reports.length}</p>
            </div>
            <div className="flex flex-col justify-between rounded-2xl border border-gold/25 bg-deep-blue p-6">
              <p className="text-sm font-medium text-cream">
                {locale === "en" ? "Ready for your next reading?" : "ต้องการนัดหมายรอบใหม่?"}
              </p>
              <Link href={localePath(locale, "/booking")} className="mt-4 inline-flex min-h-10 w-fit items-center gap-1.5 rounded-full bg-gold px-5 text-xs font-semibold text-navy hover:bg-gold-light">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {dict.nav.bookNow}
              </Link>
            </div>
          </div>

          {bookings.length > 0 && (
            <div className="mt-8 rounded-2xl border border-gold/15 bg-deep-blue p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-cream">{dict.portal.bookings}</h2>
                <Link href={localePath(locale, "/account/bookings")} className="inline-flex items-center gap-1 text-xs text-gold hover:underline">
                  {locale === "en" ? "View all" : "ดูทั้งหมด"}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
              <ul className="mt-4 divide-y divide-gold/10">
                {bookings.slice(0, 3).map((b) => {
                  const st = BOOKING_STATUS_LABELS[b.status];
                  return (
                    <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-sm">
                      <div>
                        <p className="font-mono text-xs text-gold">{b.reference_code}</p>
                        <p className="font-medium text-cream">
                          {locale === "en" ? b.service?.name_en : b.service?.name_th}
                        </p>
                        <p className="text-xs text-muted">
                          {formatLocalizedDate(b.appointment_date, locale)} · {b.appointment_time.slice(0, 5)} (Asia/Bangkok)
                        </p>
                      </div>
                      <span className={`rounded-full border px-3 py-1 text-xs ${st.tone}`}>
                        {st[locale]}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </section>
    </PublicShell>
  );
}
