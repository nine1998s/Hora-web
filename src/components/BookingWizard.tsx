"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar as CalendarIcon,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Loader2,
  MapPin,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { AvailabilityRule, Service, TimeSlot } from "@/types";
import { formatPrice, formatThaiDate } from "@/lib/config";

const STEPS = [
  { id: 1, label: "เลือกบริการ" },
  { id: 2, label: "ข้อมูลและวันเวลาเกิด" },
  { id: 3, label: "เลือกวันและเวลานัด" },
  { id: 4, label: "ตรวจสอบและยืนยัน" },
] as const;

const WEEKDAYS_SHORT = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];

interface ConfirmationData {
  reference_code: string;
  service_name: string;
  appointment_date: string;
  appointment_time: string;
  status: string;
  preferred_contact: string;
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function BookingWizard({
  services,
  availabilityRules,
  initialServiceSlug,
}: {
  services: Service[];
  availabilityRules: AvailabilityRule[];
  initialServiceSlug?: string;
}) {
  const preselected = services.find((s) => s.slug === initialServiceSlug);
  const [step, setStep] = useState<number>(1);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Form state
  const [serviceId, setServiceId] = useState<string>(preselected?.id || "");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [lineId, setLineId] = useState("");
  const [preferredContact, setPreferredContact] = useState<"line" | "email" | "phone">("line");
  const [birthDate, setBirthDate] = useState("");
  const [birthTime, setBirthTime] = useState("");
  const [birthTimeUnknown, setBirthTimeUnknown] = useState(false);
  const [birthplace, setBirthplace] = useState("");
  const [consultationTopic, setConsultationTopic] = useState("");
  const [customerNotes, setCustomerNotes] = useState("");
  const [appointmentDate, setAppointmentDate] = useState("");
  const [appointmentTime, setAppointmentTime] = useState("");
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState(""); // honeypot

  // Calendar & slots
  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);

  // Errors & submission
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<ConfirmationData | null>(null);
  const [copied, setCopied] = useState(false);

  const selectedService = useMemo(
    () => services.find((s) => s.id === serviceId) ?? null,
    [services, serviceId]
  );

  // Move focus to step heading when changing steps
  useEffect(() => {
    headingRef.current?.focus();
  }, [step, confirmation]);

  const slotRequestRef = useRef(0);

