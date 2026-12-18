import type { AstrologyCalculationRecord } from "@/lib/astrology/types";

export type Locale = "th" | "en";
export type RoleName = "super_admin" | "admin" | "editor" | "astrologer" | "customer";
export type ServiceCategory = "natal" | "horary" | "forecast" | "auspicious" | "other";

export type BookingStatus =
  | "pending"
  | "awaiting_payment"
  | "confirmed"
  | "assigned"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "refunded";

export const ACTIVE_BOOKING_STATUSES: BookingStatus[] = [
  "pending",
  "awaiting_payment",
  "confirmed",
  "assigned",
  "in_progress",
];

export type PreferredContact = "line" | "email" | "phone";
export type ContactMessageStatus = "unread" | "read" | "replied" | "archived";
export type PaymentStatus = "pending" | "requires_action" | "paid" | "failed" | "cancelled" | "refunded";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  roles: RoleName[];
  provider: "supabase" | "local" | "env_admin";
}

export interface UserAccount {
  id: string;
  email: string;
  password_hash: string;
  full_name: string;
  phone: string | null;
  line_id: string | null;
  preferred_locale: Locale;
  roles: RoleName[];
  is_active: boolean;
  deletion_requested_at: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AstrologerProfile {
  id: string;
  user_id: string;
  display_name_th: string;
  display_name_en: string;
  bio_th: string | null;
  bio_en: string | null;
  specialties: string[];
  is_accepting_bookings: boolean;
  created_at: string;
}

export interface Service {
  id: string;
  slug: string;
  name_th: string;
  name_en: string;
  category: ServiceCategory;
  short_description: string;
  short_description_en?: string;
  description: string;
  description_en?: string;
  highlights: string[];
  highlights_en?: string[];
  duration_minutes: number | null;
  price_thb: number | null;
  price_note: string;
  price_note_en?: string;
  requires_birthplace: boolean;
  requires_birth_time: boolean;
  image_url: string;
  is_featured: boolean;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface AvailabilityRule {
  id: string;
  day_of_week: number | null;
  specific_date: string | null;
  start_time: string;
  end_time: string;
  slot_interval_minutes: number;
  is_available: boolean;
  note: string | null;
  created_at: string;
}

export interface CustomerProfile {
  id: string;
  user_id?: string | null;
  full_name: string;
  email: string;
  phone: string | null;
  line_id: string | null;
  birth_date: string | null;
  birth_time: string | null;
  birth_time_unknown: boolean;
  birthplace: string | null;
  preferred_contact: PreferredContact;
  consent_accepted_at: string;
  deletion_requested_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Booking {
  id: string;
  reference_code: string;
  customer_id: string;
  user_id?: string | null;
  service_id: string;
  astrologer_id?: string | null;
  locale?: Locale;
  appointment_at?: string; // ISO timestamptz
  appointment_date: string; // YYYY-MM-DD (Asia/Bangkok)
  appointment_time: string; // HH:mm
  duration_minutes?: number;
  timezone?: string;
  status: BookingStatus;
  quoted_price_thb?: number | null;
  birth_date: string;
  birth_time: string | null;
  birth_time_unknown: boolean;
  birthplace: string | null;
  consultation_topic: string | null;
  customer_notes: string | null;
  admin_notes: string | null;
  reschedule_count?: number;
  created_at: string;
  updated_at: string;
}

export interface BookingStatusHistory {
  id: string;
  booking_id: string;
  from_status: BookingStatus | null;
  to_status: BookingStatus;
  changed_by: string | null;
  note: string | null;
  created_at: string;
}

export interface BookingWithDetails extends Booking {
  customer?: CustomerProfile;
  service?: Service;
  astrologer?: AstrologerProfile | null;
  history?: BookingStatusHistory[];
  payment?: PaymentRecord | null;
  report?: ConsultationReport | null;
}

export interface PaymentRecord {
  id: string;
  booking_id: string;
  provider: string;
  provider_mode: "sandbox" | "live";
  provider_checkout_id: string;
  amount_thb: number;
  currency: string;
  status: PaymentStatus;
  checkout_url: string;
  paid_at: string | null;
  refunded_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ConsultationRecord {
  id: string;
  booking_id: string;
  astrologer_id: string | null;
  private_notes: string;
  started_at: string | null;
  completed_at: string | null;
  updated_at: string;
}

export interface StoredCalculation extends AstrologyCalculationRecord {
  booking_id: string;
  created_by: string | null;
}

export interface ConsultationReport {
  id: string;
  booking_id: string;
  customer_id: string;
  astrologer_id: string | null;
  title: string;
  summary: string;
  interpretation: string;
  recommendations: string | null;
  status: "draft" | "published";
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  slug: string;
  name_th: string;
  name_en: string;
  description: string | null;
  sort_order: number;
  created_at: string;
}

export interface Article {
  id: string;
  slug: string;
  category_id: string | null;
  title: string;
  title_en?: string;
  excerpt: string;
  excerpt_en?: string;
  content: string;
  content_en?: string;
  cover_image_url: string;
  reading_time_minutes: number;
  author_name: string;
  is_published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ArticleWithCategory extends Article {
  category?: Category | null;
}

export interface Testimonial {
  id: string;
  client_display_name: string;
  service_name: string | null;
  quote: string;
  rating: number | null;
  is_verified: boolean;
  is_published: boolean;
  recorded_at: string | null;
  created_at: string;
}

export interface ContactMessage {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  status: ContactMessageStatus;
  created_at: string;
}

export interface NotificationRecord {
  id: string;
  recipient_user_id: string | null;
  recipient_address: string;
  channel: "email" | "line" | "in_app";
  template_key: string;
  locale: Locale;
  subject: string;
  body: string;
  mode: "mock" | "live";
  status: "queued" | "sent" | "failed" | "mock_logged";
  provider_message_id: string | null;
  created_at: string;
}

export interface ConsentRecord {
  id: string;
  user_id: string | null;
  customer_id: string | null;
  purpose: string;
  policy_version: string;
  granted: boolean;
  ip_address: string | null;
  created_at: string;
}

export interface AuditLog {
  id: string;
  actor_user_id: string | null;
  actor_email: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface FaqItem {
  id: string;
  question: string;
  question_en?: string;
  answer: string;
  answer_en?: string;
}

export interface SiteContent {
  hero_tagline_th: string;
  hero_tagline_en: string;
  hero_headline_en?: string;
  hero_subtitle: string;
  hero_subtitle_en?: string;
  brand_intro_title: string;
  brand_intro_title_en?: string;
  brand_intro_body: string;
  brand_intro_body_en?: string;
  philosophy_body: string;
  philosophy_body_en?: string;
  astrologer_name: string;
  astrologer_title: string;
  astrologer_title_en?: string;
  astrologer_bio: string;
  astrologer_bio_en?: string;
  astrologer_credentials_note: string;
  astrologer_credentials_note_en?: string;
  business_hours: string;
  business_hours_en?: string;
  business_note: string;
  business_note_en?: string;
  faqs: FaqItem[];
}

export interface GlossaryTerm {
  id: string;
  term_th: string;
  term_en: string;
  short_meaning: string;
  short_meaning_en?: string;
  category: string;
  category_en?: string;
}

export interface TimeSlot {
  time: string;
  available: boolean;
}
