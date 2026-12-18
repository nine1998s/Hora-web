import { z } from "zod";

export const bookingStatusEnum = z.enum([
  "pending",
  "awaiting_payment",
  "confirmed",
  "assigned",
  "in_progress",
  "completed",
  "cancelled",
  "refunded",
]);

export const bookingCreateSchema = z
  .object({
    service_id: z.string().min(1, "กรุณาเลือกบริการ"),
    locale: z.enum(["th", "en"]).default("th"),
    full_name: z.string().trim().min(2, "กรุณาระบุชื่อ-นามสกุล หรือชื่อเรียก").max(120),
    email: z.string().trim().email("กรุณาระบุอีเมลให้ถูกต้อง").max(160),
    phone: z.string().trim().max(30).optional().or(z.literal("")),
    line_id: z.string().trim().max(80).optional().or(z.literal("")),
    preferred_contact: z.enum(["line", "email", "phone"]).default("line"),
    birth_date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "กรุณาระบุวันเดือนปีเกิดให้ถูกต้อง (YYYY-MM-DD)"),
    birth_time: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "กรุณาระบุเวลาเกิดในรูปแบบ HH:mm")
      .optional()
      .or(z.literal("")),
    birth_time_unknown: z.boolean().default(false),
    birthplace: z.string().trim().max(160).optional().or(z.literal("")),
    appointment_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "กรุณาเลือกวันที่นัดหมาย"),
    appointment_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "กรุณาเลือกเวลานัดหมาย"),
    consultation_topic: z.string().trim().max(240).optional().or(z.literal("")),
    customer_notes: z.string().trim().max(1500).optional().or(z.literal("")),
    consent: z.literal(true, {
      error: "กรุณายืนยันความยินยอมในการใช้ข้อมูลวันเวลาเกิดเพื่อการพยากรณ์",
    }),
    website: z.string().max(0).optional().or(z.literal("")),
  })
  .refine(
    (data) => data.birth_time_unknown || Boolean(data.birth_time && data.birth_time.length === 5),
    {
      message: "กรุณาระบุเวลาเกิด หรือเลือก 'ไม่ทราบเวลาเกิด'",
      path: ["birth_time"],
    }
  );

export const contactCreateSchema = z.object({
  full_name: z.string().trim().min(2, "กรุณาระบุชื่อของคุณ").max(120),
  email: z.string().trim().email("กรุณาระบุอีเมลให้ถูกต้อง").max(160),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  subject: z.string().trim().min(2, "กรุณาระบุหัวข้อที่ต้องการติดต่อ").max(200),
  message: z.string().trim().min(10, "กรุณาระบุรายละเอียดอย่างน้อย 10 ตัวอักษร").max(3000),
  website: z.string().max(0).optional().or(z.literal("")),
});

export const loginSchema = z.object({
  email: z.string().trim().email("กรุณาระบุอีเมลให้ถูกต้อง"),
  password: z.string().min(1, "กรุณาระบุรหัสผ่าน"),
});

export const registerSchema = z.object({
  full_name: z.string().trim().min(2, "กรุณาระบุชื่อของคุณ").max(120),
  email: z.string().trim().email("กรุณาระบุอีเมลให้ถูกต้อง").max(160),
  password: z.string().min(8, "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร").max(128),
  preferred_locale: z.enum(["th", "en"]).default("th"),
  consent: z.literal(true, { error: "กรุณายอมรับนโยบายความเป็นส่วนตัว (PDPA)" }),
});

export const profileUpdateSchema = z.object({
  full_name: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(30).optional().nullable(),
  line_id: z.string().trim().max(80).optional().nullable(),
  preferred_contact: z.enum(["line", "email", "phone"]).default("line"),
  birth_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .nullable()
    .or(z.literal("")),
  birth_time: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
    .optional()
    .nullable()
    .or(z.literal("")),
  birth_time_unknown: z.boolean().default(false),
  birthplace: z.string().trim().max(160).optional().nullable(),
});

