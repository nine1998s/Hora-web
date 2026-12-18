import { redirect } from "next/navigation";
import { PublicShell } from "@/components/PublicShell";
import { CustomerAuthForm } from "@/components/CustomerAuthForm";
import { getSession } from "@/lib/auth";
import { getDictionary, localePath, resolveLocale } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function AccountLoginPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = resolveLocale((await params).locale);
  const session = await getSession();
  if (session) redirect(localePath(locale, "/account"));
  const dict = getDictionary(locale);

  return (
    <PublicShell locale={locale}>
      <section className="flex min-h-[80dvh] flex-col items-center justify-center bg-navy px-4 pt-32 pb-24">
        <p lang="en" className="font-display-serif text-sm tracking-[0.24em] text-gold uppercase">
          {dict.portal.eyebrow}
        </p>
        <h1 className="mt-2 mb-8 text-center text-3xl font-semibold text-cream">{dict.portal.title}</h1>
        <CustomerAuthForm locale={locale} />
      </section>
    </PublicShell>
  );
}
