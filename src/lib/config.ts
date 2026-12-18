import type { Article, BookingStatus, Locale, Service } from "@/types";
import { isLivePaymentConfigured } from "./integrations/payment";
import { isLiveEmailConfigured } from "./integrations/notifications";

export const BRAND = {
  nameEn: "ARMKANGHORA",
  nameTh: "โหรทายหนู",
  fullTitle: "ARMKANGHORA | โหรทายหนู",
  timezone: "Asia/Bangkok",
  referenceUrl: "https://armkanghora.my.canva.site/armkanghora-horathainu-v2-3",
} as const;

export function getSiteUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "http://localhost:3000";
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

export function getIntegrations() {
  const lineId = process.env.NEXT_PUBLIC_LINE_ID?.trim() || "";
  const lineOaUrl = process.env.NEXT_PUBLIC_LINE_OA_URL?.trim() || "";
  const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || "";
  const contactPhone = process.env.NEXT_PUBLIC_CONTACT_PHONE?.trim() || "";
  const facebookUrl = process.env.NEXT_PUBLIC_FACEBOOK_URL?.trim() || "";
  const instagramUrl = process.env.NEXT_PUBLIC_INSTAGRAM_URL?.trim() || "";
  const tiktokUrl = process.env.NEXT_PUBLIC_TIKTOK_URL?.trim() || "";

  return {
    line: { configured: Boolean(lineId || lineOaUrl), id: lineId || null, url: lineOaUrl || null },
    email: { configured: Boolean(contactEmail), value: contactEmail || null, liveSender: isLiveEmailConfigured() },
    phone: { configured: Boolean(contactPhone), value: contactPhone || null },
    social: [
      { key: "facebook", label: "Facebook", url: facebookUrl || null, configured: Boolean(facebookUrl) },
      { key: "instagram", label: "Instagram", url: instagramUrl || null, configured: Boolean(instagramUrl) },
      { key: "tiktok", label: "TikTok", url: tiktokUrl || null, configured: Boolean(tiktokUrl) },
    ],
    supabaseConfigured: isSupabaseConfigured(),
    paymentLive: isLivePaymentConfigured(),
  };
}

export const SERVICE_CATEGORY_LABELS: Record<string, { th: string; en: string }> = {
  all: { th: "ทั้งหมด", en: "All" },
  horary: { th: "ดวงยามโหรทายหนู", en: "Horathainu Horary" },
  natal: { th: "พื้นดวงและลัคนา", en: "Natal Chart" },
  forecast: { th: "ดวงจรรายปี", en: "Annual Forecast" },
  auspicious: { th: "ฤกษ์ยามมงคล", en: "Auspicious Timing" },
  other: { th: "อื่นๆ", en: "Other" },
};

export function getCategoryLabel(category: string, locale: Locale = "th"): string {
  return SERVICE_CATEGORY_LABELS[category]?.[locale] || category;
}

export const BOOKING_STATUS_LABELS: Record<
  BookingStatus,
  { th: string; en: string; tone: string }
> = {
  pending: { th: "รอการยืนยัน", en: "Pending", tone: "bg-amber-500/15 text-amber-300 border-amber-400/30" },
  awaiting_payment: { th: "รอชำระเงิน", en: "Awaiting Payment", tone: "bg-orange-500/15 text-orange-300 border-orange-400/30" },
  confirmed: { th: "ยืนยันแล้ว", en: "Confirmed", tone: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30" },
  assigned: { th: "มอบหมายแล้ว", en: "Assigned", tone: "bg-indigo-500/15 text-indigo-300 border-indigo-400/30" },
  in_progress: { th: "กำลังดำเนินการ", en: "In Progress", tone: "bg-cyan-500/15 text-cyan-300 border-cyan-400/30" },
  completed: { th: "เสร็จสิ้น", en: "Completed", tone: "bg-sky-500/15 text-sky-300 border-sky-400/30" },
  cancelled: { th: "ยกเลิก", en: "Cancelled", tone: "bg-rose-500/15 text-rose-300 border-rose-400/30" },
  refunded: { th: "คืนเงินแล้ว", en: "Refunded", tone: "bg-slate-500/15 text-slate-300 border-slate-400/30" },
};

export const ALL_BOOKING_STATUSES: BookingStatus[] = [
  "pending",
  "awaiting_payment",
  "confirmed",
  "assigned",
  "in_progress",
  "completed",
  "cancelled",
  "refunded",
];

export const THAI_DAYS = [
  "อาทิตย์",
  "จันทร์",
  "อังคาร",
  "พุธ",
  "พฤหัสบดี",
  "ศุกร์",
  "เสาร์",
] as const;

export function formatPrice(
  priceThb: number | null,
  priceNote?: string | null,
  locale: Locale = "th"
): string {
  if (priceThb === null || priceThb === undefined) {
    if (locale === "en") return priceNote && !/[\u0E00-\u0E7F]/.test(priceNote) ? priceNote : "Pending rate confirmation";
    return priceNote || "รอการยืนยันอัตราค่าบริการ";
  }
  return `฿${new Intl.NumberFormat(locale === "en" ? "en-US" : "th-TH").format(priceThb)}`;
}

export function formatLocalizedDate(isoDate: string, locale: Locale = "th"): string {
  if (!isoDate) return "-";
  const date = new Date(isoDate.includes("T") ? isoDate : `${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat(locale === "en" ? "en-US" : "th-TH", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
}

export function formatThaiDate(isoDate: string): string {
  return formatLocalizedDate(isoDate, "th");
}

export function pickServiceText(service: Service, locale: Locale) {
  return {
    name: locale === "en" ? service.name_en : service.name_th,
    secondaryName: locale === "en" ? service.name_th : service.name_en,
    shortDescription:
      locale === "en" && service.short_description_en
        ? service.short_description_en
        : service.short_description,
    description:
      locale === "en" && service.description_en ? service.description_en : service.description,
    highlights:
      locale === "en" && service.highlights_en?.length
        ? service.highlights_en
        : service.highlights,
    priceNote:
      locale === "en" ? service.price_note_en || "Pending rate confirmation" : service.price_note,
  };
}

export function pickArticleText(article: Article, locale: Locale) {
  return {
    title: locale === "en" && article.title_en ? article.title_en : article.title,
    excerpt: locale === "en" && article.excerpt_en ? article.excerpt_en : article.excerpt,
    content: locale === "en" && article.content_en ? article.content_en : article.content,
    isFallbackToThai: locale === "en" && !article.content_en,
  };
}