export const bookingUpdateSchema = z.object({
  status: bookingStatusEnum.optional(),
  astrologer_id: z.string().nullable().optional(),
  admin_notes: z.string().max(2000).optional().nullable(),
  appointment_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  appointment_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
  note: z.string().max(400).optional(),
});

export const rescheduleSchema = z.object({
  appointment_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  appointment_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  reason: z.string().trim().max(300).optional(),
});

export const reportUpsertSchema = z.object({
  booking_id: z.string().min(1),
  title: z.string().trim().min(2).max(200),
  summary: z.string().trim().min(5).max(1500),
  interpretation: z.string().trim().min(10).max(15000),
  recommendations: z.string().trim().max(4000).optional().nullable(),
  private_notes: z.string().trim().max(5000).optional().nullable(),
  publish: z.boolean().default(false),
});

export const serviceUpsertSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/),
  name_th: z.string().trim().min(2).max(180),
  name_en: z.string().trim().min(2).max(180),
  category: z.enum(["natal", "horary", "forecast", "auspicious", "other"]),
  short_description: z.string().trim().min(10).max(400),
  short_description_en: z.string().trim().max(400).optional(),
  description: z.string().trim().min(10).max(4000),
  description_en: z.string().trim().max(4000).optional(),
  highlights: z.array(z.string().trim().min(1)).default([]),
  duration_minutes: z.number().int().positive().nullable().optional(),
  price_thb: z.number().nonnegative().nullable().optional(),
  price_note: z.string().trim().max(160).optional().default("รอการยืนยันอัตราค่าบริการ"),
  requires_birthplace: z.boolean().default(false),
  requires_birth_time: z.boolean().default(true),
  image_url: z.string().trim().max(300).optional().default("/images/services/natal-chart.jpg"),
  is_featured: z.boolean().default(false),
  is_active: z.boolean().default(true),
  sort_order: z.number().int().default(0),
});

export const articleUpsertSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(160)
    .regex(/^[a-z0-9-]+$/),
  category_id: z.string().nullable().optional(),
  title: z.string().trim().min(4).max(220),
  title_en: z.string().trim().max(220).optional(),
  excerpt: z.string().trim().min(10).max(500),
  excerpt_en: z.string().trim().max(500).optional(),
  content: z.string().trim().min(20),
  content_en: z.string().trim().optional(),
  cover_image_url: z
    .string()
    .trim()
    .max(300)
    .optional()
    .default("/images/articles/thai-astrology-foundations.jpg"),
  reading_time_minutes: z.number().int().positive().max(120).default(5),
  author_name: z.string().trim().max(120).default("ARMKANGHORA (โหรทายหนู)"),
  is_published: z.boolean().default(false),
});

export const availabilityUpsertSchema = z.object({
  day_of_week: z.number().int().min(0).max(6).nullable().optional(),
  specific_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  start_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  end_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  slot_interval_minutes: z.number().int().min(15).max(240).default(60),
  is_available: z.boolean().default(true),
  note: z.string().max(200).nullable().optional(),
});

export const testimonialCreateSchema = z.object({
  client_display_name: z.string().trim().min(1).max(120),
  service_name: z.string().trim().max(160).nullable().optional(),
  quote: z.string().trim().min(10).max(1500),
  rating: z.number().int().min(1).max(5).nullable().optional(),
  is_verified: z.boolean().default(true),
  is_published: z.boolean().default(false),
  recorded_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
});

export const roleUpdateSchema = z.object({
  user_id: z.string().min(1),
  roles: z.array(z.enum(["super_admin", "admin", "editor", "astrologer", "customer"])).min(1),
});

export function extractFirstZodError(issues: z.core.$ZodIssue[]): {
  message: string;
  fieldErrors: Record<string, string>;
} {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path.join(".") || "form";
    if (!fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return {
    message: issues[0]?.message || "ข้อมูลไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง",
    fieldErrors,
  };
}
