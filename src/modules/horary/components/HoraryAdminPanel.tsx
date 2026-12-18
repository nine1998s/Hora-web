"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, RefreshCw, Save, Star } from "lucide-react";
import type { HoraryMethodVersion, HoraryTrialSettings } from "../types";

interface AdminHoraryOverview {
  settings: HoraryTrialSettings;
  method_versions: HoraryMethodVersion[];
  stats: {
    total_calculations: number;
    completed_count: number;
    error_count: number;
    unique_trial_users: number;
    avg_duration_ms: number;
    feedback_count: number;
    avg_rating: number | null;
  };
  recent_records: Array<{
    id: string;
    status: string;
    error_message: string | null;
    duration_ms: number;
    locale: string;
    category: string | null;
    method_version: string;
    is_placeholder: boolean;
    question_preview: string | null;
    created_at: string;
  }>;
  feedback: Array<{
    id: string;
    calculation_id: string;
    rating: number;
    comment: string | null;
    created_at: string;
  }>;
}

export function HoraryAdminPanel() {
  const [data, setData] = useState<AdminHoraryOverview | null>(null);
  const [form, setForm] = useState<HoraryTrialSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function fetchOverview() {
    const res = await fetch("/api/admin/horary");
    if (!res.ok) return null;
    return (await res.json()) as AdminHoraryOverview;
  }

  async function load() {
    setLoading(true);
    try {
      const json = await fetchOverview();
      if (json) {
        setData(json);
        setForm(json.settings);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/horary")
      .then((r) => (r.ok ? r.json() : null))
      .then((json: AdminHoraryOverview | null) => {
        if (active && json) {
          setData(json);
          setForm(json.settings);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setSaved(false);
    const res = await fetch("/api/admin/horary", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);
    if (res.ok) {
      setSaved(true);
      await load();
      setTimeout(() => setSaved(false), 3000);
    }
  }

  if (loading || !data || !form) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-gold/15 bg-deep-blue p-10 text-sm text-muted">
        <Loader2 className="h-4 w-4 animate-spin text-gold" />
        กำลังโหลดข้อมูล Horary Management...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted">
          จัดการสิทธิ์ทดลองฟรี เวอร์ชันตำรา ข้อความ Placeholder และตรวจสอบข้อเสนอแนะของผู้ใช้
        </p>
        <button
          type="button"
          onClick={load}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-gold/25 px-3.5 text-xs text-cream hover:border-gold hover:text-gold"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          รีเฟรช
        </button>
      </div>

      {/* KPIs */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: "คำนวณทั้งหมด", value: data.stats.total_calculations },
          { label: "ผู้ใช้ทดลอง", value: data.stats.unique_trial_users },
          { label: "ข้อผิดพลาด", value: data.stats.error_count },
          { label: "เวลาเฉลี่ย (ms)", value: `${data.stats.avg_duration_ms} ms` },
          { label: "คะแนนเฉลี่ย", value: data.stats.avg_rating ? `${data.stats.avg_rating} / 5` : "-" },
        ].map((k) => (
          <div key={k.label} className="rounded-2xl border border-gold/15 bg-deep-blue p-4">
            <p className="text-xs text-muted">{k.label}</p>
            <p className="mt-1.5 text-2xl font-semibold text-gold">{k.value}</p>
          </div>
        ))}
      </div>

      {/* Trial Settings */}
      <form onSubmit={save} className="space-y-4 rounded-2xl border border-gold/20 bg-deep-blue p-6">
        <h2 className="text-base font-semibold text-cream">ตั้งค่าระบบทดลองฟรี (Trial Settings)</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="flex items-center gap-2 text-xs text-cream">
            <input
              type="checkbox"
              checked={form.trial_enabled}
              onChange={(e) => setForm({ ...form, trial_enabled: e.target.checked })}
              className="h-4 w-4 accent-[#D6B66C]"
            />
            เปิดใช้งานทดลองฟรี (trial_enabled)
          </label>
          <label className="flex items-center gap-2 text-xs text-cream">
            <input
              type="checkbox"
              checked={form.guest_trial_enabled}
              onChange={(e) => setForm({ ...form, guest_trial_enabled: e.target.checked })}
              className="h-4 w-4 accent-[#D6B66C]"
            />
            อนุญาตผู้เยี่ยมชม (guest_trial_enabled)
          </label>
          <div>
            <label className="text-xs text-muted">สิทธิ์ต่อผู้ใช้ (ครั้ง)</label>
            <input
              type="number"
              min={0}
              max={100}
              value={form.trial_limit_per_user}
              onChange={(e) => setForm({ ...form, trial_limit_per_user: Number(e.target.value) })}
              className="mt-1 min-h-10 w-full rounded-lg border border-gold/25 bg-navy px-3 text-sm text-cream"
            />
          </div>
          <div>
            <label className="text-xs text-muted">โควตารายวันทั้งระบบ</label>
            <input
              type="number"
              min={1}
              max={10000}
              value={form.daily_rate_limit}
              onChange={(e) => setForm({ ...form, daily_rate_limit: Number(e.target.value) })}
              className="mt-1 min-h-10 w-full rounded-lg border border-gold/25 bg-navy px-3 text-sm text-cream"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="text-xs text-muted">ปุ่ม CTA (ไทย)</label>
            <input
              value={form.cta_label_th}
              onChange={(e) => setForm({ ...form, cta_label_th: e.target.value })}
              className="mt-1 min-h-10 w-full rounded-lg border border-gold/25 bg-navy px-3 text-sm text-cream"
            />
          </div>
          <div>
            <label className="text-xs text-muted">CTA Button (EN)</label>
            <input
              value={form.cta_label_en}
              onChange={(e) => setForm({ ...form, cta_label_en: e.target.value })}
              className="mt-1 min-h-10 w-full rounded-lg border border-gold/25 bg-navy px-3 text-sm text-cream"
            />
          </div>
        </div>

        <div>
          <label className="text-xs text-muted">ข้อความ Placeholder Template (TH)</label>
          <textarea
            rows={2}
            value={form.placeholder_template_th}
            onChange={(e) => setForm({ ...form, placeholder_template_th: e.target.value })}
            className="mt-1 w-full rounded-lg border border-gold/25 bg-navy p-3 text-xs text-cream"
          />
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-gold px-5 text-xs font-semibold text-navy hover:bg-gold-light"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? "กำลังบันทึก..." : "บันทึกการตั้งค่า"}
          </button>
          {saved && (
            <span className="inline-flex items-center gap-1 text-xs text-emerald-300">
              <CheckCircle2 className="h-4 w-4" /> บันทึกแล้ว
            </span>
          )}
        </div>
      </form>

      {/* Method Versions */}
      <div className="rounded-2xl border border-gold/15 bg-deep-blue p-6">
        <h2 className="text-base font-semibold text-cream">เวอร์ชันตำราคำนวณ (Method Versions)</h2>
        <ul className="mt-3 space-y-2 text-xs">
          {data.method_versions.map((v) => (
            <li key={v.id} className="rounded-xl bg-navy/60 p-4">
              <p className="font-mono font-semibold text-gold">
                {v.version} {v.is_active ? "(ACTIVE)" : ""} · {v.rules_verified ? "Verified" : "Unverified Placeholder"}
              </p>
              <p className="mt-1 text-cream">{v.name_th}</p>
              <p className="mt-0.5 text-muted">{v.description}</p>
            </li>
          ))}
        </ul>
      </div>

      {/* Recent Requests & Feedback */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-gold/15 bg-deep-blue p-6">
          <h2 className="text-base font-semibold text-cream">คำขอคำนวณล่าสุด ({data.recent_records.length})</h2>
          <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto text-xs">
            {data.recent_records.map((r) => (
              <li key={r.id} className="rounded-lg bg-navy/60 p-3">
                <p className="font-mono text-gold">
                  {r.id} · {r.status} · {r.duration_ms}ms · {r.locale.toUpperCase()}
                </p>
                <p className="mt-1 text-cream">{r.question_preview || r.error_message || "-"}</p>
              </li>
            ))}
            {data.recent_records.length === 0 && <li className="text-muted">ยังไม่มีรายการ</li>}
          </ul>
        </div>

        <div className="rounded-2xl border border-gold/15 bg-deep-blue p-6">
          <h2 className="text-base font-semibold text-cream">ข้อเสนอแนะจากผู้ใช้ ({data.feedback.length})</h2>
          <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto text-xs">
            {data.feedback.map((f) => (
              <li key={f.id} className="rounded-lg bg-navy/60 p-3">
                <p className="flex items-center gap-1 text-gold">
                  <Star className="h-3.5 w-3.5 fill-gold" /> {f.rating} / 5
                </p>
                {f.comment && <p className="mt-1 text-cream">{f.comment}</p>}
              </li>
            ))}
            {data.feedback.length === 0 && <li className="text-muted">ยังไม่มีข้อเสนอแนะ</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}
