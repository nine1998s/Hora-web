"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Compass,
  Copy,
  Info,
  Loader2,
  RotateCcw,
  Sparkles,
  Star,
} from "lucide-react";
import type { Locale } from "@/types";
import type { HoraryEngineOutput, HoraryTimestampSource } from "../types";
import { HORARY_CATEGORIES } from "../schemas";
import { HoraryChartSvg } from "./HoraryChartSvg";
import { localePath } from "@/lib/i18n";

type Step = "intro" | "question" | "time" | "calculating" | "result";

interface SettingsState {
  trial_enabled: boolean;
  guest_trial_enabled: boolean;
  trial_limit_per_user: number;
  used_total: number;
  remaining: number;
  is_authenticated: boolean;
  cta: { label_th: string; label_en: string; href: string };
  server_bangkok_now: { date: string; time: string };
}

export function HoraryInstrument({ locale }: { locale: Locale }) {
  const isEn = locale === "en";
  const [step, setStep] = useState<Step>("intro");
  const [settings, setSettings] = useState<SettingsState | null>(null);

  // Inputs
  const [question, setQuestion] = useState("");
  const [category, setCategory] = useState<string>("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [timezone, setTimezone] = useState("Asia/Bangkok");
  const [locationLabel, setLocationLabel] = useState("");
  const [timestampSource, setTimestampSource] = useState<HoraryTimestampSource>("user_confirmed");
  const [website, setWebsite] = useState("");

  // Result & feedback
  const [calculationId, setCalculationId] = useState<string | null>(null);
  const [result, setResult] = useState<HoraryEngineOutput | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [rating, setRating] = useState<number>(0);
  const [feedbackComment, setFeedbackComment] = useState("");
  const [feedbackSent, setFeedbackSent] = useState(false);

  useEffect(() => {
    fetch("/api/horary/settings")
      .then((r) => r.json())
      .then((data: SettingsState) => {
        setSettings(data);
        setDate(data.server_bangkok_now?.date || "");
        setTime(data.server_bangkok_now?.time || "");
      })
      .catch(() => {});
  }, []);

  async function refreshServerTime() {
    const res = await fetch("/api/horary/settings");
    if (res.ok) {
      const data = (await res.json()) as SettingsState;
      setDate(data.server_bangkok_now.date);
      setTime(data.server_bangkok_now.time);
      setTimezone("Asia/Bangkok");
      setTimestampSource("server_capture");
    }
  }

  async function submitCalculation() {
    setError(null);
    setStep("calculating");
    try {
      const res = await fetch("/api/horary/calculate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question_text: question.trim(),
          category: category || null,
          locale,
          date,
          time,
          timezone,
          location_label: locationLabel.trim() || null,
          timestamp_source: timestampSource,
          website,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || (isEn ? "Calculation failed." : "ไม่สามารถคำนวณได้"));
        setStep("time");
        return;
      }
      setCalculationId(json.calculation_id);
      setResult(json.result);
      setSettings((prev) => (prev ? { ...prev, remaining: json.remaining ?? prev.remaining } : prev));
      setStep("result");
    } catch {
      setError(isEn ? "Network error. Please try again." : "เกิดข้อผิดพลาดในการเชื่อมต่อ กรุณาลองใหม่");
      setStep("time");
    }
  }

  async function submitFeedback(e: React.FormEvent) {
    e.preventDefault();
    if (!calculationId || rating < 1) return;
    const res = await fetch("/api/horary/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ calculation_id: calculationId, rating, comment: feedbackComment.trim() || null }),
    });
    if (res.ok) setFeedbackSent(true);
  }

  async function copyResult() {
    if (!result) return;
    const text = [
      `ARMKANGHORA — ${isEn ? "Horary Astrology (Dev Placeholder)" : "ดวงยามโหรทายหนู (โหมดพัฒนา)"}`,
      `${isEn ? "Question" : "คำถาม"}: ${result.inputs.question_text}`,
      `${isEn ? "Recorded" : "เวลาที่บันทึก"}: ${result.inputs.date} ${result.inputs.time} (${result.timezone})`,
      `${isEn ? "Method" : "เวอร์ชัน"}: ${result.method_version}`,
      "",
      ...result.interpretation.facts,
      "",
      result.interpretation.summary,
      result.interpretation.uncertainty_note,
    ].join("\n");
    await navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function resetAll() {
    setQuestion("");
    setCategory("");
    setLocationLabel("");
    setResult(null);
    setCalculationId(null);
    setError(null);
    setRating(0);
    setFeedbackComment("");
    setFeedbackSent(false);
    setStep("question");
  }

  const stepIndex = step === "intro" ? 1 : step === "question" ? 2 : step === "time" ? 3 : step === "calculating" ? 4 : 5;

  return (
    <div className="mx-auto max-w-4xl">
      {/* Transparent Development Placeholder Notice */}
      <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-100 sm:text-sm">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" aria-hidden="true" />
        <div>
          <p className="font-semibold text-amber-200">
            {isEn
              ? "Development Placeholder — Awaiting Verified ARMKANGHORA Rules"
              : "โหมดพัฒนา (Development Placeholder) — รอการยืนยันตำราต้นฉบับ"}
          </p>
          <p className="mt-1 text-amber-100/85">
            {isEn
              ? "Because the reference site could not be inspected automatically, this instrument runs a deterministic placeholder engine (0.1.0-dev-placeholder). It records exact timestamps and structural 8-period clock windows without fabricating authentic Horathainu predictions."
              : "เนื่องจากเว็บไซต์อ้างอิงไม่สามารถเข้าถึงได้โดยอัตโนมัติ เครื่องมือนี้จึงทำงานด้วยอะแดปเตอร์พัฒนา (0.1.0-dev-placeholder) โดยบันทึกวันเวลาและช่วงเวลา 8 ยามเชิงโครงสร้างอย่างแม่นยำ และจะไม่สร้างคำพยากรณ์หรือตำแหน่งดาวสมมติ"}
          </p>
        </div>
      </div>

      {/* Step Indicator */}
      <div className="mb-8 flex items-center justify-between gap-3 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5 font-medium text-gold">
          <Compass className="h-4 w-4" aria-hidden="true" />
          {isEn ? `Step ${stepIndex} of 5` : `ขั้นตอนที่ ${stepIndex} จาก 5`}
        </span>
        {settings && (
          <span className="rounded-full border border-gold/25 bg-deep-blue px-3 py-1 text-xs text-cream">
            {isEn
              ? `Free trial remaining: ${settings.remaining} / ${settings.trial_limit_per_user}`
              : `สิทธิ์ทดลองฟรีคงเหลือ: ${settings.remaining} / ${settings.trial_limit_per_user} ครั้ง`}
          </span>
        )}
      </div>

      <div className="rounded-3xl border border-gold/25 bg-deep-blue/90 p-6 shadow-2xl sm:p-10">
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

        <AnimatePresence mode="wait">
          {/* STEP 1: INTRO */}
          {step === "intro" && (
            <motion.div
              key="intro"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              <div>
                <h2 className="text-2xl font-semibold text-cream sm:text-3xl">
                  {isEn ? "Prepare Your Horary Question" : "รู้จักดวงยามโหรทายหนูและวิธีเตรียมคำถาม"}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
                  {isEn
                    ? "Horary astrology (Duang Yamm) reads the moment a sincere, focused question is recorded. Take a calm breath and choose one primary question you truly wish to understand."
                    : "ดวงยามโหรทายหนูคือศาสตร์โหราศาสตร์กาลชะตาที่พิจารณาจากช่วงเวลาที่ตั้งคำถามหรือเกิดเหตุการณ์จริง เหมาะสำหรับคำถามเฉพาะหน้าและการตัดสินใจที่ต้องการความชัดเจน"}
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                {[
                  {
                    t: isEn ? "1. One Clear Question" : "1. หนึ่งคำถามที่ชัดเจน",
                    d: isEn
                      ? "Focus on one concrete matter at a time instead of stacking multiple unrelated questions."
                      : "ตั้งคำถามหลักเพียง 1 ประเด็นที่มีขอบเขตชัดเจน หลีกเลี่ยงการถามหลายเรื่องซ้อนกัน",
                  },
                  {
                    t: isEn ? "2. Verify the Timestamp" : "2. ตรวจสอบวันและเวลา",
                    d: isEn
                      ? "We capture the server time in Asia/Bangkok and allow you to confirm or adjust it transparently."
                      : "ระบบจะดึงเวลาอ้างอิงจากเซิร์ฟเวอร์ (Asia/Bangkok) เพื่อให้คุณตรวจสอบหรือปรับแก้ได้อย่างโปร่งใส",
                  },
                  {
                    t: isEn ? "3. Honest & Private" : "3. โปร่งใสและเป็นส่วนตัว",
                    d: isEn
                      ? "Your question is confidential. Free trial requires no payment card or automatic charges."
                      : "คำถามของคุณถูกเก็บรักษาเป็นความลับ ทดลองใช้งานฟรีโดยไม่มีการตัดบัตรหรือเรียกเก็บเงินอัตโนมัติ",
                  },
                ].map((card) => (
                  <div key={card.t} className="rounded-2xl border border-gold/15 bg-navy/60 p-5">
                    <h3 className="text-sm font-semibold text-gold">{card.t}</h3>
                    <p className="mt-2 text-xs leading-relaxed text-muted">{card.d}</p>
                  </div>
                ))}
              </div>

              {settings && !settings.trial_enabled ? (
                <p className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-4 text-sm text-rose-200">
                  {isEn ? "The free trial is currently paused." : "ระบบทดลองใช้งานฟรีปิดปรับปรุงชั่วคราว"}
                </p>
              ) : settings && !settings.is_authenticated && !settings.guest_trial_enabled ? (
                <Link
                  href={localePath(locale, "/account/login")}
                  className="inline-flex min-h-12 items-center gap-2 rounded-full bg-gold px-7 text-sm font-semibold text-navy hover:bg-gold-light"
                >
                  {isEn ? "Sign In to Start Trial" : "เข้าสู่ระบบเพื่อเริ่มทดลอง"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => setStep("question")}
                  className="inline-flex min-h-12 items-center gap-2 rounded-full bg-gold px-8 text-sm font-semibold text-navy shadow-lg shadow-gold/20 hover:bg-gold-light sm:text-base"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  {isEn ? "Start Free Trial" : "เริ่มทดลองดวงยามโหรทายหนู"}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </motion.div>
          )}

          {/* STEP 2: QUESTION INPUT */}
          {step === "question" && (
            <motion.div
              key="question"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              <div>
                <h2 className="text-2xl font-semibold text-cream">
                  {isEn ? "Enter Your Primary Question" : "ระบุคำถามหลักของคุณ"}
                </h2>
                <p className="mt-1.5 text-sm text-muted">
                  {isEn
                    ? "One clear question in Thai or English (5–500 characters)."
                    : "พิมพ์คำถามที่ชัดเจน 1 ข้อ รองรับทั้งภาษาไทยและภาษาอังกฤษ (5–500 ตัวอักษร)"}
                </p>
              </div>

              <div>
                <label htmlFor="horary-q" className="block text-sm font-medium text-cream">
                  {isEn ? "Your Question" : "คำถาม"} <span className="text-gold">*</span>
                </label>
                <textarea
                  id="horary-q"
                  rows={4}
                  maxLength={500}
                  value={question}
                  onChange={(e) => {
                    setQuestion(e.target.value);
                    setError(null);
                  }}
                  placeholder={
                    isEn
                      ? "e.g., Should I accept the proposed role change this quarter?"
                      : "เช่น โอกาสการเปลี่ยนงานที่กำลังพิจารณาในช่วงไตรมาสนี้มีแนวโน้มเป็นอย่างไร?"
                  }
                  className="mt-2 w-full rounded-2xl border border-gold/25 bg-navy p-4 text-cream placeholder:text-muted/50"
                />
                <div className="mt-1.5 flex justify-between text-xs text-muted">
                  <span>{isEn ? "Minimum 5 characters" : "อย่างน้อย 5 ตัวอักษร"}</span>
                  <span>{question.length} / 500</span>
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-gold">
                  {isEn
                    ? "Optional Topic Tag (not part of calculation — pending reference confirmation)"
                    : "หมวดหมู่หัวข้อ (ไม่บังคับ — รอการยืนยันว่ามีในตำราต้นฉบับหรือไม่)"}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {HORARY_CATEGORIES.map((c) => {
                    const active = category === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setCategory(active ? "" : c.id)}
                        className={`min-h-9 rounded-full px-3.5 text-xs transition-colors ${
                          active
                            ? "bg-gold font-semibold text-navy"
                            : "border border-gold/20 bg-navy/60 text-muted hover:text-cream"
                        }`}
                      >
                        {isEn ? c.en : c.th}
                      </button>
                    );
                  })}
                </div>
              </div>

              {error && (
                <p role="alert" className="flex items-center gap-1.5 text-sm text-rose-300">
                  <AlertCircle className="h-4 w-4" />
                  {error}
                </p>
              )}

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep("intro")}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-gold/30 px-5 text-sm text-cream hover:border-gold hover:text-gold"
                >
                  <ArrowLeft className="h-4 w-4" />
                  {isEn ? "Back" : "ย้อนกลับ"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (question.trim().length < 5) {
                      setError(isEn ? "Please enter at least 5 characters." : "กรุณาระบุคำถามอย่างน้อย 5 ตัวอักษร");
                      return;
                    }
                    setStep("time");
                  }}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-gold px-7 text-sm font-semibold text-navy hover:bg-gold-light"
                >
                  {isEn ? "Next: Time & Location" : "ถัดไป: วันเวลาและสถานที่"}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          )}

          {/* STEP 3: TIME & LOCATION */}
          {step === "time" && (
            <motion.div
              key="time"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              <div>
                <h2 className="text-2xl font-semibold text-cream">
                  {isEn ? "Confirm Timestamp & Location" : "ยืนยันวันเวลาและสถานที่"}
                </h2>
                <p className="mt-1.5 text-sm text-muted">
                  {isEn
                    ? "We do not silently assume your browser clock is the authoritative horary time. Review the server-captured Asia/Bangkok timestamp below or adjust if needed."
                    : "ระบบจะไม่ถือเอาเวลาในเบราว์เซอร์ของคุณเป็นเวลาอ้างอิงโดยอัตโนมัติ กรุณาตรวจสอบเวลาจากเซิร์ฟเวอร์ (Asia/Bangkok) ด้านล่างหรือปรับแก้ตามจริง"}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold/20 bg-navy/70 px-4 py-3 text-xs text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Info className="h-4 w-4 text-gold" aria-hidden="true" />
                  {isEn ? `Timestamp source: ${timestampSource}` : `ที่มาของเวลาที่บันทึก: ${timestampSource}`}
                </span>
                <button
                  type="button"
                  onClick={refreshServerTime}
                  className="inline-flex items-center gap-1 font-medium text-gold hover:underline"
                >
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  {isEn ? "Use current Bangkok server time" : "ดึงเวลาปัจจุบันจากเซิร์ฟเวอร์ (Bangkok)"}
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="h-date" className="block text-xs font-medium text-cream">
                    {isEn ? "Date" : "วันที่"} <span className="text-gold">*</span>
                  </label>
                  <input
                    id="h-date"
                    type="date"
                    required
                    value={date}
                    onChange={(e) => { setDate(e.target.value); setTimestampSource("user_adjusted"); }}
                    className="mt-1.5 min-h-12 w-full rounded-xl border border-gold/25 bg-navy px-3 text-cream"
                  />
                </div>
                <div>
                  <label htmlFor="h-time" className="block text-xs font-medium text-cream">
                    {isEn ? "Exact Time" : "เวลา"} <span className="text-gold">*</span>
                  </label>
                  <input
                    id="h-time"
                    type="time"
                    required
                    value={time}
                    onChange={(e) => { setTime(e.target.value); setTimestampSource("user_adjusted"); }}
                    className="mt-1.5 min-h-12 w-full rounded-xl border border-gold/25 bg-navy px-3 text-cream"
                  />
                </div>
                <div>
                  <label htmlFor="h-tz" className="block text-xs font-medium text-cream">
                    {isEn ? "Timezone" : "เขตเวลา"}
                  </label>
                  <select
                    id="h-tz"
                    value={timezone}
                    onChange={(e) => { setTimezone(e.target.value); setTimestampSource("user_adjusted"); }}
                    className="mt-1.5 min-h-12 w-full rounded-xl border border-gold/25 bg-navy px-3 text-cream"
                  >
                    <option value="Asia/Bangkok">Asia/Bangkok (GMT+7)</option>
                    <option value="UTC">UTC (GMT+0)</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="h-loc" className="block text-xs font-medium text-cream">
                  {isEn ? "Location (optional)" : "สถานที่ / จังหวัด (ไม่บังคับ)"}
                </label>
                <input
                  id="h-loc"
                  type="text"
                  value={locationLabel}
                  onChange={(e) => setLocationLabel(e.target.value)}
                  placeholder={isEn ? "e.g., Bangkok, Thailand" : "เช่น กรุงเทพมหานคร"}
                  className="mt-1.5 min-h-12 w-full rounded-xl border border-gold/25 bg-navy px-4 text-cream placeholder:text-muted/50"
                />
              </div>

              {error && (
                <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 p-3.5 text-sm text-rose-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep("question")}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-gold/30 px-5 text-sm text-cream hover:border-gold hover:text-gold"
                >
                  <ArrowLeft className="h-4 w-4" />
                  {isEn ? "Back" : "ย้อนกลับ"}
                </button>
                <button
                  type="button"
                  onClick={submitCalculation}
                  disabled={!date || !time}
                  className="inline-flex min-h-12 items-center gap-2 rounded-full bg-gold px-7 text-sm font-semibold text-navy hover:bg-gold-light disabled:opacity-50"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  {isEn ? "Run Horary Engine" : "คำนวณดวงยาม"}
                </button>
              </div>
            </motion.div>
          )}

          {/* STEP 4: CALCULATING (honest server-bound loading) */}
          {step === "calculating" && (
            <motion.div
              key="calculating"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-16 text-center"
              role="status"
              aria-live="polite"
            >
              <Loader2 className="h-12 w-12 animate-spin text-gold" aria-hidden="true" />
              <p className="mt-5 text-base font-medium text-cream">
                {isEn ? "Waiting for server calculation engine…" : "กำลังส่งข้อมูลไปยังระบบคำนวณบนเซิร์ฟเวอร์…"}
              </p>
              <p className="mt-1 text-xs text-muted">
                {isEn ? "Recording timestamp & verifying trial quota" : "กำลังบันทึกวันเวลาและตรวจสอบสิทธิ์ทดลองใช้งาน"}
              </p>
            </motion.div>
          )}

          {/* STEP 5–7: CHART, INTERPRETATION & RESULT PAGE */}
          {step === "result" && result && (
            <motion.div
              key="result"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-8"
            >
              <div className="border-b border-gold/15 pb-6">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gold">
                  <span className="font-mono">
                    {isEn ? "Version" : "เวอร์ชัน"}: {result.method_version}
                  </span>
                  <span className="rounded-full border border-amber-400/35 bg-amber-500/15 px-3 py-0.5 text-amber-200">
                    {isEn ? "Awaiting Verified Rules" : "รอการยืนยันตำราต้นฉบับ"}
                  </span>
                </div>
                <p className="mt-3 text-xs text-muted">{isEn ? "Recorded Question" : "คำถามที่บันทึก"}</p>
                <h2 className="mt-1 text-xl font-semibold text-cream sm:text-2xl">
                  &ldquo;{result.inputs.question_text}&rdquo;
                </h2>
                <p className="mt-2 text-xs text-muted">
                  {result.inputs.date} · {result.inputs.time} ({result.timezone}) ·{" "}
                  {isEn ? result.weekday_en : `วัน${result.weekday_th}`}
                </p>
              </div>

              <div className="grid items-start gap-8 lg:grid-cols-12">
                <div className="lg:col-span-6">
                  <HoraryChartSvg chart={result.chart} locale={locale} />
                </div>

                <div className="space-y-5 lg:col-span-6">
                  <div className="rounded-2xl border border-gold/20 bg-navy/70 p-5">
                    <h3 className="text-sm font-semibold text-gold">
                      {isEn ? "Recorded Calculation Facts" : "ข้อเท็จจริงจากการบันทึกเวลา"}
                    </h3>
                    <ul className="mt-3 space-y-1.5 text-xs text-cream/90 sm:text-sm">
                      {result.interpretation.facts.map((f, i) => (
                        <li key={i}>• {f}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-2xl border border-gold/20 bg-navy/70 p-5">
                    <h3 className="text-sm font-semibold text-gold">
                      {isEn ? "Interpretation Status" : "สถานะคำพยากรณ์"}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-cream/90 sm:text-sm">
                      {result.interpretation.summary}
                    </p>
                    <p className="mt-3 text-xs leading-relaxed text-muted">
                      {result.interpretation.guidance}
                    </p>
                    <p className="mt-3 rounded-xl border border-amber-400/20 bg-amber-500/8 p-3 text-[11px] text-amber-200">
                      {result.interpretation.uncertainty_note}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-gold/20 bg-navy/70 p-5">
                    <h3 className="text-sm font-semibold text-gold">
                      {isEn ? "Recommended Next Steps" : "ขั้นตอนแนะนำถัดไป"}
                    </h3>
                    <ul className="mt-2 space-y-1.5 text-xs text-muted sm:text-sm">
                      {result.interpretation.next_steps.map((s, i) => (
                        <li key={i}>• {s}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gold/15 pt-6">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={copyResult}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-gold/35 px-5 text-xs font-medium text-cream hover:border-gold hover:text-gold"
                  >
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {copied ? (isEn ? "Copied" : "คัดลอกแล้ว") : isEn ? "Copy Summary" : "คัดลอกผลลัพธ์"}
                  </button>
                  <button
                    type="button"
                    onClick={resetAll}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-gold/25 px-5 text-xs font-medium text-muted hover:text-cream"
                  >
                    <RotateCcw className="h-4 w-4" />
                    {isEn ? "Ask Another" : "ตั้งคำถามใหม่"}
                  </button>
                </div>

                <Link
                  href={localePath(locale, settings?.cta.href || "/booking?service=horathainu-horary")}
                  className="inline-flex min-h-12 items-center gap-2 rounded-full bg-gold px-7 text-sm font-semibold text-navy hover:bg-gold-light"
                >
                  {isEn ? settings?.cta.label_en || "Book Private Reading" : settings?.cta.label_th || "จองคิวพยากรณ์ส่วนตัว"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              {/* Feedback */}
              <div className="rounded-2xl border border-gold/15 bg-navy/55 p-5">
                {feedbackSent ? (
                  <p className="text-center text-xs text-emerald-300 sm:text-sm">
                    {isEn ? "Thank you for your feedback!" : "ขอบคุณสำหรับข้อเสนอแนะของคุณครับ"}
                  </p>
                ) : (
                  <form onSubmit={submitFeedback} className="space-y-3">
                    <p className="text-xs font-medium text-cream">
                      {isEn ? "How was this trial experience?" : "ประสบการณ์การทดลองใช้งานเป็นอย่างไรบ้าง?"}
                    </p>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          aria-label={`${n} stars`}
                          onClick={() => setRating(n)}
                          className="p-1 text-gold"
                        >
                          <Star className={`h-5 w-5 ${n <= rating ? "fill-gold" : "opacity-40"}`} />
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input
                        value={feedbackComment}
                        onChange={(e) => setFeedbackComment(e.target.value)}
                        placeholder={isEn ? "Optional comment..." : "ข้อเสนอแนะเพิ่มเติม (ไม่บังคับ)..."}
                        className="min-h-10 flex-1 rounded-xl border border-gold/20 bg-navy px-3 text-xs text-cream"
                      />
                      <button
                        type="submit"
                        disabled={rating < 1}
                        className="min-h-10 rounded-full border border-gold/35 px-5 text-xs font-medium text-gold hover:bg-gold hover:text-navy disabled:opacity-40"
                      >
                        {isEn ? "Submit Feedback" : "ส่งความเห็น"}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
