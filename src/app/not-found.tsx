import Link from "next/link";
import { PublicShell } from "@/components/PublicShell";
import { BrandMark } from "@/components/BrandMark";

export default function NotFound() {
  return (
    <PublicShell>
      <section className="flex min-h-[75dvh] flex-col items-center justify-center bg-navy px-4 py-32 text-center">
        <BrandMark className="h-14 w-14 opacity-80" />
        <p lang="en" className="font-display-serif mt-6 text-6xl font-semibold text-gold">
          404
        </p>
        <h1 className="mt-3 text-2xl font-semibold text-cream sm:text-3xl">
          ไม่พบหน้าที่คุณกำลังค้นหา
        </h1>
        <p className="mt-3 max-w-md text-sm text-muted">
          หน้านี้อาจถูกย้ายหรือไม่มีอยู่ในระบบแล้ว กรุณากลับไปยังหน้าแรกเพื่อสำรวจบริการและบทความของเรา
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex min-h-12 items-center rounded-full bg-gold px-7 py-3 text-sm font-semibold text-navy transition-colors hover:bg-gold-light"
        >
          กลับสู่หน้าแรก
        </Link>
      </section>
    </PublicShell>
  );
}
