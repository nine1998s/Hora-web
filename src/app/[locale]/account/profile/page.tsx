import { redirect } from "next/navigation";
import { PublicShell } from "@/components/PublicShell";
import { CustomerPortalNav } from "@/components/CustomerPortalNav";
import { CustomerProfileForm } from "@/components/CustomerProfileForm";
import { getSession } from "@/lib/auth";
import { getCustomerForUser } from "@/lib/db";
import { getDictionary, localePath, resolveLocale } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function AccountProfilePage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = resolveLocale((await params).locale);
  const session = await getSession();
  if (!session) redirect(localePath(locale, "/account/login"));
  const profile = await getCustomerForUser(session);
  const dict = getDictionary(locale);

  return (
    <PublicShell locale={locale}>
      <section className="bg-navy pt-28 pb-24">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h1 className="text-2xl font-semibold text-cream sm:text-3xl">{dict.portal.profile}</h1>
          <div className="mt-6"><CustomerPortalNav locale={locale} /></div>
          <div className="mt-8">
            <CustomerProfileForm locale={locale} initialProfile={profile} userEmail={session.email} />
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
