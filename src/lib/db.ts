import fs from "fs/promises";
import os from "os";
import path from "path";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import {
  ACTIVE_BOOKING_STATUSES,
  type Article,
  type ArticleWithCategory,
  type AstrologerProfile,
  type AuditLog,
  type AvailabilityRule,
  type Booking,
  type BookingStatus,
  type BookingStatusHistory,
  type BookingWithDetails,
  type Category,
  type ConsentRecord,
  type ConsultationRecord,
  type ConsultationReport,
  type ContactMessage,
  type CustomerProfile,
  type Locale,
  type NotificationRecord,
  type PaymentRecord,
  type RoleName,
  type Service,
  type SessionUser,
  type SiteContent,
  type StoredCalculation,
  type Testimonial,
  type TimeSlot,
  type UserAccount,
} from "@/types";
import { getSupabaseAdmin, readPrivateState, writePrivateState } from "./supabase";
import {
  INITIAL_ARTICLES,
  INITIAL_ASTROLOGERS,
  INITIAL_AVAILABILITY,
  INITIAL_CATEGORIES,
  INITIAL_SERVICES,
  INITIAL_SITE_CONTENT,
} from "./seed-data";
import { BRAND } from "./config";

interface LocalDatabase {
  users: UserAccount[];
  astrologers: AstrologerProfile[];
  services: Service[];
  availability: AvailabilityRule[];
  customers: CustomerProfile[];
  bookings: Booking[];
  booking_status_history: BookingStatusHistory[];
  payments: PaymentRecord[];
  consultations: ConsultationRecord[];
  astrology_calculations: StoredCalculation[];
  consultation_reports: ConsultationReport[];
  categories: Category[];
  articles: Article[];
  testimonials: Testimonial[];
  contact_messages: ContactMessage[];
  notifications: NotificationRecord[];
  consent_records: ConsentRecord[];
  audit_logs: AuditLog[];
  site_content: SiteContent;
}

const SUPABASE_PLATFORM_KEY = "private:platform_db";
const LOCAL_DB_PATH = process.env.VERCEL
  ? path.join(os.tmpdir(), "armkanghora", "local-db.json")
  : path.join(process.cwd(), "data", "local-db.json");

function createInitialDb(): LocalDatabase {
  return {
    users: [],
    astrologers: structuredClone(INITIAL_ASTROLOGERS),
    services: structuredClone(INITIAL_SERVICES),
    availability: structuredClone(INITIAL_AVAILABILITY),
    customers: [],
    bookings: [],
    booking_status_history: [],
    payments: [],
    consultations: [],
    astrology_calculations: [],
    consultation_reports: [],
    categories: structuredClone(INITIAL_CATEGORIES),
    articles: structuredClone(INITIAL_ARTICLES),
    testimonials: [],
    contact_messages: [],
    notifications: [],
    consent_records: [],
    audit_logs: [],
    site_content: structuredClone(INITIAL_SITE_CONTENT),
  };
}

function mergeLocalDb(parsed: Partial<LocalDatabase> | null | undefined): LocalDatabase {
  const d = createInitialDb();
  if (!parsed) return d;
  return {
    users: parsed.users ?? [],
    astrologers: parsed.astrologers?.length ? parsed.astrologers : d.astrologers,
    services: parsed.services ?? d.services,
    availability: parsed.availability ?? d.availability,
    customers: parsed.customers ?? [],
    bookings: parsed.bookings ?? [],
    booking_status_history: parsed.booking_status_history ?? [],
    payments: parsed.payments ?? [],
    consultations: parsed.consultations ?? [],
    astrology_calculations: parsed.astrology_calculations ?? [],
    consultation_reports: parsed.consultation_reports ?? [],
    categories: parsed.categories ?? d.categories,
    articles: parsed.articles ?? d.articles,
    testimonials: parsed.testimonials ?? [],
    contact_messages: parsed.contact_messages ?? [],
    notifications: parsed.notifications ?? [],
    consent_records: parsed.consent_records ?? [],
    audit_logs: parsed.audit_logs ?? [],
    site_content: { ...d.site_content, ...(parsed.site_content ?? {}) },
  };
}

