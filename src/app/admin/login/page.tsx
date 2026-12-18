import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BrandMark } from "@/components/BrandMark";
import { AdminLoginForm } from "@/components/AdminLoginForm";
import { getAdminSession, isLocalAdminConfigured } from "@/lib/auth";
import { BRAND, isSupabaseConfigured } from "@/lib/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "เข้าสู่ระบบผู้ดูแล",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  const session = await getAdminSession();
  if (session) redirect("/admin");

  const configured = isSupabaseConfigured() || isLocalAdminConfigured();

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-navy px-4 py-16">
      <div className="w-full max-w-md rounded-3xl border border-gold/25 bg-deep-blue p-8 shadow-2xl sm:p-10">
        <div className="flex flex-col items-center text-center">
          <BrandMark className="h-12 w-12" />
          <p lang="en" className="font-display-serif mt-4 text-xl font-semibold tracking-[0.2em] text-cream">
            {BRAND.nameEn}
          </p>
          <h1 className="mt-1 text-lg font-medium text-gold">ระบบจัดการผู้ดูแล ({BRAND.nameTh})</h1>
          <p className="mt-2 text-xs text-muted">
            พื้นที่ปลอดภัยสำหรับจัดการนัดหมาย ข้อมูลลูกค้า และเนื้อหาเว็บไซต์
          </p>
        </div>

        <div className="mt-8">
          <AdminLoginForm configured={configured} />
        </div>

        <div className="mt-6 text-center">
          <Link href="/" className="text-xs text-muted hover:text-gold">
            ← กลับสู่หน้าเว็บไซต์หลัก
          </Link>
        </div>
      </div>
    </main>
  );
}
