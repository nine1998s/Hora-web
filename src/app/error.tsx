"use client";

import Link from "next/link";
import { AlertCircle } from "lucide-react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-navy px-4 text-center text-cream">
      <AlertCircle className="h-10 w-10 text-gold" aria-hidden="true" />
      <h1 className="mt-4 text-2xl font-semibold">เกิดข้อผิดพลาดชั่วคราว</h1>
      <p className="mt-2 max-w-md text-sm text-muted">
        ขออภัยในความไม่สะดวก ระบบไม่สามารถแสดงหน้านี้ได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง
      </p>
      <div className="mt-6 flex gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex min-h-11 items-center rounded-full bg-gold px-6 text-sm font-semibold text-navy hover:bg-gold-light"
        >
          ลองใหม่อีกครั้ง
        </button>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center rounded-full border border-gold/30 px-6 text-sm text-cream hover:border-gold hover:text-gold"
        >
          กลับหน้าแรก
        </Link>
      </div>
    </main>
  );
}
