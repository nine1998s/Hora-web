import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isValidLocale, LOCALES, type Locale } from "@/lib/i18n";
import { BRAND, getSiteUrl } from "@/lib/config";

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const loc: Locale = isValidLocale(locale) ? locale : "th";
  const siteUrl = getSiteUrl();

  return {
    title: {
      default:
        loc === "en"
          ? `${BRAND.nameEn} (${BRAND.nameTh}) — Modern Thai Astrology Studio`
          : `${BRAND.nameEn} (${BRAND.nameTh}) — สตูดิโอโหราศาสตร์ไทยร่วมสมัย`,
      template: `%s | ${BRAND.nameEn}`,
    },
    alternates: {
      canonical: `${siteUrl}/${loc}`,
      languages: {
        th: `${siteUrl}/th`,
        en: `${siteUrl}/en`,
      },
    },
    openGraph: {
      locale: loc === "en" ? "en_US" : "th_TH",
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  return <>{children}</>;
}
