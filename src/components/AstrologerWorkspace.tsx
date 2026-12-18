"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Calculator, CheckCircle2, Compass, Loader2, LogOut, Save, Send } from "lucide-react";
import type { BookingWithDetails, SessionUser, StoredCalculation } from "@/types";
import { BOOKING_STATUS_LABELS, BRAND, formatThaiDate } from "@/lib/config";
import { BrandMark } from "./BrandMark";

export function AstrologerWorkspace({
  user,
  initialBookings,
}: {
  user: SessionUser;
  initialBookings: BookingWithDetails[];
}) {
  const router = useRouter();
  const [bookings, setBookings] = useState(initialBookings);
  const [selectedId, setSelectedId] = useState<string | null>(initialBookings[0]?.id ?? null);
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [interpretation, setInterpretation] = useState("");
  const [recommendations, setRecommendations] = useState("");
  const [privateNotes, setPrivateNotes] = useState("");
  const [calculations, setCalculations] = useState<StoredCalculation[]>([]);
  const [loadingWs, setLoadingWs] = useState(false);
  const [saving, setSaving] = useState(false);
  const [calculating, setCalculating] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const selected = bookings.find((b) => b.id === selectedId) ?? null;

  async function selectBooking(id: string) {
    setSelectedId(id);
    setLoadingWs(true);
    setToast(null);
    try {
      const res = await fetch(`/api/astrologer/reports?bookingId=${encodeURIComponent(id)}`);
      const json = await res.json();
      if (res.ok) {
        setCalculations(json.calculations ?? []);
        setPrivateNotes(json.consultation?.private_notes ?? "");
        setTitle(json.report?.title ?? `รายงานคำพยากรณ์ — ${json.booking?.service?.name_th || ""}`);
        setSummary(json.report?.summary ?? "");
        setInterpretation(json.report?.interpretation ?? "");
        setRecommendations(json.report?.recommendations ?? "");
      }
    } finally {
      setLoadingWs(false);
    }
  }

  async function runCalculation() {
    if (!selected) return;
    setCalculating(true);
    setToast(null);
    try {
      const res = await fetch("/api/astrology/calculate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          booking_id: selected.id,
          date: selected.birth_date,
          time: selected.birth_time_unknown ? null : selected.birth_time,
          time_unknown: selected.birth_time_unknown,
          birthplace: selected.birthplace,
        }),
      });
      const json = await res.json();
      if (res.ok && json.calculation) {
        setCalculations((prev) => [{ ...json.calculation, booking_id: selected.id, created_by: user.id }, ...prev]);
        if (!summary) setSummary(json.calculation.interpretation.summary_th);
        setToast("คำนวณภูมิทักษาและยามอัฐกาลเรียบร้อยแล้ว (บันทึกเวอร์ชันแล้ว)");
      }
    } finally {
      setCalculating(false);
    }
  }

  async function saveReport(publish: boolean) {
    if (!selected) return;
    setSaving(true);
    setToast(null);
    try {
      const res = await fetch("/api/astrologer/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          booking_id: selected.id,
          title,
          summary,
          interpretation,
          recommendations,
          private_notes: privateNotes,
          publish,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "บันทึกไม่สำเร็จ");
      setToast(publish ? "เผยแพร่รายงานไปยังพอร์ทัลลูกค้าและปิดงานเรียบร้อยแล้ว" : "บันทึกฉบับร่างเรียบร้อยแล้ว");
      const listRes = await fetch("/api/astrologer/bookings");
      if (listRes.ok) {
        const listJson = await listRes.json();
        setBookings(listJson.bookings);
      }
    } catch (err) {
      setToast(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-dvh bg-navy text-cream">
      <header className="border-b border-gold/15 bg-navy-deep px-6 py-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandMark className="h-8 w-8" />
            <div>
              <p lang="en" className="font-display-serif text-base font-semibold tracking-[0.18em] text-cream">
                {BRAND.nameEn}
              </p>
              <p className="flex items-center gap-1 text-xs text-gold">
                <Compass className="h-3 w-3" aria-hidden="true" />
                Astrologer Workspace · {user.name}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {(user.roles.includes("admin") || user.roles.includes("super_admin")) && (
              <Link href="/admin" className="rounded-full border border-gold/30 px-4 py-2 text-xs text-gold hover:bg-deep-blue">
                Admin Dashboard
              </Link>
            )}
            <Link href="/th" className="rounded-full border border-gold/25 px-4 py-2 text-xs text-cream hover:text-gold">
              หน้าเว็บไซต์
            </Link>
            <button
              type="button"
              onClick={async () => {
                await fetch("/api/auth/logout", { method: "POST" });
                router.push("/admin/login");
              }}
              className="inline-flex items-center gap-1 rounded-full border border-rose-400/25 px-3 py-2 text-xs text-rose-200"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              ออก
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-6 p-6 lg:grid-cols-12">
        {/* Assigned Bookings List */}
        <aside className="space-y-3 lg:col-span-4">
          <h1 className="text-lg font-semibold text-cream">งานที่ได้รับมอบหมาย ({bookings.length})</h1>
          {bookings.length === 0 ? (
            <div className="rounded-2xl border border-gold/15 bg-deep-blue p-8 text-center text-sm text-muted">
              ยังไม่มีรายการนัดหมายที่ได้รับมอบหมาย
            </div>
          ) : (
            bookings.map((b) => {
              const active = b.id === selectedId;
              const st = BOOKING_STATUS_LABELS[b.status];
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => selectBooking(b.id)}
                  className={`w-full rounded-2xl border p-4 text-left transition-colors ${
                    active ? "border-gold bg-deep-blue" : "border-gold/15 bg-deep-blue/50 hover:border-gold/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-gold">{b.reference_code}</span>
                    <span className={`rounded-full border px-2 py-0.5 text-[11px] ${st.tone}`}>{st.th}</span>
                  </div>
                  <p className="mt-1.5 font-semibold text-cream">{b.customer?.full_name || "-"}</p>
                  <p className="text-xs text-muted">{b.service?.name_th}</p>
                  <p className="mt-1 text-[11px] text-muted">
                    {b.appointment_date} · {b.appointment_time.slice(0, 5)} (Asia/Bangkok)
                  </p>
                </button>
              );
            })
          )}
        </aside>

        {/* Consultation & Interpretation Editor */}
        <section className="lg:col-span-8">
          {!selected ? (
            <div className="rounded-2xl border border-gold/15 bg-deep-blue p-12 text-center text-sm text-muted">
              เลือกรายการนัดหมายด้านซ้ายเพื่อเปิดพื้นที่คำปรึกษา
            </div>
          ) : loadingWs ? (
            <div className="flex items-center justify-center rounded-2xl border border-gold/15 bg-deep-blue p-16 text-sm text-muted">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-gold" /> กำลังโหลดข้อมูล...
            </div>
          ) : (
            <div className="space-y-6 rounded-2xl border border-gold/20 bg-deep-blue p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gold/15 pb-5">
                <div>
                  <p className="font-mono text-xs text-gold">{selected.reference_code}</p>
                  <h2 className="mt-1 text-xl font-semibold text-cream">{selected.customer?.full_name}</h2>
                  <p className="text-xs text-muted">
                    {selected.service?.name_th} · {formatThaiDate(selected.appointment_date)} {selected.appointment_time.slice(0, 5)} น.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={runCalculation}
                  disabled={calculating}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-gold/40 bg-navy px-4 text-xs font-medium text-gold hover:bg-gold hover:text-navy"
                >
                  {calculating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Calculator className="h-3.5 w-3.5" />}
                  รันคำนวณทักษา / ยามอัฐกาล
                </button>
              </div>

              {/* Confidential Birth Info */}
              <div className="grid gap-3 rounded-xl border border-gold/15 bg-navy/60 p-4 text-xs sm:grid-cols-3">
                <p><span className="text-muted">วันเกิด:</span> {formatThaiDate(selected.birth_date)}</p>
                <p><span className="text-muted">เวลาเกิด:</span> {selected.birth_time_unknown ? "ไม่ทราบเวลาเกิด" : `${selected.birth_time || "-"} น.`}</p>
                <p><span className="text-muted">สถานที่เกิด:</span> {selected.birthplace || "-"}</p>
                {selected.consultation_topic && (
                  <p className="sm:col-span-3"><span className="text-muted">หัวข้อคำถาม:</span> {selected.consultation_topic}</p>
                )}
              </div>

              {/* Latest calculation */}
              {calculations[0] && (
                <div className="rounded-xl border border-gold/25 bg-navy p-4 text-xs">
                  <p className="font-semibold text-gold">
                    ผลคำนวณล่าสุด (v{calculations[0].engine_version}) — Ephemeris: {calculations[0].ephemeris.status}
                  </p>
                  <p className="mt-1.5 text-cream">{calculations[0].interpretation.summary_th}</p>
                </div>
              )}

              {toast && (
                <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  {toast}
                </div>
              )}

              {/* Report Editor */}
              <div className="space-y-4">
                <div>
                  <label className="text-xs text-muted">หัวข้อรายงาน</label>
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="mt-1 min-h-11 w-full rounded-xl border border-gold/25 bg-navy px-3 text-sm text-cream"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted">สรุปภาพรวม (แสดงให้ลูกค้าเห็นเมื่อเผยแพร่)</label>
                  <textarea
                    rows={3}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-gold/25 bg-navy p-3 text-sm text-cream"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted">คำพยากรณ์และการตีความโดยละเอียด</label>
                  <textarea
                    rows={6}
                    value={interpretation}
                    onChange={(e) => setInterpretation(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-gold/25 bg-navy p-3 text-sm text-cream"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted">ข้อแนะนำเพิ่มเติม (ไม่บังคับ)</label>
                  <textarea
                    rows={2}
                    value={recommendations}
                    onChange={(e) => setRecommendations(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-gold/25 bg-navy p-3 text-sm text-cream"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted">บันทึกส่วนตัวนักพยากรณ์ (ไม่แสดงให้ลูกค้าเห็น)</label>
                  <textarea
                    rows={2}
                    value={privateNotes}
                    onChange={(e) => setPrivateNotes(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-gold/15 bg-navy/60 p-3 text-sm text-cream"
                  />
                </div>
                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => saveReport(false)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full border border-gold/35 px-6 text-xs font-medium text-gold hover:bg-navy"
                  >
                    <Save className="h-4 w-4" />
                    บันทึกฉบับร่าง
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => saveReport(true)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full bg-gold px-6 text-xs font-semibold text-navy hover:bg-gold-light"
                  >
                    <Send className="h-4 w-4" />
                    เผยแพร่รายงานให้ลูกค้า & ปิดงาน
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
