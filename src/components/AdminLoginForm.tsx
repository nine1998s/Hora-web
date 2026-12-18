"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Eye, EyeOff, Loader2, Lock } from "lucide-react";

export function AdminLoginForm({ configured }: { configured: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "เข้าสู่ระบบไม่สำเร็จ");
      router.push("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {!configured && (
        <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-200">
          <p className="font-semibold">ยังไม่ได้ตั้งค่าบัญชีผู้ดูแลระบบ</p>
          <p className="mt-1">
            กรุณาคัดลอก <code>.env.example</code> เป็น <code>.env.local</code> แล้วกำหนด{" "}
            <code>ADMIN_EMAIL</code> และ <code>ADMIN_PASSWORD_HASH</code> (หรือเชื่อมต่อ Supabase Auth) จากนั้นรีสตาร์ทเซิร์ฟเวอร์
          </p>
        </div>
      )}

      <div>
        <label htmlFor="admin-email" className="block text-sm font-medium text-cream">
          อีเมลผู้ดูแลระบบ
        </label>
        <input
          id="admin-email"
          name="email"
          type="email"
          required
          autoComplete="username"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1.5 min-h-12 w-full rounded-xl border border-gold/25 bg-navy px-4 text-cream"
        />
      </div>

      <div>
        <label htmlFor="admin-password" className="block text-sm font-medium text-cream">
          รหัสผ่าน
        </label>
        <div className="relative mt-1.5">
          <input
            id="admin-password"
            name="password"
            type={showPassword ? "text" : "password"}
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="min-h-12 w-full rounded-xl border border-gold/25 bg-navy pr-12 pl-4 text-cream"
          />
          <button
            type="button"
            aria-pressed={showPassword}
            aria-label={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
            onClick={() => setShowPassword((p) => !p)}
            className="absolute top-1/2 right-2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:text-gold"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 p-3.5 text-xs text-rose-200 sm:text-sm"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-gold px-6 py-3 text-sm font-semibold text-navy transition-colors hover:bg-gold-light disabled:opacity-60"
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            กำลังตรวจสอบ...
          </>
        ) : (
          <>
            <Lock className="h-4 w-4" aria-hidden="true" />
            เข้าสู่ระบบผู้ดูแล
          </>
        )}
      </button>
    </form>
  );
}