  async function selectAppointmentDate(iso: string) {
    setAppointmentDate(iso);
    setAppointmentTime("");
    clearError("appointment_date");
    clearError("appointment_time");
    setLoadingSlots(true);
    setSlotsError(null);

    const requestId = ++slotRequestRef.current;
    try {
      const res = await fetch(`/api/availability?date=${encodeURIComponent(iso)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ไม่สามารถโหลดเวลาว่างได้");
      if (slotRequestRef.current === requestId) {
        setSlots(data.slots as TimeSlot[]);
      }
    } catch (err) {
      if (slotRequestRef.current === requestId) {
        setSlotsError(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
      }
    } finally {
      if (slotRequestRef.current === requestId) {
        setLoadingSlots(false);
      }
    }
  }

  const enabledDaysOfWeek = useMemo(() => {
    const set = new Set<number>();
    for (const r of availabilityRules) {
      if (r.day_of_week !== null && r.is_available && !r.specific_date) {
        set.add(r.day_of_week);
      }
    }
    return set;
  }, [availabilityRules]);

  const blockedSpecificDates = useMemo(() => {
    return new Set(
      availabilityRules
        .filter((r) => r.specific_date && !r.is_available)
        .map((r) => r.specific_date!)
    );
  }, [availabilityRules]);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ day: number | null; iso?: string; disabled?: boolean }> = [];
    for (let i = 0; i < firstDay; i++) cells.push({ day: null });
    for (let d = 1; d <= totalDays; d++) {
      const dateObj = new Date(viewYear, viewMonth, d);
      const iso = toIsoDate(viewYear, viewMonth, d);
      const isPast = dateObj < today;
      const isBlocked = blockedSpecificDates.has(iso);
      const isDayOpen = enabledDaysOfWeek.has(dateObj.getDay());
      const hasSpecificOpen = availabilityRules.some(
        (r) => r.specific_date === iso && r.is_available
      );
      cells.push({
        day: d,
        iso,
        disabled: isPast || isBlocked || (!isDayOpen && !hasSpecificOpen),
      });
    }
    return cells;
  }, [viewYear, viewMonth, today, enabledDaysOfWeek, blockedSpecificDates, availabilityRules]);

  const monthLabel = new Intl.DateTimeFormat("th-TH", {
    month: "long",
    year: "numeric",
  }).format(new Date(viewYear, viewMonth, 1));

  function clearError(field: string) {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function validateStep(targetStep: number): boolean {
    const next: Record<string, string> = {};
    if (targetStep === 1) {
      if (!serviceId) next.service_id = "กรุณาเลือกบริการที่ต้องการก่อนดำเนินการต่อ";
    } else if (targetStep === 2) {
      if (fullName.trim().length < 2) next.full_name = "กรุณาระบุชื่อ-นามสกุล หรือชื่อเรียก";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        next.email = "กรุณาระบุอีเมลให้ถูกต้อง";
      }
      if (preferredContact === "line" && !lineId.trim()) {
        next.line_id = "กรุณาระบุ LINE ID สำหรับการติดต่อกลับ หรือเลือกช่องทางอื่น";
      }
      if (preferredContact === "phone" && !phone.trim()) {
        next.phone = "กรุณาระบุเบอร์โทรศัพท์สำหรับการติดต่อกลับ";
      }
      if (!birthDate) next.birth_date = "กรุณาระบุวันเดือนปีเกิด";
      if (!birthTimeUnknown && !birthTime) {
        next.birth_time = "กรุณาระบุเวลาเกิด หรือเลือก 'ไม่ทราบเวลาเกิด'";
      }
      if (selectedService?.requires_birthplace && !birthplace.trim()) {
        next.birthplace = "บริการนี้จำเป็นต้องระบุจังหวัด/สถานที่เกิดเพื่อการวางลัคนา";
      }
    } else if (targetStep === 3) {
      if (!appointmentDate) next.appointment_date = "กรุณาเลือกวันที่นัดหมาย";
      if (!appointmentTime) next.appointment_time = "กรุณาเลือกเวลานัดหมายที่ว่าง";
    } else if (targetStep === 4) {
      if (!consent) {
        next.consent = "กรุณายืนยันความยินยอมในการใช้ข้อมูลวันเวลาเกิดเพื่อการพยากรณ์";
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function handleNext() {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(4, s + 1));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validateStep(4)) return;
    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_id: serviceId,
          full_name: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          line_id: lineId.trim(),
          preferred_contact: preferredContact,
          birth_date: birthDate,
          birth_time: birthTimeUnknown ? "" : birthTime,
          birth_time_unknown: birthTimeUnknown,
          birthplace: birthplace.trim(),
          appointment_date: appointmentDate,
          appointment_time: appointmentTime,
          consultation_topic: consultationTopic.trim(),
          customer_notes: customerNotes.trim(),
          consent: true,
          website,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.fieldErrors) setErrors(data.fieldErrors);
        throw new Error(data.error || "ไม่สามารถบันทึกคำขอนัดหมายได้");
      }
      setConfirmation(data.confirmation);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง");
    } finally {
      setSubmitting(false);
    }
  }

  // Confirmation view (Step 10)
  if (confirmation) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-gold/30 bg-deep-blue p-8 text-center shadow-2xl sm:p-12">
        <div className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-full border border-emerald-400/35 bg-emerald-500/15 text-emerald-300">
          <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
        </div>
        <p lang="en" className="font-display-serif mt-5 text-sm tracking-[0.24em] text-gold uppercase">
          Booking Request Received
        </p>
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="mt-2 text-2xl font-semibold text-cream sm:text-3xl"
        >
          ได้รับคำขอนัดหมายเรียบร้อยแล้ว
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          ขอบคุณที่ไว้วางใจ ARMKANGHORA (โหรทายหนู) กรุณาบันทึกรหัสอ้างอิงด้านล่างไว้
          ทีมงานจะติดต่อกลับเพื่อยืนยันรอบนัดหมายและแจ้งรายละเอียดอัตราค่าบริการ
        </p>

        <div className="mt-7 rounded-2xl border border-gold/30 bg-navy p-5">
          <p className="text-xs tracking-[0.18em] text-muted uppercase">รหัสอ้างอิงการจอง</p>
          <div className="mt-2 flex items-center justify-center gap-3">
            <span className="font-mono text-2xl font-bold tracking-wider text-gold">
              {confirmation.reference_code}
            </span>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard?.writeText(confirmation.reference_code);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              className="inline-flex h-9 items-center gap-1 rounded-full border border-gold/30 px-3 text-xs text-cream hover:border-gold hover:text-gold"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "คัดลอกแล้ว" : "คัดลอก"}
            </button>
          </div>
        </div>

        <dl className="mt-6 space-y-3 rounded-2xl border border-gold/15 bg-navy/60 p-6 text-left text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted">บริการ</dt>
            <dd className="text-right font-medium text-cream">{confirmation.service_name}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted">วันที่นัดหมาย</dt>
            <dd className="text-right font-medium text-cream">
              {formatThaiDate(confirmation.appointment_date)}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted">เวลา</dt>
            <dd className="text-right font-medium text-cream">
              {confirmation.appointment_time} น.
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted">สถานะ</dt>
            <dd className="text-right font-medium text-amber-300">รอการยืนยันจากทีมงาน</dd>
          </div>
        </dl>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/"
            className="inline-flex min-h-12 items-center justify-center rounded-full bg-gold px-7 py-3 text-sm font-semibold text-navy hover:bg-gold-light"
          >
            กลับสู่หน้าแรก
          </Link>
          <Link
            href="/knowledge"
            className="inline-flex min-h-12 items-center justify-center rounded-full border border-gold/35 px-7 py-3 text-sm font-medium text-cream hover:border-gold hover:text-gold"
          >
            อ่านคลังความรู้ระหว่างรอ
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl">
      {/* Progress tracker */}
      <nav aria-label="ขั้นตอนการจองคิว" className="mb-10">
        <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {STEPS.map((s) => {
            const done = step > s.id;
            const active = step === s.id;
            return (
              <li
                key={s.id}
                aria-current={active ? "step" : undefined}
                className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-xs sm:text-sm ${
                  active
                    ? "border-gold bg-deep-blue text-cream"
                    : done
                      ? "border-gold/35 bg-navy/80 text-gold"
                      : "border-gold/12 bg-navy/40 text-muted/70"
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                    active
                      ? "bg-gold text-navy"
                      : done
                        ? "bg-gold/20 text-gold"
                        : "border border-gold/25 text-muted"
                  }`}
                >
                  {done ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : s.id}
                </span>
                <span className="truncate font-medium">{s.label}</span>
              </li>
            );
          })}
        </ol>
      </nav>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-3xl border border-gold/20 bg-deep-blue/80 p-6 shadow-xl sm:p-10"
      >
        {/* Honeypot anti-spam */}
        <input
          type="text"
          name="website"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          tabIndex={-1}
          aria-hidden="true"
          autoComplete="off"
          className="visually-hidden"
        />

        {/* STEP 1: Select Service */}
        {step === 1 && (
          <div>
            <h2
              ref={headingRef}
              tabIndex={-1}
              className="text-2xl font-semibold text-cream"
            >
              1. เลือกบริการที่ต้องการ
            </h2>
            <p className="mt-1.5 text-sm text-muted">
              เลือก 1 รูปแบบการพยากรณ์ที่ตรงกับคำถามหรือความต้องการของคุณ
            </p>

            <fieldset className="mt-6">
              <legend className="visually-hidden">รายการบริการ</legend>
              <div className="grid gap-4 sm:grid-cols-2">
                {services.map((srv) => {
                  const selected = serviceId === srv.id;
                  return (
                    <label
                      key={srv.id}
                      className={`flex cursor-pointer flex-col rounded-2xl border p-5 transition-all ${
                        selected
                          ? "border-gold bg-navy shadow-lg shadow-gold/10"
                          : "border-gold/18 bg-navy/50 hover:border-gold/45"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <input
                          type="radio"
                          name="service_id"
                          value={srv.id}
                          checked={selected}
                          onChange={() => {
                            setServiceId(srv.id);
                            clearError("service_id");
                          }}
                          className="mt-1 h-4 w-4 accent-[#D6B66C]"
                        />
                        <div className="flex-1">
                          <span lang="en" className="font-display-serif text-xs tracking-widest text-gold uppercase">
                            {srv.name_en}
                          </span>
                          <p className="mt-0.5 text-base font-semibold text-cream">{srv.name_th}</p>
                          <p className="mt-2 text-xs leading-relaxed text-muted">
                            {srv.short_description}
                          </p>
                          <div className="mt-4 flex flex-wrap gap-3 text-xs text-muted">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                              {srv.duration_minutes ? `${srv.duration_minutes} นาที` : "ตามขอบเขตงาน"}
                            </span>
                            <span className="font-medium text-gold">
                              {formatPrice(srv.price_thb, srv.price_note)}
                            </span>
                          </div>
                          {srv.requires_birthplace && (
                            <p className="mt-2 inline-flex items-center gap-1 text-[11px] text-gold/80">
                              <MapPin className="h-3 w-3" aria-hidden="true" />
                              ต้องระบุสถานที่เกิด
                            </p>
                          )}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {errors.service_id && (
              <p role="alert" className="mt-4 flex items-center gap-1.5 text-sm text-rose-300">
                <AlertCircle className="h-4 w-4" aria-hidden="true" />
                {errors.service_id}
              </p>
            )}
          </div>
        )}

        {/* STEP 2: Customer Details & Birth Info */}
        {step === 2 && (
          <div className="space-y-8">
            <div>
              <h2 ref={headingRef} tabIndex={-1} className="text-2xl font-semibold text-cream">
                2. ข้อมูลติดต่อและวันเวลาเกิด
              </h2>
              <p className="mt-1.5 text-sm text-muted">
                เราจัดเก็บเฉพาะข้อมูลที่จำเป็นสำหรับการนัดหมายและการคำนวณดวงชะตาเท่านั้น
              </p>
            </div>

            <fieldset className="space-y-5">
              <legend className="text-sm font-semibold text-gold">ข้อมูลผู้ติดต่อ</legend>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="full_name" className="block text-sm font-medium text-cream">
                    ชื่อ-นามสกุล หรือชื่อเรียก <span className="text-gold" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="full_name"
                    name="full_name"
                    type="text"
                    required
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      clearError("full_name");
                    }}
                    aria-invalid={Boolean(errors.full_name)}
                    aria-describedby={errors.full_name ? "err-full_name" : undefined}
                    className="mt-1.5 min-h-12 w-full rounded-xl border border-gold/25 bg-navy px-4 text-cream"
                  />
                  {errors.full_name && (
                    <p id="err-full_name" className="mt-1.5 text-xs text-rose-300">
                      {errors.full_name}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-cream">
                    อีเมล <span className="text-gold" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      clearError("email");
                    }}
                    aria-invalid={Boolean(errors.email)}
                    className="mt-1.5 min-h-12 w-full rounded-xl border border-gold/25 bg-navy px-4 text-cream"
                  />
                  {errors.email && <p className="mt-1.5 text-xs text-rose-300">{errors.email}</p>}
                </div>

                <div>
                  <label htmlFor="line_id" className="block text-sm font-medium text-cream">
                    LINE ID {preferredContact === "line" && <span className="text-gold">*</span>}
                  </label>
                  <input
                    id="line_id"
                    name="line_id"
                    type="text"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={lineId}
                    onChange={(e) => {
                      setLineId(e.target.value);
                      clearError("line_id");
                    }}
                    aria-invalid={Boolean(errors.line_id)}
                    className="mt-1.5 min-h-12 w-full rounded-xl border border-gold/25 bg-navy px-4 text-cream"
                  />
                  {errors.line_id && (
                    <p className="mt-1.5 text-xs text-rose-300">{errors.line_id}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="phone" className="block text-sm font-medium text-cream">
                    เบอร์โทรศัพท์ {preferredContact === "phone" && <span className="text-gold">*</span>}
                  </label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    inputMode="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      clearError("phone");
                    }}
                    aria-invalid={Boolean(errors.phone)}
                    className="mt-1.5 min-h-12 w-full rounded-xl border border-gold/25 bg-navy px-4 text-cream"
                  />
                  {errors.phone && <p className="mt-1.5 text-xs text-rose-300">{errors.phone}</p>}
                </div>

                <div>
                  <label htmlFor="preferred_contact" className="block text-sm font-medium text-cream">
                    ช่องทางที่สะดวกให้ติดต่อกลับ
                  </label>
                  <select
                    id="preferred_contact"
                    name="preferred_contact"
                    value={preferredContact}
                    onChange={(e) =>
                      setPreferredContact(e.target.value as "line" | "email" | "phone")
                    }
                    className="mt-1.5 min-h-12 w-full rounded-xl border border-gold/25 bg-navy px-4 text-cream"
                  >
                    <option value="line">LINE</option>
                    <option value="email">อีเมล</option>
                    <option value="phone">โทรศัพท์</option>
                  </select>
                </div>
              </div>
            </fieldset>

            <fieldset className="space-y-5 border-t border-gold/15 pt-7">
              <legend className="text-sm font-semibold text-gold">ข้อมูลวันเวลาเกิด (เก็บเป็นความลับ)</legend>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="birth_date" className="block text-sm font-medium text-cream">
                    วันเดือนปีเกิด <span className="text-gold" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="birth_date"
                    name="birth_date"
                    type="date"
                    required
                    max={toIsoDate(today.getFullYear(), today.getMonth(), today.getDate())}
                    value={birthDate}
                    onChange={(e) => {
                      setBirthDate(e.target.value);
                      clearError("birth_date");
                    }}
                    aria-invalid={Boolean(errors.birth_date)}
                    className="mt-1.5 min-h-12 w-full rounded-xl border border-gold/25 bg-navy px-4 text-cream"
                  />
                  {errors.birth_date && (
                    <p className="mt-1.5 text-xs text-rose-300">{errors.birth_date}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="birth_time" className="block text-sm font-medium text-cream">
                    เวลาเกิด {!birthTimeUnknown && <span className="text-gold">*</span>}
                  </label>
                  <input
                    id="birth_time"
                    name="birth_time"
                    type="time"
                    disabled={birthTimeUnknown}
                    value={birthTimeUnknown ? "" : birthTime}
                    onChange={(e) => {
                      setBirthTime(e.target.value);
                      clearError("birth_time");
                    }}
                    aria-invalid={Boolean(errors.birth_time)}
                    className="mt-1.5 min-h-12 w-full rounded-xl border border-gold/25 bg-navy px-4 text-cream disabled:opacity-45"
                  />
                  <label className="mt-2.5 inline-flex cursor-pointer items-center gap-2 text-xs text-muted hover:text-cream">
                    <input
                      type="checkbox"
                      checked={birthTimeUnknown}
                      onChange={(e) => {
                        setBirthTimeUnknown(e.target.checked);
                        if (e.target.checked) {
                          setBirthTime("");
                          clearError("birth_time");
                        }
                      }}
                      className="h-4 w-4 accent-[#D6B66C]"
                    />
                    ไม่ทราบเวลาเกิดที่แน่นอน
                  </label>
                  {errors.birth_time && (
                    <p className="mt-1 text-xs text-rose-300">{errors.birth_time}</p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="birthplace" className="block text-sm font-medium text-cream">
                    จังหวัด / สถานที่เกิด{" "}
                    {selectedService?.requires_birthplace ? (
                      <span className="text-gold">*</span>
                    ) : (
                      <span className="text-xs text-muted">(ไม่บังคับสำหรับบริการนี้)</span>
                    )}
                  </label>
                  <input
                    id="birthplace"
                    name="birthplace"
                    type="text"
                    placeholder="เช่น กรุงเทพมหานคร, เชียงใหม่"
                    value={birthplace}
                    onChange={(e) => {
                      setBirthplace(e.target.value);
                      clearError("birthplace");
                    }}
                    aria-invalid={Boolean(errors.birthplace)}
                    className="mt-1.5 min-h-12 w-full rounded-xl border border-gold/25 bg-navy px-4 text-cream placeholder:text-muted/50"
                  />
                  {errors.birthplace && (
                    <p className="mt-1.5 text-xs text-rose-300">{errors.birthplace}</p>
                  )}
                </div>
              </div>
            </fieldset>

            <div className="space-y-4 border-t border-gold/15 pt-7">
              <div>
                <label htmlFor="consultation_topic" className="block text-sm font-medium text-cream">
                  หัวข้อหลักที่ต้องการปรึกษา <span className="text-xs text-muted">(ไม่บังคับ)</span>
                </label>
                <input
                  id="consultation_topic"
                  name="consultation_topic"
                  type="text"
                  placeholder="เช่น การเปลี่ยนงาน, ภาพรวมปีหน้า, การตัดสินใจเฉพาะเรื่อง"
                  value={consultationTopic}
                  onChange={(e) => setConsultationTopic(e.target.value)}
                  className="mt-1.5 min-h-12 w-full rounded-xl border border-gold/25 bg-navy px-4 text-cream placeholder:text-muted/50"
                />
              </div>
              <div>
                <label htmlFor="customer_notes" className="block text-sm font-medium text-cream">
                  รายละเอียดหรือคำถามเพิ่มเติม <span className="text-xs text-muted">(ไม่บังคับ)</span>
                </label>
                <textarea
                  id="customer_notes"
                  name="customer_notes"
                  rows={3}
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-gold/25 bg-navy p-4 text-cream"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: Date & Available Time */}
        {step === 3 && (
          <div>
            <h2 ref={headingRef} tabIndex={-1} className="text-2xl font-semibold text-cream">
              3. เลือกวันและเวลานัดหมาย
            </h2>
            <p className="mt-1.5 text-sm text-muted">
              เลือกวันที่เปิดรับนัดหมาย จากนั้นเลือกรอบเวลาที่ว่าง (เวลาประเทศไทย GMT+7)
            </p>

            <div className="mt-7 grid gap-8 lg:grid-cols-12">
              {/* Calendar */}
              <div className="rounded-2xl border border-gold/20 bg-navy p-5 lg:col-span-7">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-cream">{monthLabel}</h3>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label="เดือนก่อนหน้า"
                      onClick={() => {
                        if (viewMonth === 0) {
                          setViewMonth(11);
                          setViewYear((y) => y - 1);
                        } else {
                          setViewMonth((m) => m - 1);
                        }
                      }}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gold/20 text-cream hover:border-gold hover:text-gold"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label="เดือนถัดไป"
                      onClick={() => {
                        if (viewMonth === 11) {
                          setViewMonth(0);
                          setViewYear((y) => y + 1);
                        } else {
                          setViewMonth((m) => m + 1);
                        }
                      }}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gold/20 text-cream hover:border-gold hover:text-gold"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-7 gap-1 text-center text-xs text-muted">
                  {WEEKDAYS_SHORT.map((w) => (
                    <div key={w} className="py-1 font-medium">
                      {w}
                    </div>
                  ))}
                </div>

                <div className="mt-1 grid grid-cols-7 gap-1.5">
                  {calendarDays.map((cell, idx) => {
                    if (!cell.day || !cell.iso) return <div key={idx} />;
                    const selected = appointmentDate === cell.iso;
                    return (
                      <button
                        key={cell.iso}
                        type="button"
                        disabled={cell.disabled}
                        aria-pressed={selected}
                        aria-label={formatThaiDate(cell.iso)}
                        onClick={() => selectAppointmentDate(cell.iso!)}
                        className={`flex h-11 items-center justify-center rounded-lg text-sm font-medium transition-colors ${
                          selected
                            ? "bg-gold font-semibold text-navy"
                            : cell.disabled
                              ? "cursor-not-allowed text-muted/30"
                              : "bg-deep-blue/60 text-cream hover:border hover:border-gold/50 hover:text-gold"
                        }`}
                      >
                        {cell.day}
                      </button>
                    );
                  })}
                </div>
                {errors.appointment_date && (
                  <p className="mt-3 text-xs text-rose-300">{errors.appointment_date}</p>
                )}
              </div>

              {/* Time slots */}
              <div className="rounded-2xl border border-gold/20 bg-navy p-5 lg:col-span-5">
                <h3 className="flex items-center gap-2 text-base font-semibold text-cream">
                  <CalendarIcon className="h-4 w-4 text-gold" aria-hidden="true" />
                  {appointmentDate ? formatThaiDate(appointmentDate) : "รอบเวลาที่ว่าง"}
                </h3>

                {!appointmentDate ? (
                  <p className="mt-6 text-sm text-muted">กรุณาเลือกวันที่จากปฏิทินด้านซ้ายก่อน</p>
                ) : loadingSlots ? (
                  <div className="mt-8 flex items-center gap-2 text-sm text-muted" role="status">
                    <Loader2 className="h-4 w-4 animate-spin text-gold" aria-hidden="true" />
                    กำลังตรวจสอบเวลาว่าง...
                  </div>
                ) : slotsError ? (
                  <p role="alert" className="mt-6 text-sm text-rose-300">
                    {slotsError}
                  </p>
                ) : slots.length === 0 ? (
                  <p className="mt-6 text-sm text-muted">
                    ไม่มีรอบเวลาว่างในวันที่เลือก กรุณาเลือกวันอื่น
                  </p>
                ) : (
                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    {slots.map((slot) => {
                      const selected = appointmentTime === slot.time;
                      return (
                        <button
                          key={slot.time}
                          type="button"
                          disabled={!slot.available}
                          aria-pressed={selected}
                          onClick={() => {
                            setAppointmentTime(slot.time);
                            clearError("appointment_time");
                          }}
                          className={`min-h-11 rounded-xl border text-sm font-medium transition-colors ${
                            selected
                              ? "border-gold bg-gold text-navy"
                              : !slot.available
                                ? "cursor-not-allowed border-gold/10 bg-navy-deep/50 text-muted/35 line-through"
                                : "border-gold/25 bg-deep-blue/60 text-cream hover:border-gold hover:text-gold"
                          }`}
                        >
                          {slot.time} น.
                        </button>
                      );
                    })}
                  </div>
                )}
                {errors.appointment_time && (
                  <p className="mt-3 text-xs text-rose-300">{errors.appointment_time}</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: Review & Submit */}
        {step === 4 && (
          <div>
            <h2 ref={headingRef} tabIndex={-1} className="text-2xl font-semibold text-cream">
              4. ตรวจสอบรายละเอียดการจอง
            </h2>
            <p className="mt-1.5 text-sm text-muted">
              กรุณาตรวจสอบข้อมูลทั้งหมดให้ถูกต้องก่อนส่งคำขอนัดหมาย
            </p>

            <dl className="mt-6 space-y-4 rounded-2xl border border-gold/20 bg-navy p-6 text-sm">
              <div className="flex flex-wrap justify-between gap-2 border-b border-gold/10 pb-3">
                <dt className="text-muted">บริการ</dt>
                <dd className="font-semibold text-gold">{selectedService?.name_th}</dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2 border-b border-gold/10 pb-3">
                <dt className="text-muted">อัตราค่าบริการ</dt>
                <dd className="text-cream">
                  {selectedService ? formatPrice(selectedService.price_thb, selectedService.price_note) : "-"}
                </dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2 border-b border-gold/10 pb-3">
                <dt className="text-muted">วันและเวลานัดหมาย</dt>
                <dd className="font-semibold text-cream">
                  {formatThaiDate(appointmentDate)} เวลา {appointmentTime} น.
                </dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2 border-b border-gold/10 pb-3">
                <dt className="text-muted">ชื่อผู้ติดต่อ</dt>
                <dd className="text-cream">{fullName}</dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2 border-b border-gold/10 pb-3">
                <dt className="text-muted">อีเมล / ช่องทางติดต่อ</dt>
                <dd className="text-cream">
                  {email} {lineId ? `· LINE: ${lineId}` : ""} {phone ? `· ${phone}` : ""}
                </dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2 border-b border-gold/10 pb-3">
                <dt className="text-muted">วันเวลาเกิด</dt>
                <dd className="text-cream">
                  {formatThaiDate(birthDate)} ·{" "}
                  {birthTimeUnknown ? "ไม่ทราบเวลาเกิด" : `${birthTime} น.`}
                </dd>
              </div>
              {birthplace && (
                <div className="flex flex-wrap justify-between gap-2 border-b border-gold/10 pb-3">
                  <dt className="text-muted">สถานที่เกิด</dt>
                  <dd className="text-cream">{birthplace}</dd>
                </div>
              )}
              {consultationTopic && (
                <div className="flex flex-wrap justify-between gap-2">
                  <dt className="text-muted">หัวข้อที่ต้องการปรึกษา</dt>
                  <dd className="text-cream">{consultationTopic}</dd>
                </div>
              )}
            </dl>

            <div className="mt-6 rounded-xl border border-gold/15 bg-navy/50 p-4">
              <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-cream/90 sm:text-sm">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => {
                    setConsent(e.target.checked);
                    clearError("consent");
                  }}
                  className="mt-1 h-4 w-4 shrink-0 accent-[#D6B66C]"
                />
                <span>
                  ข้าพเจ้ายินยอมให้ ARMKANGHORA (โหรทายหนู) จัดเก็บและใช้ข้อมูลวันเวลาเกิดและข้อมูลติดต่อข้างต้นเพื่อการพยากรณ์และนัดหมายเท่านั้น ตาม{" "}
                  <Link href="/privacy" target="_blank" className="text-gold underline">
                    นโยบายความเป็นส่วนตัว
                  </Link>
                </span>
              </label>
              {errors.consent && <p className="mt-2 text-xs text-rose-300">{errors.consent}</p>}
            </div>

            {submitError && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 p-4 text-sm text-rose-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{submitError}</span>
              </div>
            )}
          </div>
        )}

        {/* Navigation controls */}
        <div className="mt-10 flex items-center justify-between gap-4 border-t border-gold/15 pt-6">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="inline-flex min-h-12 items-center gap-2 rounded-full border border-gold/30 px-6 py-2.5 text-sm font-medium text-cream transition-colors hover:border-gold hover:text-gold"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              ย้อนกลับ
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs text-muted">
              <ShieldCheck className="h-4 w-4 text-gold" aria-hidden="true" />
              ข้อมูลถูกเก็บเป็นความลับ
            </span>
          )}

          {step < 4 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-gold px-7 py-2.5 text-sm font-semibold text-navy transition-colors hover:bg-gold-light"
            >
              ถัดไป
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-gold px-8 py-2.5 text-sm font-semibold text-navy transition-colors hover:bg-gold-light disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  กำลังส่งคำขอ...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  ยืนยันส่งคำขอนัดหมาย
                </>
              )}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