async function readLocalDb(): Promise<LocalDatabase> {
  if (getSupabaseAdmin()) {
    const remote = await readPrivateState<Partial<LocalDatabase>>(SUPABASE_PLATFORM_KEY);
    if (remote) return mergeLocalDb(remote);
    const initial = createInitialDb();
    await writePrivateState(SUPABASE_PLATFORM_KEY, initial);
    return initial;
  }
  try {
    const raw = await fs.readFile(LOCAL_DB_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<LocalDatabase>;
    return mergeLocalDb(parsed);
  } catch {
    const initial = createInitialDb();
    await writeLocalDb(initial);
    return initial;
  }
}

async function writeLocalDb(db: LocalDatabase): Promise<void> {
  if (getSupabaseAdmin()) {
    await writePrivateState(SUPABASE_PLATFORM_KEY, db);
    return;
  }
  await fs.mkdir(path.dirname(LOCAL_DB_PATH), { recursive: true });
  await fs.writeFile(LOCAL_DB_PATH, JSON.stringify(db, null, 2), "utf8");
}

function generateReferenceCode(): string {
  const now = new Date();
  const y = String(now.getFullYear()).slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `AKH-${y}${m}${d}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
}

function toBangkokIso(dateStr: string, timeStr: string): string {
  return `${dateStr}T${timeStr.slice(0, 5)}:00+07:00`;
}

function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.slice(0, 5).split(":").map(Number);
  return h * 60 + m;
}

function minutesToTime(total: number): string {
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function isActiveBooking(status: BookingStatus): boolean {
  return ACTIVE_BOOKING_STATUSES.includes(status);
}

// ============================================================================
// AUDIT LOGS, CONSENTS & NOTIFICATIONS
// ============================================================================
export async function recordAuditLog(entry: {
  actor?: SessionUser | null;
  action: string;
  entity_type: string;
  entity_id?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  const db = await readLocalDb();
  db.audit_logs.unshift({
    id: `aud-${crypto.randomUUID().slice(0, 8)}`,
    actor_user_id: entry.actor?.id ?? null,
    actor_email: entry.actor?.email ?? null,
    action: entry.action,
    entity_type: entry.entity_type,
    entity_id: entry.entity_id ?? null,
    metadata: entry.metadata ?? {},
    created_at: new Date().toISOString(),
  });
  db.audit_logs = db.audit_logs.slice(0, 500);
  await writeLocalDb(db);
}

export async function recordConsent(entry: {
  user_id?: string | null;
  customer_id?: string | null;
  purpose: string;
  ip_address?: string | null;
}): Promise<void> {
  const db = await readLocalDb();
  db.consent_records.unshift({
    id: `cns-${crypto.randomUUID().slice(0, 8)}`,
    user_id: entry.user_id ?? null,
    customer_id: entry.customer_id ?? null,
    purpose: entry.purpose,
    policy_version: "1.0",
    granted: true,
    ip_address: entry.ip_address ?? null,
    created_at: new Date().toISOString(),
  });
  await writeLocalDb(db);
}

export async function saveNotification(rec: Omit<NotificationRecord, "id" | "created_at">): Promise<void> {
  const db = await readLocalDb();
  db.notifications.unshift({
    ...rec,
    id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
    created_at: new Date().toISOString(),
  });
  db.notifications = db.notifications.slice(0, 500);
  await writeLocalDb(db);
}

// ============================================================================
// USERS, ROLES & CUSTOMER AUTH
// ============================================================================
export async function registerCustomerAccount(input: {
  full_name: string;
  email: string;
  password: string;
  preferred_locale: Locale;
  ip_address?: string | null;
}): Promise<SessionUser> {
  const email = input.email.trim().toLowerCase();
  const db = await readLocalDb();
  if (db.users.some((u) => u.email.toLowerCase() === email && !u.deleted_at)) {
    throw new Error("อีเมลนี้มีบัญชีอยู่ในระบบแล้ว");
  }
  const now = new Date().toISOString();
  const password_hash = await bcrypt.hash(input.password, 10);
  const user: UserAccount = {
    id: `usr-${crypto.randomUUID().slice(0, 8)}`,
    email,
    password_hash,
    full_name: input.full_name.trim(),
    phone: null,
    line_id: null,
    preferred_locale: input.preferred_locale,
    roles: ["customer"],
    is_active: true,
    deletion_requested_at: null,
    deleted_at: null,
    created_at: now,
    updated_at: now,
  };
  db.users.unshift(user);

  // Link or create customer profile
  const existingCustomer = db.customers.find((c) => c.email.toLowerCase() === email);
  let customerId: string;
  if (existingCustomer) {
    existingCustomer.user_id = user.id;
    existingCustomer.updated_at = now;
    customerId = existingCustomer.id;
  } else {
    customerId = `cus-${crypto.randomUUID().slice(0, 8)}`;
    db.customers.unshift({
      id: customerId,
      user_id: user.id,
      full_name: user.full_name,
      email,
      phone: null,
      line_id: null,
      birth_date: null,
      birth_time: null,
      birth_time_unknown: false,
      birthplace: null,
      preferred_contact: "line",
      consent_accepted_at: now,
      created_at: now,
      updated_at: now,
    });
  }

  db.consent_records.unshift({
    id: `cns-${crypto.randomUUID().slice(0, 8)}`,
    user_id: user.id,
    customer_id: customerId,
    purpose: "account_privacy_policy",
    policy_version: "1.0",
    granted: true,
    ip_address: input.ip_address ?? null,
    created_at: now,
  });

  await writeLocalDb(db);
  return { id: user.id, email: user.email, name: user.full_name, roles: user.roles, provider: "local" };
}

export async function verifyUserCredentials(email: string, password: string): Promise<SessionUser | null> {
  const normalized = email.trim().toLowerCase();
  const db = await readLocalDb();
  const user = db.users.find((u) => u.email.toLowerCase() === normalized && u.is_active && !u.deleted_at);
  if (!user) return null;
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) return null;
  return { id: user.id, email: user.email, name: user.full_name, roles: user.roles, provider: "local" };
}

export async function listUsersAdmin(): Promise<Array<Omit<UserAccount, "password_hash">>> {
  const db = await readLocalDb();
  return db.users.map(({ password_hash: _ph, ...safe }) => {
    void _ph;
    return safe;
  });
}

export async function updateUserRoles(userId: string, roles: RoleName[], actor: SessionUser): Promise<void> {
  const db = await readLocalDb();
  const user = db.users.find((u) => u.id === userId);
  if (!user) throw new Error("ไม่พบบัญชีผู้ใช้");
  user.roles = roles;
  user.updated_at = new Date().toISOString();

  // Ensure astrologer profile exists when granted astrologer role
  if (roles.includes("astrologer") && !db.astrologers.some((a) => a.user_id === user.id)) {
    db.astrologers.push({
      id: `ast-${crypto.randomUUID().slice(0, 8)}`,
      user_id: user.id,
      display_name_th: user.full_name,
      display_name_en: user.full_name,
      bio_th: null,
      bio_en: null,
      specialties: [],
      is_accepting_bookings: true,
      created_at: new Date().toISOString(),
    });
  }
  await writeLocalDb(db);
  await recordAuditLog({ actor, action: "user.roles_updated", entity_type: "user", entity_id: userId, metadata: { roles } });
}

export async function listAstrologers(): Promise<AstrologerProfile[]> {
  const db = await readLocalDb();
  return db.astrologers;
}

// ============================================================================
// CUSTOMER PORTAL (Strictly scoped to session.id / email)
// ============================================================================
export async function getCustomerForUser(user: SessionUser): Promise<CustomerProfile | null> {
  const db = await readLocalDb();
  return (
    db.customers.find((c) => c.user_id === user.id) ??
    db.customers.find((c) => c.email.toLowerCase() === user.email.toLowerCase()) ??
    null
  );
}

export async function updateCustomerProfileForUser(
  user: SessionUser,
  patch: Partial<
    Pick<
      CustomerProfile,
      "full_name" | "phone" | "line_id" | "preferred_contact" | "birth_date" | "birth_time" | "birth_time_unknown" | "birthplace"
    >
  >
): Promise<CustomerProfile> {
  const db = await readLocalDb();
  const now = new Date().toISOString();
  let customer = db.customers.find((c) => c.user_id === user.id || c.email.toLowerCase() === user.email.toLowerCase());
  if (!customer) {
    customer = {
      id: `cus-${crypto.randomUUID().slice(0, 8)}`,
      user_id: user.id,
      full_name: patch.full_name || user.name,
      email: user.email,
      phone: null,
      line_id: null,
      birth_date: null,
      birth_time: null,
      birth_time_unknown: false,
      birthplace: null,
      preferred_contact: "line",
      consent_accepted_at: now,
      created_at: now,
      updated_at: now,
    };
    db.customers.unshift(customer);
  }
  customer.user_id = user.id;
  Object.assign(customer, {
    ...patch,
    birth_time: patch.birth_time_unknown ? null : patch.birth_time || null,
    updated_at: now,
  });

  const acc = db.users.find((u) => u.id === user.id);
  if (acc && patch.full_name) {
    acc.full_name = patch.full_name;
    acc.updated_at = now;
  }
  await writeLocalDb(db);
  return customer;
}

export async function requestAccountDeletion(user: SessionUser): Promise<string> {
  const db = await readLocalDb();
  const now = new Date().toISOString();
  const acc = db.users.find((u) => u.id === user.id);
  if (acc) acc.deletion_requested_at = now;
  const cust = db.customers.find((c) => c.user_id === user.id || c.email.toLowerCase() === user.email.toLowerCase());
  if (cust) cust.deletion_requested_at = now;
  await writeLocalDb(db);
  await recordAuditLog({ actor: user, action: "pdpa.deletion_requested", entity_type: "user", entity_id: user.id });
  return now;
}

export async function listBookingsForUser(user: SessionUser): Promise<BookingWithDetails[]> {
  const db = await readLocalDb();
  const customer = db.customers.find((c) => c.user_id === user.id || c.email.toLowerCase() === user.email.toLowerCase());
  if (!customer) return [];
  return db.bookings
    .filter((b) => b.customer_id === customer.id)
    .map((b) => ({
      ...b,
      service: db.services.find((s) => s.id === b.service_id),
      astrologer: db.astrologers.find((a) => a.id === b.astrologer_id) ?? null,
      history: db.booking_status_history.filter((h) => h.booking_id === b.id),
      payment: db.payments.find((p) => p.booking_id === b.id) ?? null,
      report:
        db.consultation_reports.find(
          (r) => r.booking_id === b.id && r.customer_id === customer.id && r.status === "published"
        ) ?? null,
    }));
}

export async function listPublishedReportsForUser(user: SessionUser): Promise<
  Array<ConsultationReport & { service_name_th?: string; service_name_en?: string; reference_code?: string }>
> {
  const db = await readLocalDb();
  const customer = db.customers.find((c) => c.user_id === user.id || c.email.toLowerCase() === user.email.toLowerCase());
  if (!customer) return [];
  return db.consultation_reports
    .filter((r) => r.customer_id === customer.id && r.status === "published")
    .map((r) => {
      const bk = db.bookings.find((b) => b.id === r.booking_id);
      const srv = bk ? db.services.find((s) => s.id === bk.service_id) : undefined;
      return {
        ...r,
        reference_code: bk?.reference_code,
        service_name_th: srv?.name_th,
        service_name_en: srv?.name_en,
      };
    });
}

export async function exportUserDataPdpa(user: SessionUser) {
  const db = await readLocalDb();
  const account = db.users.find((u) => u.id === user.id);
  const customer = await getCustomerForUser(user);
  const bookings = await listBookingsForUser(user);
  const reports = await listPublishedReportsForUser(user);
  const consents = db.consent_records.filter(
    (c) => c.user_id === user.id || (customer && c.customer_id === customer.id)
  );
  await recordAuditLog({ actor: user, action: "pdpa.data_exported", entity_type: "user", entity_id: user.id });
  return {
    exported_at: new Date().toISOString(),
    account: account
      ? {
          id: account.id,
          email: account.email,
          full_name: account.full_name,
          preferred_locale: account.preferred_locale,
          created_at: account.created_at,
          deletion_requested_at: account.deletion_requested_at,
        }
      : { id: user.id, email: user.email, full_name: user.name },
    customer_profile: customer,
    bookings,
    published_reports: reports,
    consent_records: consents,
  };
}

// ============================================================================
// SERVICES
// ============================================================================
export async function listServices(options?: { activeOnly?: boolean }): Promise<Service[]> {
  const activeOnly = options?.activeOnly ?? true;
  const db = await readLocalDb();
  return db.services.filter((s) => (activeOnly ? s.is_active : true)).sort((a, b) => a.sort_order - b.sort_order);
}

export async function getServiceById(id: string): Promise<Service | null> {
  const list = await listServices({ activeOnly: false });
  return list.find((s) => s.id === id) ?? null;
}

export async function getServiceBySlug(slug: string): Promise<Service | null> {
  const list = await listServices({ activeOnly: true });
  return list.find((s) => s.slug === slug) ?? null;
}

export async function upsertService(
  input: Omit<Service, "id" | "created_at" | "updated_at"> & { id?: string }
): Promise<Service> {
  const now = new Date().toISOString();
  const db = await readLocalDb();
  if (input.id) {
    const idx = db.services.findIndex((s) => s.id === input.id);
    if (idx === -1) throw new Error("ไม่พบบริการที่ต้องการแก้ไข");
    db.services[idx] = { ...db.services[idx], ...input, id: input.id, updated_at: now };
    await writeLocalDb(db);
    return db.services[idx];
  }
  const created: Service = {
    ...input,
    id: `srv-${crypto.randomUUID().slice(0, 8)}`,
    created_at: now,
    updated_at: now,
  };
  db.services.push(created);
  await writeLocalDb(db);
  return created;
}

export async function deleteService(id: string): Promise<void> {
  const db = await readLocalDb();
  db.services = db.services.filter((s) => s.id !== id);
  await writeLocalDb(db);
}

// ============================================================================
// AVAILABILITY & TIME SLOTS
// ============================================================================
export async function listAvailabilityRules(): Promise<AvailabilityRule[]> {
  const db = await readLocalDb();
  return db.availability;
}

export async function upsertAvailabilityRule(
  input: Omit<AvailabilityRule, "id" | "created_at"> & { id?: string }
): Promise<AvailabilityRule> {
  const db = await readLocalDb();
  if (input.id) {
    const idx = db.availability.findIndex((r) => r.id === input.id);
    if (idx === -1) throw new Error("ไม่พบรายการตารางเวลา");
    db.availability[idx] = { ...db.availability[idx], ...input, id: input.id };
    await writeLocalDb(db);
    return db.availability[idx];
  }
  const created: AvailabilityRule = {
    ...input,
    id: `av-${crypto.randomUUID().slice(0, 8)}`,
    created_at: new Date().toISOString(),
  };
  db.availability.push(created);
  await writeLocalDb(db);
  return created;
}

export async function deleteAvailabilityRule(id: string): Promise<void> {
  const db = await readLocalDb();
  db.availability = db.availability.filter((r) => r.id !== id);
  await writeLocalDb(db);
}

export async function getAvailableSlotsForDate(dateStr: string): Promise<TimeSlot[]> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return [];
  const target = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) return [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (target < today) return [];

  const db = await readLocalDb();
  const dow = target.getDay();
  const specific = db.availability.filter((r) => r.specific_date === dateStr);
  const rules = specific.length > 0 ? specific : db.availability.filter((r) => r.day_of_week === dow && !r.specific_date);
  if (rules.length === 0 || rules.every((r) => !r.is_available)) return [];

  const booked = new Set(
    db.bookings
      .filter((b) => b.appointment_date === dateStr && isActiveBooking(b.status))
      .map((b) => b.appointment_time.slice(0, 5))
  );

  const slotSet = new Set<string>();
  for (const r of rules) {
    if (!r.is_available) continue;
    const start = timeToMinutes(r.start_time);
    const end = timeToMinutes(r.end_time);
    const interval = Math.max(15, r.slot_interval_minutes || 60);
    for (let t = start; t + interval <= end; t += interval) slotSet.add(minutesToTime(t));
  }

  return Array.from(slotSet).sort().map((time) => ({ time, available: !booked.has(time) }));
}

// ============================================================================
// BOOKINGS, PAYMENTS & STATUS HISTORY
// ============================================================================
export interface CreateBookingPayload {
  service_id: string;
  locale?: Locale;
  user_id?: string | null;
  full_name: string;
  email: string;
  phone?: string;
  line_id?: string;
  preferred_contact: "line" | "email" | "phone";
  birth_date: string;
  birth_time?: string;
  birth_time_unknown: boolean;
  birthplace?: string;
  appointment_date: string;
  appointment_time: string;
  consultation_topic?: string;
  customer_notes?: string;
  ip_address?: string | null;
}

export async function createBooking(
  payload: CreateBookingPayload
): Promise<{ booking: Booking; service: Service; customer: CustomerProfile }> {
  const service = await getServiceById(payload.service_id);
  if (!service || !service.is_active) throw new Error("ไม่พบบริการที่เลือก หรือบริการนี้ปิดรับจองชั่วคราว");
  if (service.requires_birthplace && !payload.birthplace?.trim()) {
    throw new Error(`บริการ "${service.name_th}" จำเป็นต้องระบุจังหวัด/สถานที่เกิด`);
  }

  const slots = await getAvailableSlotsForDate(payload.appointment_date);
  const chosen = slots.find((s) => s.time === payload.appointment_time);
  if (!chosen || !chosen.available) throw new Error("วันและเวลาที่เลือกไม่ว่างแล้ว กรุณาเลือกรอบเวลาอื่น");

  const db = await readLocalDb();
  const conflict = db.bookings.some(
    (b) =>
      b.appointment_date === payload.appointment_date &&
      b.appointment_time.slice(0, 5) === payload.appointment_time.slice(0, 5) &&
      isActiveBooking(b.status)
  );
  if (conflict) throw new Error("วันและเวลาที่เลือกถูกจองไปแล้ว กรุณาเลือกรอบเวลาอื่น");

  const now = new Date().toISOString();
  const email = payload.email.trim().toLowerCase();
  let customer = db.customers.find(
    (c) => (payload.user_id && c.user_id === payload.user_id) || c.email.toLowerCase() === email
  );
  if (!customer) {
    customer = {
      id: `cus-${crypto.randomUUID().slice(0, 8)}`,
      user_id: payload.user_id ?? null,
      full_name: payload.full_name.trim(),
      email,
      phone: payload.phone?.trim() || null,
      line_id: payload.line_id?.trim() || null,
      birth_date: payload.birth_date,
      birth_time: payload.birth_time_unknown ? null : payload.birth_time || null,
      birth_time_unknown: payload.birth_time_unknown,
      birthplace: payload.birthplace?.trim() || null,
      preferred_contact: payload.preferred_contact,
      consent_accepted_at: now,
      created_at: now,
      updated_at: now,
    };
    db.customers.unshift(customer);
  } else {
    customer.full_name = payload.full_name.trim();
    if (payload.user_id) customer.user_id = payload.user_id;
    customer.phone = payload.phone?.trim() || customer.phone;
    customer.line_id = payload.line_id?.trim() || customer.line_id;
    customer.birth_date = payload.birth_date;
    customer.birth_time = payload.birth_time_unknown ? null : payload.birth_time || null;
    customer.birth_time_unknown = payload.birth_time_unknown;
    customer.birthplace = payload.birthplace?.trim() || customer.birthplace;
    customer.preferred_contact = payload.preferred_contact;
    customer.updated_at = now;
  }

  const booking: Booking = {
    id: `bk-${crypto.randomUUID().slice(0, 8)}`,
    reference_code: generateReferenceCode(),
    customer_id: customer.id,
    user_id: payload.user_id ?? customer.user_id ?? null,
    service_id: service.id,
    astrologer_id: null,
    locale: payload.locale ?? "th",
    appointment_at: toBangkokIso(payload.appointment_date, payload.appointment_time),
    appointment_date: payload.appointment_date,
    appointment_time: payload.appointment_time,
    duration_minutes: service.duration_minutes ?? 60,
    timezone: BRAND.timezone,
    status: "pending",
    quoted_price_thb: service.price_thb,
    birth_date: payload.birth_date,
    birth_time: payload.birth_time_unknown ? null : payload.birth_time || null,
    birth_time_unknown: payload.birth_time_unknown,
    birthplace: payload.birthplace?.trim() || null,
    consultation_topic: payload.consultation_topic?.trim() || null,
    customer_notes: payload.customer_notes?.trim() || null,
    admin_notes: null,
    reschedule_count: 0,
    created_at: now,
    updated_at: now,
  };
  db.bookings.unshift(booking);

  db.booking_status_history.unshift({
    id: `bsh-${crypto.randomUUID().slice(0, 8)}`,
    booking_id: booking.id,
    from_status: null,
    to_status: "pending",
    changed_by: payload.user_id ?? null,
    note: "Booking submitted",
    created_at: now,
  });

  db.consent_records.unshift({
    id: `cns-${crypto.randomUUID().slice(0, 8)}`,
    user_id: payload.user_id ?? null,
    customer_id: customer.id,
    purpose: "birth_data_consultation",
    policy_version: "1.0",
    granted: true,
    ip_address: payload.ip_address ?? null,
    created_at: now,
  });

  await writeLocalDb(db);
  return { booking, service, customer };
}

export async function listBookingsAdmin(statusFilter?: BookingStatus | "all"): Promise<BookingWithDetails[]> {
  const db = await readLocalDb();
  return db.bookings
    .filter((b) => (!statusFilter || statusFilter === "all" ? true : b.status === statusFilter))
    .map((b) => ({
      ...b,
      customer: db.customers.find((c) => c.id === b.customer_id),
      service: db.services.find((s) => s.id === b.service_id),
      astrologer: db.astrologers.find((a) => a.id === b.astrologer_id) ?? null,
      history: db.booking_status_history.filter((h) => h.booking_id === b.id),
      payment: db.payments.find((p) => p.booking_id === b.id) ?? null,
      report: db.consultation_reports.find((r) => r.booking_id === b.id) ?? null,
    }));
}

export async function getBookingById(id: string): Promise<BookingWithDetails | null> {
  const all = await listBookingsAdmin("all");
  return all.find((b) => b.id === id) ?? null;
}

export async function updateBookingAdmin(
  id: string,
  patch: Partial<
    Pick<Booking, "status" | "admin_notes" | "appointment_date" | "appointment_time" | "astrologer_id">
  >,
  actor?: SessionUser | null,
  historyNote?: string
): Promise<Booking> {
  const db = await readLocalDb();
  const idx = db.bookings.findIndex((b) => b.id === id);
  if (idx === -1) throw new Error("ไม่พบรายการนัดหมาย");
  const prev = db.bookings[idx];
  const now = new Date().toISOString();

  // If rescheduling, verify slot isn't taken by another active booking
  if (
    (patch.appointment_date && patch.appointment_date !== prev.appointment_date) ||
    (patch.appointment_time && patch.appointment_time !== prev.appointment_time)
  ) {
    const nextDate = patch.appointment_date ?? prev.appointment_date;
    const nextTime = patch.appointment_time ?? prev.appointment_time;
    const conflict = db.bookings.some(
      (b) =>
        b.id !== id &&
        b.appointment_date === nextDate &&
        b.appointment_time.slice(0, 5) === nextTime.slice(0, 5) &&
        isActiveBooking(b.status)
    );
    if (conflict) throw new Error("วันและเวลาใหม่ที่เลือกไม่ว่างแล้ว");
  }

  const nextStatus = patch.status ?? (patch.astrologer_id && prev.status === "confirmed" ? "assigned" : prev.status);
  const nextDate = patch.appointment_date ?? prev.appointment_date;
  const nextTime = patch.appointment_time ?? prev.appointment_time;

  const updated: Booking = {
    ...prev,
    ...patch,
    status: nextStatus,
    appointment_date: nextDate,
    appointment_time: nextTime,
    appointment_at: toBangkokIso(nextDate, nextTime),
    reschedule_count:
      nextDate !== prev.appointment_date || nextTime !== prev.appointment_time
        ? (prev.reschedule_count ?? 0) + 1
        : prev.reschedule_count ?? 0,
    updated_at: now,
  };
  db.bookings[idx] = updated;

  if (nextStatus !== prev.status) {
    db.booking_status_history.unshift({
      id: `bsh-${crypto.randomUUID().slice(0, 8)}`,
      booking_id: id,
      from_status: prev.status,
      to_status: nextStatus,
      changed_by: actor?.id ?? null,
      note: historyNote || null,
      created_at: now,
    });
  }

  await writeLocalDb(db);
  await recordAuditLog({
    actor,
    action: "booking.updated",
    entity_type: "booking",
    entity_id: id,
    metadata: { from: prev.status, to: nextStatus, astrologer_id: updated.astrologer_id },
  });
  return updated;
}

export async function savePaymentRecord(
  rec: Omit<PaymentRecord, "id" | "created_at" | "updated_at">
): Promise<PaymentRecord> {
  const db = await readLocalDb();
  const now = new Date().toISOString();
  const created: PaymentRecord = {
    ...rec,
    id: `pay-${crypto.randomUUID().slice(0, 8)}`,
    created_at: now,
    updated_at: now,
  };
  db.payments.unshift(created);
  await writeLocalDb(db);
  return created;
}

export async function listCustomersAdmin(): Promise<CustomerProfile[]> {
  const db = await readLocalDb();
  return [...db.customers].sort((a, b) => b.created_at.localeCompare(a.created_at));
}

// ============================================================================
// ASTROLOGER WORKSPACE
// ============================================================================
export async function listBookingsForAstrologer(user: SessionUser): Promise<BookingWithDetails[]> {
  const db = await readLocalDb();
  const isAdmin = user.roles.includes("admin") || user.roles.includes("super_admin");
  const ast = db.astrologers.find((a) => a.user_id === user.id);
  const all = await listBookingsAdmin("all");
  if (isAdmin) return all;
  if (!ast) return [];
  return all.filter((b) => b.astrologer_id === ast.id);
}

export async function getConsultationWorkspace(bookingId: string) {
  const db = await readLocalDb();
  const consultation = db.consultations.find((c) => c.booking_id === bookingId) ?? null;
  const calculations = db.astrology_calculations.filter((c) => c.booking_id === bookingId);
  const report = db.consultation_reports.find((r) => r.booking_id === bookingId) ?? null;
  return { consultation, calculations, report };
}

export async function saveAstrologyCalculation(record: StoredCalculation): Promise<StoredCalculation> {
  const db = await readLocalDb();
  db.astrology_calculations.unshift(record);
  await writeLocalDb(db);
  return record;
}

export async function upsertConsultationReport(input: {
  booking_id: string;
  actor: SessionUser;
  title: string;
  summary: string;
  interpretation: string;
  recommendations?: string | null;
  private_notes?: string | null;
  publish: boolean;
}): Promise<ConsultationReport> {
  const db = await readLocalDb();
  const booking = db.bookings.find((b) => b.id === input.booking_id);
  if (!booking) throw new Error("ไม่พบรายการนัดหมาย");
  const now = new Date().toISOString();

  // Save consultation private notes
  let cons = db.consultations.find((c) => c.booking_id === booking.id);
  if (!cons) {
    cons = {
      id: `con-${crypto.randomUUID().slice(0, 8)}`,
      booking_id: booking.id,
      astrologer_id: booking.astrologer_id ?? null,
      private_notes: input.private_notes ?? "",
      started_at: now,
      completed_at: input.publish ? now : null,
      updated_at: now,
    };
    db.consultations.unshift(cons);
  } else {
    cons.private_notes = input.private_notes ?? cons.private_notes;
    if (input.publish && !cons.completed_at) cons.completed_at = now;
    cons.updated_at = now;
  }

  let report = db.consultation_reports.find((r) => r.booking_id === booking.id);
  if (!report) {
    report = {
      id: `rpt-${crypto.randomUUID().slice(0, 8)}`,
      booking_id: booking.id,
      customer_id: booking.customer_id,
      astrologer_id: booking.astrologer_id ?? null,
      title: input.title,
      summary: input.summary,
      interpretation: input.interpretation,
      recommendations: input.recommendations ?? null,
      status: input.publish ? "published" : "draft",
      published_at: input.publish ? now : null,
      created_at: now,
      updated_at: now,
    };
    db.consultation_reports.unshift(report);
  } else {
    report.title = input.title;
    report.summary = input.summary;
    report.interpretation = input.interpretation;
    report.recommendations = input.recommendations ?? null;
    report.status = input.publish ? "published" : report.status;
    if (input.publish && !report.published_at) report.published_at = now;
    report.updated_at = now;
  }

  await writeLocalDb(db);
  await recordAuditLog({
    actor: input.actor,
    action: input.publish ? "report.published" : "report.saved_draft",
    entity_type: "consultation_report",
    entity_id: report.id,
    metadata: { booking_id: booking.id },
  });
  return report;
}

// ============================================================================
// CATEGORIES, ARTICLES, TESTIMONIALS, MESSAGES, SITE CONTENT, REPORTS
// ============================================================================
export async function listCategories(): Promise<Category[]> {
  const db = await readLocalDb();
  return [...db.categories].sort((a, b) => a.sort_order - b.sort_order);
}

export async function listArticles(options?: { publishedOnly?: boolean }): Promise<ArticleWithCategory[]> {
  const publishedOnly = options?.publishedOnly ?? true;
  const db = await readLocalDb();
  return db.articles
    .filter((a) => (publishedOnly ? a.is_published : true))
    .map((a) => ({ ...a, category: db.categories.find((c) => c.id === a.category_id) ?? null }))
    .sort((a, b) => (b.published_at ?? b.created_at).localeCompare(a.published_at ?? a.created_at));
}

export async function getArticleBySlug(slug: string): Promise<ArticleWithCategory | null> {
  const articles = await listArticles({ publishedOnly: true });
  return articles.find((a) => a.slug === slug) ?? null;
}

export async function upsertArticle(
  input: Omit<Article, "id" | "created_at" | "updated_at" | "published_at"> & { id?: string; published_at?: string | null }
): Promise<Article> {
  const now = new Date().toISOString();
  const published_at = input.is_published ? input.published_at || now : null;
  const db = await readLocalDb();
  if (input.id) {
    const idx = db.articles.findIndex((a) => a.id === input.id);
    if (idx === -1) throw new Error("ไม่พบบทความที่ต้องการแก้ไข");
    db.articles[idx] = { ...db.articles[idx], ...input, published_at, id: input.id, updated_at: now };
    await writeLocalDb(db);
    return db.articles[idx];
  }
  const created: Article = {
    ...input,
    id: `art-${crypto.randomUUID().slice(0, 8)}`,
    published_at,
    created_at: now,
    updated_at: now,
  };
  db.articles.unshift(created);
  await writeLocalDb(db);
  return created;
}

export async function deleteArticle(id: string): Promise<void> {
  const db = await readLocalDb();
  db.articles = db.articles.filter((a) => a.id !== id);
  await writeLocalDb(db);
}

export async function listTestimonials(options?: { publicOnly?: boolean }): Promise<Testimonial[]> {
  const publicOnly = options?.publicOnly ?? true;
  const db = await readLocalDb();
  return db.testimonials.filter((t) => (publicOnly ? t.is_verified && t.is_published : true));
}

export async function createTestimonial(input: Omit<Testimonial, "id" | "created_at">): Promise<Testimonial> {
  const db = await readLocalDb();
  const created: Testimonial = {
    ...input,
    id: `tst-${crypto.randomUUID().slice(0, 8)}`,
    created_at: new Date().toISOString(),
  };
  db.testimonials.unshift(created);
  await writeLocalDb(db);
  return created;
}

export async function deleteTestimonial(id: string): Promise<void> {
  const db = await readLocalDb();
  db.testimonials = db.testimonials.filter((t) => t.id !== id);
  await writeLocalDb(db);
}

export async function createContactMessage(
  input: Pick<ContactMessage, "full_name" | "email" | "phone" | "subject" | "message">
): Promise<ContactMessage> {
  const db = await readLocalDb();
  const created: ContactMessage = {
    ...input,
    id: `msg-${crypto.randomUUID().slice(0, 8)}`,
    status: "unread",
    created_at: new Date().toISOString(),
  };
  db.contact_messages.unshift(created);
  await writeLocalDb(db);
  return created;
}

export async function listContactMessagesAdmin(): Promise<ContactMessage[]> {
  const db = await readLocalDb();
  return db.contact_messages;
}

export async function getSiteContent(): Promise<SiteContent> {
  const db = await readLocalDb();
  return db.site_content;
}

export async function updateSiteContent(patch: Partial<SiteContent>): Promise<SiteContent> {
  const db = await readLocalDb();
  db.site_content = { ...db.site_content, ...patch };
  await writeLocalDb(db);
  return db.site_content;
}

export async function getAdminAnalyticsAndLogs() {
  const db = await readLocalDb();
  const paidRevenueThb = db.payments
    .filter((p) => p.status === "paid" && p.provider_mode === "live")
    .reduce((sum, p) => sum + p.amount_thb, 0);
  const sandboxPaidThb = db.payments
    .filter((p) => p.status === "paid" && p.provider_mode === "sandbox")
    .reduce((sum, p) => sum + p.amount_thb, 0);

  const byStatus: Record<string, number> = {};
  const byService: Record<string, number> = {};
  for (const b of db.bookings) {
    byStatus[b.status] = (byStatus[b.status] ?? 0) + 1;
    const srv = db.services.find((s) => s.id === b.service_id);
    const key = srv?.name_th || b.service_id;
    byService[key] = (byService[key] ?? 0) + 1;
  }

  return {
    paidRevenueThb,
    sandboxPaidThb,
    byStatus,
    byService,
    auditLogs: db.audit_logs.slice(0, 100),
    notifications: db.notifications.slice(0, 100),
    payments: db.payments.slice(0, 100),
  };
}
