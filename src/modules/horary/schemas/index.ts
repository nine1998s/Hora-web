import { z } from "zod";

export const HORARY_CATEGORIES = [
  { id: "career", th: "การงานและอาชีพ", en: "Career & Work" },
  { id: "love", th: "ความรักและความสัมพันธ์", en: "Love & Relationships" },
  { id: "finance", th: "การเงิน", en: "Finance" },
  { id: "business", th: "ธุรกิจและการเจรจา", en: "Business & Decisions" },
  { id: "education", th: "การศึกษา", en: "Education" },
  { id: "family", th: "ครอบครัว", en: "Family" },
  { id: "other", th: "เรื่องอื่นๆ", en: "Other Matters" },
] as const;

export const horaryRequestSchema = z.object({
  question_text: z
    .string()
    .trim()
    .min(5, "กรุณาระบุคำถามอย่างน้อย 5 ตัวอักษร")
    .max(500, "คำถามต้องไม่เกิน 500 ตัวอักษร"),
  category: z.string().trim().max(60).optional().nullable(),
  locale: z.enum(["th", "en"]).default("th"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "กรุณาระบุวันที่ในรูปแบบ YYYY-MM-DD"),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "กรุณาระบุเวลาในรูปแบบ HH:mm"),
  timezone: z.string().trim().min(2).max(60).default("Asia/Bangkok"),
  location_label: z.string().trim().max(160).optional().nullable(),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  timestamp_source: z
    .enum(["server_capture", "user_confirmed", "user_adjusted"])
    .default("user_confirmed"),
  // Honeypot anti-spam
  website: z.string().max(0).optional().or(z.literal("")),
});

export const horaryFeedbackSchema = z.object({
  calculation_id: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional().nullable(),
});

export const horarySettingsPatchSchema = z.object({
  trial_enabled: z.boolean().optional(),
  guest_trial_enabled: z.boolean().optional(),
  trial_limit_per_user: z.number().int().min(0).max(100).optional(),
  daily_rate_limit: z.number().int().min(1).max(10000).optional(),
  cta_label_th: z.string().trim().min(1).max(120).optional(),
  cta_label_en: z.string().trim().min(1).max(120).optional(),
  cta_href: z.string().trim().min(1).max(200).optional(),
  placeholder_template_th: z.string().trim().max(3000).optional(),
  placeholder_template_en: z.string().trim().max(3000).optional(),
});
