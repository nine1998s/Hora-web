import { BrandMark } from "@/components/BrandMark";

export default function Loading() {
  return (
    <div
      className="flex min-h-dvh flex-col items-center justify-center bg-navy text-muted"
      role="status"
      aria-live="polite"
    >
      <BrandMark className="h-12 w-12 animate-orbit-slow" />
      <p className="mt-4 text-xs tracking-[0.2em] text-gold uppercase">กำลังโหลด...</p>
    </div>
  );
}
