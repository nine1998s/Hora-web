"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Send } from "lucide-react";

export function ContactForm() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // honeypot

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [serverError, setServerError] = useState("");

  function validateField(name: string, value: string): string | null {
    if (name === "full_name" && value.trim().length < 2) return "กรุณาระบุชื่อของคุณ";
    if (name === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) {
      return "กรุณาระบุอีเมลให้ถูกต้อง";
    }
    if (name === "subject" && value.trim().length < 2) return "กรุณาระบุหัวข้อที่ต้องการติดต่อ";
    if (name === "message" && value.trim().length < 10) {
      return "กรุณาระบุรายละเอียดอย่างน้อย 10 ตัวอักษร";
    }
    return null;
  }

  function handleBlur(name: string, value: string) {
    if (!value) return;
    const err = validateField(name, value);
    if (err) setErrors((p) => ({ ...p, [name]: err }));
  }

  function clearErr(name: string) {
    setErrors((p) => {
      if (!p[name]) return p;
      const next = { ...p };
      delete next[name];
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    for (const [k, v] of [
      ["full_name", fullName],
      ["email", email],
      ["subject", subject],
      ["message", message],
    ] as const) {
      const err = validateField(k, v);
      if (err) next[k] = err;
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setStatus("submitting");
    setServerError("");

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          subject: subject.trim(),
          message: message.trim(),
          website,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.fieldErrors) setErrors(data.fieldErrors);
        throw new Error(data.error || "ไม่สามารถส่งข้อความได้");
      }
      setStatus("success");
      setFullName("");
      setEmail("");
      setPhone("");
      setSubject("");
      setMessage("");
    } catch (err) {
      setStatus("error");
      setServerError(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
    }
  }

  if (status === "success") {
    return (
      <div
        role="status"
        className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-8 text-center"
      >
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-300" aria-hidden="true" />
        <h3 className="mt-4 text-xl font-semibold text-cream">ส่งข้อความเรียบร้อยแล้ว</h3>
        <p className="mt-2 text-sm text-muted">
          ขอบคุณที่ติดต่อ ARMKANGHORA (โหรทายหนู) ทีมงานจะตรวจสอบและติดต่อกลับโดยเร็วที่สุด
        </p>
        <button
          type="button"
          onClick={() => setStatus("idle")}
          className="mt-6 inline-flex min-h-11 items-center rounded-full border border-gold/40 px-6 py-2 text-sm text-gold hover:bg-gold hover:text-navy"
        >
          ส่งข้อความเพิ่มเติม
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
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

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="c-name" className="block text-sm font-medium text-cream">
            ชื่อของคุณ <span className="text-gold">*</span>
          </label>
          <input
            id="c-name"
            name="full_name"
            type="text"
            required
            autoComplete="name"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              clearErr("full_name");
            }}
            onBlur={(e) => handleBlur("full_name", e.target.value)}
            aria-invalid={Boolean(errors.full_name)}
            className="mt-1.5 min-h-12 w-full rounded-xl border border-gold/25 bg-navy px-4 text-cream"
          />
          {errors.full_name && <p className="mt-1 text-xs text-rose-300">{errors.full_name}</p>}
        </div>

        <div>
          <label htmlFor="c-email" className="block text-sm font-medium text-cream">
            อีเมล <span className="text-gold">*</span>
          </label>
          <input
            id="c-email"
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
              clearErr("email");
            }}
            onBlur={(e) => handleBlur("email", e.target.value)}
            aria-invalid={Boolean(errors.email)}
            className="mt-1.5 min-h-12 w-full rounded-xl border border-gold/25 bg-navy px-4 text-cream"
          />
          {errors.email && <p className="mt-1 text-xs text-rose-300">{errors.email}</p>}
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="c-phone" className="block text-sm font-medium text-cream">
            เบอร์โทรศัพท์ <span className="text-xs text-muted">(ไม่บังคับ)</span>
          </label>
          <input
            id="c-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="mt-1.5 min-h-12 w-full rounded-xl border border-gold/25 bg-navy px-4 text-cream"
          />
        </div>
        <div>
          <label htmlFor="c-subject" className="block text-sm font-medium text-cream">
            หัวข้อ <span className="text-gold">*</span>
          </label>
          <input
            id="c-subject"
            name="subject"
            type="text"
            required
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value);
              clearErr("subject");
            }}
            onBlur={(e) => handleBlur("subject", e.target.value)}
            aria-invalid={Boolean(errors.subject)}
            className="mt-1.5 min-h-12 w-full rounded-xl border border-gold/25 bg-navy px-4 text-cream"
          />
          {errors.subject && <p className="mt-1 text-xs text-rose-300">{errors.subject}</p>}
        </div>
      </div>

      <div>
        <label htmlFor="c-message" className="block text-sm font-medium text-cream">
          ข้อความ <span className="text-gold">*</span>
        </label>
        <textarea
          id="c-message"
          name="message"
          rows={5}
          required
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            clearErr("message");
          }}
          onBlur={(e) => handleBlur("message", e.target.value)}
          aria-invalid={Boolean(errors.message)}
          className="mt-1.5 w-full rounded-xl border border-gold/25 bg-navy p-4 text-cream"
        />
        {errors.message && <p className="mt-1 text-xs text-rose-300">{errors.message}</p>}
      </div>

      {status === "error" && serverError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 p-3.5 text-sm text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={status === "submitting"}
        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-gold px-8 py-3 text-sm font-semibold text-navy transition-colors hover:bg-gold-light disabled:opacity-60"
      >
        {status === "submitting" ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            กำลังส่งข้อความ...
          </>
        ) : (
          <>
            <Send className="h-4 w-4" aria-hidden="true" />
            ส่งข้อความติดต่อ
          </>
        )}
      </button>
    </form>
  );
}
