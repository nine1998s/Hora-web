import Image from "next/image";
import { PublicShell } from "@/components/PublicShell";
import { BookingWizard } from "@/components/BookingWizard";
import { listAvailabilityRules, listServices } from "@/lib/db";
import { getDictionary, resolveLocale } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function BookingPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ service?: string }>;
}) {
  const locale = resolveLocale((await params).locale);
  const { service } = await searchParams;
  const dict = getDictionary(locale);
  const [services, availabilityRules] = await Promise.all([
    listServices({ activeOnly: true }),
    listAvailabilityRules(),
  ]);

  return (
    <PublicShell locale={locale}>
      <section className="relative overflow-hidden bg-navy pt-32 pb-14 sm:pt-40 sm:pb-16">
        <Image src="/images/backgrounds/navy-celestial-texture.jpg" alt="" fill sizes="100vw" className="object-cover opacity-35" />
        <div className="relative z-10 mx-auto max-w-4xl px-4 text-center sm:px-6">
          <p lang="en" className="font-display-serif text-sm tracking-[0.28em] text-gold uppercase">{dict.booking.pageEyebrow}</p>
          <h1 className="mt-3 text-3xl font-semibold text-cream sm:text-5xl">{dict.booking.pageTitle}</h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-muted sm:text-lg">{dict.booking.pageSubtitle}</p>
        </div>
      </section>
      <section className="bg-navy pb-24 sm:pb-32">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <BookingWizard services={services} availabilityRules={availabilityRules} initialServiceSlug={service} />
        </div>
      </section>
    </PublicShell>
  );
}
