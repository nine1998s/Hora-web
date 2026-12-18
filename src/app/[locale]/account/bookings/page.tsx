import Link from "next/link";
import { redirect } from "next/navigation";
import { PublicShell } from "@/components/PublicShell";
import { CustomerPortalNav } from "@/components/CustomerPortalNav";
import { getSession } from "@/lib/auth";
import { listBookingsForUser } from "@/lib/db";
import { BOOKING_STATUS_LABELS, formatLocalizedDate, formatPrice } from "@/lib/config";
import { getDictionary, localePath, resolveLocale } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function AccountBookingsPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = resolveLocale((await params).locale);
  const session = await getSession();
  if (!session) redirect(localePath(locale, "/account/login"));
  const bookings = await listBookingsForUser(session);
  const dict = getDictionary(locale);

  return (
    <PublicShell locale={locale}>
      <section className="bg-navy pt-28 pb-24">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h1 className="text-2xl font-semibold text-cream sm:text-3xl">{dict.portal.bookings}</h1>
          <div className="mt-6"><CustomerPortalNav locale={locale} /></div>

          {bookings.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-gold/15 bg-deep-blue p-12 text-center">
              <p className="text-sm text-muted">{dict.portal.noBookings}</p>
              <Link href={localePath(locale, "/booking")} className="mt-5 inline-flex min-h-11 items-center rounded-full bg-gold px-6 text-sm font-semibold text-navy">
                {dict.nav.bookNow}
              </Link>
            </div>
          ) : (
            <div className="mt-8 space-y-4">
              {bookings.map((b) => {
                const st = BOOKING_STATUS_LABELS[b.status];
                return (
                  <div key={b.id} className="rounded-2xl border border-gold/20 bg-deep-blue p-6">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="font-mono text-xs text-gold">{b.reference_code}</p>
                        <h2 className="mt-1 text-lg font-semibold text-cream">
                          {locale === "en" ? b.service?.name_en : b.service?.name_th}
                        </h2>
                        <p className="mt-1 text-xs text-muted">
                          {formatLocalizedDate(b.appointment_date, locale)} · {b.appointment_time.slice(0, 5)} ({b.timezone || "Asia/Bangkok"})
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          {locale === "en" ? "Rate" : "อัตราค่าบริการ"}:{" "}
                          {formatPrice(b.quoted_price_thb ?? b.service?.price_thb ?? null, null, locale)}
                        </p>
                        {b.astrologer && (
                          <p className="mt-1 text-xs text-gold/90">
                            {locale === "en" ? "Astrologer" : "นักพยากรณ์"}:{" "}
                            {locale === "en" ? b.astrologer.display_name_en : b.astrologer.display_name_th}
                          </p>
                        )}
                      </div>
                      <span className={`rounded-full border px-3 py-1 text-xs font-medium ${st.tone}`}>
                        {st[locale]}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </PublicShell>
  );
}
