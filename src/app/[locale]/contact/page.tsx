import Image from "next/image";
import { ArrowUpRight, Clock, Mail, MessageCircle, Phone } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { ContactForm } from "@/components/ContactForm";
import { getSiteContent } from "@/lib/db";
import { getIntegrations } from "@/lib/config";
import { getDictionary, resolveLocale } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = resolveLocale((await params).locale);
  const dict = getDictionary(locale);
  const content = await getSiteContent();
  const integrations = getIntegrations();

  return (
    <PublicShell locale={locale}>
      <section className="relative overflow-hidden bg-navy pt-32 pb-16 sm:pt-40 sm:pb-20">
        <Image src="/images/backgrounds/navy-celestial-texture.jpg" alt="" fill sizes="100vw" className="object-cover opacity-35" />
        <div className="relative z-10 mx-auto max-w-4xl px-4 text-center sm:px-6">
          <p lang="en" className="font-display-serif text-sm tracking-[0.28em] text-gold uppercase">{dict.contact.pageEyebrow}</p>
          <h1 className="mt-3 text-3xl font-semibold text-cream sm:text-5xl">{dict.contact.pageTitle}</h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-muted sm:text-lg">{dict.contact.pageSubtitle}</p>
        </div>
      </section>

      <section className="bg-navy pb-24 sm:pb-32">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-2xl border border-gold/25 bg-deep-blue p-6 sm:p-7">
              <div className="flex items-center gap-3">
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300">
                  <MessageCircle className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-cream">LINE Official Account</h2>
                  <p className="text-xs text-muted">{locale === "en" ? "Primary messaging channel" : "ช่องทางหลักสำหรับยืนยันคิวและสอบถาม"}</p>
                </div>
              </div>
              {integrations.line.configured && integrations.line.url ? (
                <a href={integrations.line.url} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#06C755] px-6 text-sm font-semibold text-white">
                  {integrations.line.id || "Add LINE"}
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              ) : (
                <p className="mt-4 rounded-xl border border-dashed border-gold/25 bg-navy/60 px-4 py-3 text-xs text-muted">
                  <span className="font-semibold text-gold">{dict.footer.pendingConnect}:</span>{" "}
                  NEXT_PUBLIC_LINE_ID / NEXT_PUBLIC_LINE_OA_URL
                </p>
              )}
            </div>

            <div className="space-y-4 rounded-2xl border border-gold/15 bg-deep-blue/70 p-6 text-sm">
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                <div>
                  <p className="font-medium text-cream">{locale === "en" ? "Email" : "อีเมล"}</p>
                  <p className="text-muted">{integrations.email.value || dict.footer.pendingVerify}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                <div>
                  <p className="font-medium text-cream">{locale === "en" ? "Phone" : "โทรศัพท์"}</p>
                  <p className="text-muted">{integrations.phone.value || dict.footer.pendingVerify}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                <div>
                  <p className="font-medium text-cream">{locale === "en" ? "Hours" : "เวลาทำการ"}</p>
                  <p className="text-muted">{locale === "en" && content.business_hours_en ? content.business_hours_en : content.business_hours}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-gold/20 bg-deep-blue/80 p-6 sm:p-10 lg:col-span-7">
            <h2 className="text-2xl font-semibold text-cream">{dict.contact.formTitle}</h2>
            <p className="mt-1.5 text-sm text-muted">{dict.contact.formSubtitle}</p>
            <div className="mt-7"><ContactForm /></div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
