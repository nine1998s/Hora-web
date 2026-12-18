"use client";

import { useState } from "react";
import { CheckCircle2, Download, Loader2, Save, Trash2 } from "lucide-react";
import type { CustomerProfile, Locale } from "@/types";
import { getDictionary } from "@/lib/i18n";

export function CustomerProfileForm({
  locale,
  initialProfile,
  userEmail,
}: {
  locale: Locale;
  initialProfile: CustomerProfile | null;
  userEmail: string;
}) {
  const dict = getDictionary(locale);
  const [fullName, setFullName] = useState(initialProfile?.full_name || "");
  const [phone, setPhone] = useState(initialProfile?.phone || "");
  const [lineId, setLineId] = useState(initialProfile?.line_id || "");
  const [preferredContact, setPreferredContact] = useState<"line" | "email" | "phone">(
    initialProfile?.preferred_contact || "line"
  );
  const [birthDate, setBirthDate] = useState(initialProfile?.birth_date || "");
  const [birthTime, setBirthTime] = useState(initialProfile?.birth_time || "");
  const [unknown, setUnknown] = useState(initialProfile?.birth_time_unknown || false);
  const [birthplace, setBirthplace] = useState(initialProfile?.birthplace || "");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [deletionRequested, setDeletionRequested] = useState(Boolean(initialProfile?.deletion_requested_at));

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    const res = await fetch("/api/account/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        full_name: fullName,
        phone,
        line_id: lineId,
        preferred_contact: preferredContact,
        birth_date: birthDate || null,
        birth_time: unknown ? null : birthTime || null,
        birth_time_unknown: unknown,
        birthplace,
      }),
    });
    setSaving(false);
    if (res.ok) {
      setSavedMsg(locale === "en" ? "Profile saved successfully." : "บันทึกข้อมูลเรียบร้อยแล้ว");
    }
  }

  async function handleDeletion() {
    if (!confirm(locale === "en" ? "Submit account deletion request per PDPA?" : "ยืนยันส่งคำขอลบบัญชีและข้อมูลส่วนบุคคลตาม PDPA?")) {
      return;
    }
    const res = await fetch("/api/account/delete-request", { method: "POST" });
    if (res.ok) setDeletionRequested(true);
  }

  return (
    <div className="space-y-8">
      <form onSubmit={handleSave} className="space-y-5 rounded-2xl border border-gold/20 bg-deep-blue p-6 sm:p-8">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="p-name" className="block text-xs text-muted">
              {locale === "en" ? "Full Name" : "ชื่อ-นามสกุล"}
            </label>
            <input
              id="p-name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-xl border border-gold/25 bg-navy px-3 text-sm text-cream"
            />
          </div>
          <div>
            <label className="block text-xs text-muted">Email</label>
            <input
              disabled
              value={userEmail}
              className="mt-1 min-h-11 w-full rounded-xl border border-gold/15 bg-navy/50 px-3 text-sm text-muted"
            />
          </div>
          <div>
            <label htmlFor="p-line" className="block text-xs text-muted">LINE ID</label>
            <input
              id="p-line"
              value={lineId}
              onChange={(e) => setLineId(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-xl border border-gold/25 bg-navy px-3 text-sm text-cream"
            />
          </div>
          <div>
            <label htmlFor="p-phone" className="block text-xs text-muted">
              {locale === "en" ? "Phone" : "เบอร์โทรศัพท์"}
            </label>
            <input
              id="p-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-xl border border-gold/25 bg-navy px-3 text-sm text-cream"
            />
          </div>
          <div>
            <label htmlFor="p-pref" className="block text-xs text-muted">
              {locale === "en" ? "Preferred Contact" : "ช่องทางติดต่อที่สะดวก"}
            </label>
            <select
              id="p-pref"
              value={preferredContact}
              onChange={(e) => setPreferredContact(e.target.value as "line" | "email" | "phone")}
              className="mt-1 min-h-11 w-full rounded-xl border border-gold/25 bg-navy px-3 text-sm text-cream"
            >
              <option value="line">LINE</option>
              <option value="email">Email</option>
              <option value="phone">{locale === "en" ? "Phone" : "โทรศัพท์"}</option>
            </select>
          </div>
          <div>
            <label htmlFor="p-bdate" className="block text-xs text-muted">
              {locale === "en" ? "Birth Date" : "วันเดือนปีเกิด"}
            </label>
            <input
              id="p-bdate"
              type="date"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-xl border border-gold/25 bg-navy px-3 text-sm text-cream"
            />
          </div>
          <div>
            <label htmlFor="p-btime" className="block text-xs text-muted">
              {locale === "en" ? "Birth Time" : "เวลาเกิด"}
            </label>
            <input
              id="p-btime"
              type="time"
              disabled={unknown}
              value={unknown ? "" : birthTime}
              onChange={(e) => setBirthTime(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-xl border border-gold/25 bg-navy px-3 text-sm text-cream disabled:opacity-45"
            />
            <label className="mt-2 inline-flex items-center gap-2 text-xs text-muted">
              <input
                type="checkbox"
                checked={unknown}
                onChange={(e) => setUnknown(e.target.checked)}
                className="h-4 w-4 accent-[#D6B66C]"
              />
              {locale === "en" ? "Unknown birth time" : "ไม่ทราบเวลาเกิด"}
            </label>
          </div>
          <div>
            <label htmlFor="p-bplace" className="block text-xs text-muted">
              {locale === "en" ? "Birthplace (Province/City)" : "จังหวัด / สถานที่เกิด"}
            </label>
            <input
              id="p-bplace"
              value={birthplace}
              onChange={(e) => setBirthplace(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-xl border border-gold/25 bg-navy px-3 text-sm text-cream"
            />
          </div>
        </div>

        {savedMsg && (
          <p role="status" className="flex items-center gap-1.5 text-sm text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            {savedMsg}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-gold px-6 text-sm font-semibold text-navy hover:bg-gold-light"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {locale === "en" ? "Save Profile" : "บันทึกข้อมูล"}
        </button>
      </form>

      {/* PDPA Controls */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-gold/15 bg-deep-blue/70 p-6">
          <h2 className="text-sm font-semibold text-cream">{dict.portal.exportData}</h2>
          <p className="mt-1 text-xs text-muted">
            {locale === "en"
              ? "Download a JSON copy of your profile, bookings, published reports, and consent records."
              : "ดาวน์โหลดสำเนาข้อมูลโปรไฟล์ ประวัติการจอง รายงานคำพยากรณ์ และบันทึกความยินยอมเป็นไฟล์ JSON"}
          </p>
          <a
            href="/api/account/export"
            download
            className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-full border border-gold/35 px-4 text-xs font-medium text-gold hover:bg-gold hover:text-navy"
          >
            <Download className="h-3.5 w-3.5" />
            {locale === "en" ? "Download JSON" : "ดาวน์โหลด JSON"}
          </a>
        </div>

        <div className="rounded-2xl border border-rose-400/20 bg-deep-blue/70 p-6">
          <h2 className="text-sm font-semibold text-rose-200">{dict.portal.deleteRequestTitle}</h2>
          {deletionRequested ? (
            <p className="mt-2 text-xs text-amber-200">{dict.portal.deleteRequested}</p>
          ) : (
            <>
              <p className="mt-1 text-xs text-muted">
                {locale === "en"
                  ? "Request permanent deletion of your account and confidential birth records."
                  : "ส่งคำขอลบบัญชีและข้อมูลวันเวลาเกิดออกจากระบบอย่างถาวร"}
              </p>
              <button
                type="button"
                onClick={handleDeletion}
                className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-full border border-rose-400/35 px-4 text-xs font-medium text-rose-200 hover:bg-rose-500/15"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {dict.portal.deleteRequestBtn}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
