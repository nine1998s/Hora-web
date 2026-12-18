"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Eye, EyeOff, Loader2, Lock, UserPlus } from "lucide-react";
import { getDictionary, localePath, type Locale } from "@/lib/i18n";

export function CustomerAuthForm({ locale = "th" }: { locale?: Locale }) {
  const router = useRouter();
  const dict = getDictionary(locale);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email, password }
          : { full_name: fullName, email, password, preferred_locale: locale, consent };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Authentication failed");
      router.push(localePath(locale, "/account"));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md rounded-3xl border border-gold/25 bg-deep-blue p-8 shadow-2xl">
      <div className="grid grid-cols-2 gap-2 rounded-full border border-gold/20 bg-navy p-1">
        <button
          type="button"
          onClick={() => { setMode("login"); setError(null); }}
          className={`min-h-10 rounded-full text-xs font-semibold transition-colors ${
            mode === "login" ? "bg-gold text-navy" : "text-muted hover:text-cream"
          }`}
        >
          {dict.portal.loginTitle}
        </button>
        <button
          type="button"
          onClick={() => { setMode("register"); setError(null); }}
          className={`min-h-10 rounded-full text-xs font-semibold transition-colors ${
            mode === "register" ? "bg-gold text-navy" : "text-muted hover:text-cream"
          }`}
        >
          {dict.portal.registerTitle}
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        {mode === "register" && (
          <div>
            <label htmlFor="auth-name" className="block text-sm font-medium text-cream">
              {locale === "en" ? "Full Name" : "ชื่อ-นามสกุล หรือชื่อเรียก"}
            </label>
            <input
              id="auth-name"
              type="text"
              required
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1.5 min-h-12 w-full rounded-xl border border-gold/25 bg-navy px-4 text-cream"
            />
          </div>
        )}

        <div>
          <label htmlFor="auth-email" className="block text-sm font-medium text-cream">
            {locale === "en" ? "Email" : "อีเมล"}
          </label>
          <input
            id="auth-email"
            type="email"
            required
            autoComplete="email"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1.5 min-h-12 w-full rounded-xl border border-gold/25 bg-navy px-4 text-cream"
          />
        </div>

        <div>
          <label htmlFor="auth-pw" className="block text-sm font-medium text-cream">
            {locale === "en" ? "Password" : "รหัสผ่าน"}
          </label>
          <div className="relative mt-1.5">
            <input
              id="auth-pw"
              type={showPw ? "text" : "password"}
              required
              minLength={mode === "register" ? 8 : 1}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="min-h-12 w-full rounded-xl border border-gold/25 bg-navy pr-12 pl-4 text-cream"
            />
            <button
              type="button"
              aria-pressed={showPw}
              aria-label={showPw ? "Hide password" : "Show password"}
              onClick={() => setShowPw((p) => !p)}
              className="absolute top-1/2 right-2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:text-gold"
            >
              {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {mode === "register" && (
            <p className="mt-1 text-xs text-muted">
              {locale === "en" ? "At least 8 characters." : "อย่างน้อย 8 ตัวอักษร"}
            </p>
          )}
        </div>

        {mode === "register" && (
          <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-muted">
            <input
              type="checkbox"
              required
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#D6B66C]"
            />
            <span>
              {locale === "en" ? "I accept the " : "ข้าพเจ้ายอมรับ "}
              <Link href={localePath(locale, "/privacy")} className="text-gold underline">
                {dict.footer.privacy}
              </Link>
            </span>
          </label>
        )}

        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-xs text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-gold px-6 py-3 text-sm font-semibold text-navy hover:bg-gold-light disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : mode === "login" ? (
            <Lock className="h-4 w-4" />
          ) : (
            <UserPlus className="h-4 w-4" />
          )}
          {mode === "login" ? dict.portal.loginTitle : dict.portal.registerTitle}
        </button>
      </form>
    </div>
  );
}
