"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Compass,
  Eye,
  EyeOff,
  FileText,
  LayoutDashboard,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  Save,
  Shield,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import type {
  ArticleWithCategory,
  AstrologerProfile,
  AuditLog,
  AvailabilityRule,
  BookingStatus,
  BookingWithDetails,
  Category,
  ContactMessage,
  CustomerProfile,
  NotificationRecord,
  PaymentRecord,
  RoleName,
  Service,
  SessionUser,
  SiteContent,
  Testimonial,
  UserAccount,
} from "@/types";
import {
  ALL_BOOKING_STATUSES,
  BOOKING_STATUS_LABELS,
  BRAND,
  THAI_DAYS,
  formatPrice,
  formatThaiDate,
  getCategoryLabel,
} from "@/lib/config";
import { BrandMark } from "./BrandMark";
import { HoraryAdminPanel } from "@/modules/horary/components/HoraryAdminPanel";

type TabKey =
  | "overview"
  | "bookings"
  | "customers"
  | "services"
  | "calendar"
  | "articles"
  | "horary"
  | "users"
  | "reports"
  | "content";

interface AdminAnalytics {
  paidRevenueThb: number;
  sandboxPaidThb: number;
  byStatus: Record<string, number>;
  byService: Record<string, number>;
  auditLogs: AuditLog[];
  notifications: NotificationRecord[];
  payments: PaymentRecord[];
}

interface AdminDashboardProps {
  session: SessionUser;
  integrations: {
    supabaseConfigured: boolean;
    lineConfigured: boolean;
    paymentLive: boolean;
    emailLive: boolean;
  };
  initialData: {
    bookings: BookingWithDetails[];
    customers: CustomerProfile[];
    services: Service[];
    availability: AvailabilityRule[];
    articles: ArticleWithCategory[];
    categories: Category[];
    testimonials: Testimonial[];
    messages: ContactMessage[];
    siteContent: SiteContent;
    astrologers: AstrologerProfile[];
    users: Array<Omit<UserAccount, "password_hash">>;
    analytics: AdminAnalytics;
  };
}

const TABS: Array<{ key: TabKey; label: string; icon: typeof LayoutDashboard }> = [
  { key: "overview", label: "ภาพรวม", icon: LayoutDashboard },
  { key: "bookings", label: "การจองคิว", icon: Calendar },
  { key: "customers", label: "ข้อมูลลูกค้า", icon: Users },
  { key: "services", label: "จัดการบริการ", icon: Sparkles },
  { key: "calendar", label: "ตารางเวลาว่าง", icon: CalendarClock },
  { key: "articles", label: "บทความ", icon: BookOpen },
  { key: "horary", label: "ดวงยาม (Horary)", icon: Compass },
  { key: "users", label: "ผู้ใช้และสิทธิ์", icon: Shield },
  { key: "reports", label: "รายงาน & Audit", icon: BarChart3 },
  { key: "content", label: "เนื้อหาและรีวิว", icon: FileText },
];

export function AdminDashboard({ session, integrations, initialData }: AdminDashboardProps) {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("overview");
  const [data, setData] = useState(initialData);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<string>("");
  const [expandedBookingId, setExpandedBookingId] = useState<string | null>(null);
  const [revealedCustomerIds, setRevealedCustomerIds] = useState<Set<string>>(new Set());

  const [siteForm, setSiteForm] = useState<SiteContent>(initialData.siteContent);
  const [savingContent, setSavingContent] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);

  const [blockDate, setBlockDate] = useState("");
  const [blockNote, setBlockNote] = useState("วันหยุดพิเศษ");

  const [showNewArticle, setShowNewArticle] = useState(false);
  const [artTitle, setArtTitle] = useState("");
  const [artTitleEn, setArtTitleEn] = useState("");
  const [artSlug, setArtSlug] = useState("");
  const [artExcerpt, setArtExcerpt] = useState("");
  const [artContent, setArtContent] = useState("");
  const [artCatId, setArtCatId] = useState(initialData.categories[0]?.id || "");

  const [tstName, setTstName] = useState("");
  const [tstService, setTstService] = useState("");
  const [tstQuote, setTstQuote] = useState("");

  function notify(type: "ok" | "err", text: string) {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  }

  async function refreshAll() {
    setRefreshing(true);
    try {
      const res = await fetch("/api/admin/overview");
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setData({
        bookings: json.bookings,
        customers: json.customers,
        services: json.services,
        availability: json.availability,
        articles: json.articles,
        categories: json.categories,
        testimonials: json.testimonials,
        messages: json.messages,
        siteContent: json.siteContent,
        astrologers: json.astrologers,
        users: json.users,
        analytics: json.analytics,
      });
      setSiteForm(json.siteContent);
    } catch {
      notify("err", "รีเฟรชข้อมูลไม่สำเร็จ");
    } finally {
      setRefreshing(false);
    }
  }

  async function updateBooking(id: string, patch: { status?: BookingStatus; astrologer_id?: string | null }) {
    const res = await fetch(`/api/admin/bookings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      notify("ok", "อัปเดตการจองเรียบร้อยแล้ว");
      await refreshAll();
    } else {
      notify("err", "อัปเดตไม่สำเร็จ");
    }
  }

  async function updateRoles(userId: string, role: RoleName) {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: userId, roles: [role] }),
    });
    if (res.ok) {
      notify("ok", "อัปเดตสิทธิ์ผู้ใช้แล้ว");
      await refreshAll();
    } else {
      notify("err", "อัปเดตสิทธิ์ไม่สำเร็จ");
    }
  }

  async function saveService(srv: Service) {
    const res = await fetch("/api/admin/services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(srv),
    });
    if (res.ok) {
      setEditingService(null);
      notify("ok", "บันทึกบริการแล้ว");
      await refreshAll();
    }
  }

  async function addBlockedDate(e: React.FormEvent) {
    e.preventDefault();
    if (!blockDate) return;
    const res = await fetch("/api/admin/availability", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        day_of_week: null,
        specific_date: blockDate,
        start_time: "00:00",
        end_time: "23:59",
        slot_interval_minutes: 60,
        is_available: false,
        note: blockNote,
      }),
    });
    if (res.ok) {
      setBlockDate("");
      notify("ok", "เพิ่มวันปิดรับคิวแล้ว");
      await refreshAll();
    }
  }

  async function createArticle(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/articles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: artTitle,
        title_en: artTitleEn || undefined,
        slug: artSlug,
        excerpt: artExcerpt,
        content: artContent,
        category_id: artCatId || null,
        is_published: true,
        reading_time_minutes: 5,
      }),
    });
    if (res.ok) {
      setShowNewArticle(false);
      setArtTitle("");
      setArtTitleEn("");
      setArtSlug("");
      setArtExcerpt("");
      setArtContent("");
      notify("ok", "สร้างบทความแล้ว");
      await refreshAll();
    }
  }

  const filteredBookings = data.bookings.filter((b) => {
    const matchStatus = statusFilter === "all" || b.status === statusFilter;
    const matchDate = !dateFilter || b.appointment_date === dateFilter;
    return matchStatus && matchDate;
  });

  const pendingCount = data.bookings.filter((b) => b.status === "pending").length;
  const completedCount = data.bookings.filter((b) => b.status === "completed").length;

  return (
    <div className="min-h-dvh bg-navy text-cream lg:flex">
      <aside className="border-b border-gold/15 bg-navy-deep lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-b-0">
        <div className="px-5 py-5">
          <Link href="/th" className="inline-flex items-center gap-2.5">
            <BrandMark className="h-8 w-8" />
            <div className="leading-none">
              <p lang="en" className="font-display-serif text-base font-semibold tracking-[0.18em] text-cream">
                {BRAND.nameEn}
              </p>
              <p className="mt-0.5 text-[11px] text-gold">Admin Platform</p>
            </div>
          </Link>
        </div>

        <nav aria-label="Admin menu" className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:overflow-visible">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => setTab(t.key)}
                className={`flex min-h-11 shrink-0 items-center gap-2.5 rounded-xl px-3.5 text-sm font-medium transition-colors ${
                  active ? "bg-gold text-navy" : "text-muted hover:bg-deep-blue hover:text-cream"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {t.label}
              </button>
            );
          })}
        </nav>

        <div className="hidden border-t border-gold/15 p-4 lg:block">
          <p className="truncate text-xs font-medium text-cream">{session.name}</p>
          <p className="truncate text-[11px] text-gold">{session.roles.join(", ")}</p>
          <button
            type="button"
            onClick={async () => {
              await fetch("/api/auth/logout", { method: "POST" });
              router.push("/admin/login");
            }}
            className="mt-3 flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-gold/25 text-xs text-muted hover:border-rose-400/50 hover:text-rose-200"
          >
            <LogOut className="h-3.5 w-3.5" />
            ออกจากระบบ
          </button>
        </div>
      </aside>

      <main className="flex-1 p-4 sm:p-6 lg:p-10">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-gold/15 pb-5">
          <div>
            <h1 className="text-2xl font-semibold text-cream">{TABS.find((t) => t.key === tab)?.label}</h1>
            <p className="mt-1 text-xs text-muted">
              DB: <span className={integrations.supabaseConfigured ? "text-emerald-300" : "text-amber-300"}>{integrations.supabaseConfigured ? "Supabase" : "Local JSON"}</span>
              {" · "}Payment: <span className={integrations.paymentLive ? "text-emerald-300" : "text-amber-300"}>{integrations.paymentLive ? "Live" : "Sandbox"}</span>
              {" · "}Email: <span className={integrations.emailLive ? "text-emerald-300" : "text-amber-300"}>{integrations.emailLive ? "Live" : "Mock"}</span>
              {" · "}LINE: <span className={integrations.lineConfigured ? "text-emerald-300" : "text-muted"}>{integrations.lineConfigured ? "Configured" : "Pending"}</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/astrologer" className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-gold/30 px-4 text-xs text-gold hover:bg-deep-blue">
              <Compass className="h-3.5 w-3.5" />
              Astrologer Workspace
            </Link>
            <button type="button" onClick={refreshAll} disabled={refreshing} className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-gold/25 px-4 text-xs text-cream hover:border-gold hover:text-gold">
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
              รีเฟรช
            </button>
          </div>
        </div>

        {toast && (
          <div role="status" className={`mb-6 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${toast.type === "ok" ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-200" : "border-rose-400/35 bg-rose-500/15 text-rose-200"}`}>
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {toast.text}
          </div>
        )}

        {/* OVERVIEW */}
        {tab === "overview" && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {[
              { label: "ลูกค้าทั้งหมด", value: data.customers.length, tone: "text-cream" },
              { label: "คำขอใหม่ (Pending)", value: pendingCount, tone: "text-amber-300" },
              { label: "นัดหมายทั้งหมด", value: data.bookings.length, tone: "text-gold" },
              { label: "เสร็จสิ้นแล้ว", value: completedCount, tone: "text-emerald-300" },
              { label: "รายได้ยืนยัน (Live)", value: `฿${data.analytics.paidRevenueThb.toLocaleString()}`, tone: "text-sky-300" },
            ].map((kpi) => (
              <div key={kpi.label} className="rounded-2xl border border-gold/15 bg-deep-blue p-5">
                <p className="text-xs text-muted">{kpi.label}</p>
                <p className={`mt-2 text-2xl font-semibold ${kpi.tone}`}>{kpi.value}</p>
              </div>
            ))}
          </div>
        )}

        {/* BOOKINGS */}
        {tab === "bookings" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => setStatusFilter("all")} className={`min-h-9 rounded-full px-3.5 text-xs ${statusFilter === "all" ? "bg-gold text-navy font-semibold" : "border border-gold/20 bg-deep-blue text-muted"}`}>
                ทั้งหมด ({data.bookings.length})
              </button>
              {ALL_BOOKING_STATUSES.map((st) => (
                <button key={st} type="button" onClick={() => setStatusFilter(st)} className={`min-h-9 rounded-full px-3.5 text-xs ${statusFilter === st ? "bg-gold text-navy font-semibold" : "border border-gold/20 bg-deep-blue text-muted"}`}>
                  {BOOKING_STATUS_LABELS[st].th}
                </button>
              ))}
              <input type="date" aria-label="Filter by date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} className="ml-auto min-h-9 rounded-lg border border-gold/25 bg-deep-blue px-3 text-xs text-cream" />
            </div>

            {filteredBookings.length === 0 ? (
              <p className="rounded-2xl border border-gold/15 bg-deep-blue p-10 text-center text-sm text-muted">ไม่พบรายการจอง</p>
            ) : (
              filteredBookings.map((b) => {
                const st = BOOKING_STATUS_LABELS[b.status];
                const expanded = expandedBookingId === b.id;
                return (
                  <div key={b.id} className="rounded-2xl border border-gold/15 bg-deep-blue p-5">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-gold">{b.reference_code}</span>
                          <span className={`rounded-full border px-2.5 py-0.5 text-[11px] ${st.tone}`}>{st.th}</span>
                        </div>
                        <p className="mt-1 font-semibold text-cream">{b.customer?.full_name} — {b.service?.name_th}</p>
                        <p className="text-xs text-muted">{formatThaiDate(b.appointment_date)} · {b.appointment_time.slice(0, 5)} ({b.timezone || "Asia/Bangkok"})</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label="Assign astrologer"
                          value={b.astrologer_id || ""}
                          onChange={(e) => updateBooking(b.id, { astrologer_id: e.target.value || null })}
                          className="min-h-10 rounded-lg border border-gold/25 bg-navy px-2.5 text-xs text-cream"
                        >
                          <option value="">-- มอบหมายนักพยากรณ์ --</option>
                          {data.astrologers.map((a) => (
                            <option key={a.id} value={a.id}>{a.display_name_th}</option>
                          ))}
                        </select>
                        <select
                          aria-label="Change status"
                          value={b.status}
                          onChange={(e) => updateBooking(b.id, { status: e.target.value as BookingStatus })}
                          className="min-h-10 rounded-lg border border-gold/25 bg-navy px-2.5 text-xs text-cream"
                        >
                          {ALL_BOOKING_STATUSES.map((s) => (
                            <option key={s} value={s}>{BOOKING_STATUS_LABELS[s].th}</option>
                          ))}
                        </select>
                        <button type="button" onClick={() => setExpandedBookingId(expanded ? null : b.id)} className="min-h-10 rounded-lg border border-gold/25 px-3 text-xs text-gold">
                          {expanded ? "ซ่อน" : "รายละเอียด"}
                        </button>
                      </div>
                    </div>
                    {expanded && (
                      <div className="mt-4 grid gap-2 border-t border-gold/15 pt-4 text-xs sm:grid-cols-2">
                        <p><span className="text-muted">อีเมล:</span> {b.customer?.email}</p>
                        <p><span className="text-muted">LINE / โทร:</span> {b.customer?.line_id || "-"} / {b.customer?.phone || "-"}</p>
                        <p><span className="text-muted">วันเกิด:</span> {b.birth_date}</p>
                        <p><span className="text-muted">เวลาเกิด:</span> {b.birth_time_unknown ? "ไม่ทราบ" : b.birth_time || "-"}</p>
                        <p><span className="text-muted">สถานที่เกิด:</span> {b.birthplace || "-"}</p>
                        <p><span className="text-muted">ประวัติสถานะ:</span> {b.history?.length || 0} รายการ</p>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* CUSTOMERS */}
        {tab === "customers" && (
          <div className="rounded-2xl border border-gold/15 bg-deep-blue p-6 overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <caption className="visually-hidden">รายชื่อลูกค้า</caption>
              <thead className="border-b border-gold/15 text-muted">
                <tr>
                  <th scope="col" className="py-2 pr-4">ชื่อ</th>
                  <th scope="col" className="py-2 pr-4">ติดต่อ</th>
                  <th scope="col" className="py-2 pr-4">วันเวลาเกิด (PDPA)</th>
                  <th scope="col" className="py-2">สถานะลบบัญชี</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gold/10">
                {data.customers.map((c) => {
                  const shown = revealedCustomerIds.has(c.id);
                  return (
                    <tr key={c.id}>
                      <td className="py-3 pr-4 font-medium text-cream">{c.full_name}</td>
                      <td className="py-3 pr-4 text-muted">{c.email}</td>
                      <td className="py-3 pr-4">
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedCustomerIds((p) => {
                              const n = new Set(p);
                              if (n.has(c.id)) n.delete(c.id);
                              else n.add(c.id);
                              return n;
                            })
                          }
                          className="inline-flex items-center gap-1 text-gold hover:underline"
                        >
                          {shown ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          {shown ? `${c.birth_date || "-"} ${c.birth_time_unknown ? "(ไม่ทราบ)" : c.birth_time || ""}` : "••••••••"}
                        </button>
                      </td>
                      <td className="py-3 text-xs">
                        {c.deletion_requested_at ? <span className="text-rose-300">มีคำขอลบบัญชี</span> : <span className="text-muted">ปกติ</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* SERVICES */}
        {tab === "services" && (
          <div className="space-y-3">
            {data.services.map((srv) => (
              <div key={srv.id} className="rounded-2xl border border-gold/15 bg-deep-blue p-5">
                {editingService?.id === srv.id ? (
                  <div className="space-y-3">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <input value={editingService.name_th} onChange={(e) => setEditingService({ ...editingService, name_th: e.target.value })} className="min-h-10 rounded-lg border border-gold/25 bg-navy px-3 text-sm text-cream" />
                      <input type="number" placeholder="ราคา (บาท)" value={editingService.price_thb ?? ""} onChange={(e) => setEditingService({ ...editingService, price_thb: e.target.value === "" ? null : Number(e.target.value) })} className="min-h-10 rounded-lg border border-gold/25 bg-navy px-3 text-sm text-cream" />
                      <label className="flex items-center gap-2 text-xs text-cream">
                        <input type="checkbox" checked={editingService.is_active} onChange={(e) => setEditingService({ ...editingService, is_active: e.target.checked })} className="h-4 w-4 accent-[#D6B66C]" />
                        เปิดใช้งาน
                      </label>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => saveService(editingService)} className="inline-flex min-h-9 items-center gap-1 rounded-full bg-gold px-4 text-xs font-semibold text-navy"><Save className="h-3.5 w-3.5" />บันทึก</button>
                      <button type="button" onClick={() => setEditingService(null)} className="min-h-9 rounded-full border border-gold/25 px-4 text-xs text-muted">ยกเลิก</button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs text-gold">{getCategoryLabel(srv.category, "th")} · {srv.is_active ? "เปิดใช้งาน" : "ปิด"}</p>
                      <p className="font-semibold text-cream">{srv.name_th}</p>
                      <p className="text-xs text-muted">{formatPrice(srv.price_thb, srv.price_note, "th")}</p>
                    </div>
                    <button type="button" onClick={() => setEditingService(srv)} className="min-h-9 rounded-full border border-gold/30 px-4 text-xs text-gold">แก้ไข</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* CALENDAR */}
        {tab === "calendar" && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-gold/15 bg-deep-blue p-6">
              <h2 className="font-semibold text-cream">กฎตารางเวลา</h2>
              <ul className="mt-4 divide-y divide-gold/10 text-sm">
                {data.availability.map((r) => (
                  <li key={r.id} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="text-cream">{r.specific_date ? r.specific_date : `ทุกวัน${THAI_DAYS[r.day_of_week ?? 0]}`}</p>
                      <p className="text-xs text-muted">{r.is_available ? `${r.start_time}–${r.end_time}` : `ปิด (${r.note})`}</p>
                    </div>
                    <button type="button" onClick={async () => { await fetch(`/api/admin/availability?id=${r.id}`, { method: "DELETE" }); await refreshAll(); }} className="text-muted hover:text-rose-300"><Trash2 className="h-4 w-4" /></button>
                  </li>
                ))}
              </ul>
            </div>
            <form onSubmit={addBlockedDate} className="h-fit space-y-3 rounded-2xl border border-gold/15 bg-deep-blue p-6">
              <h2 className="font-semibold text-cream">เพิ่มวันปิดรับคิวพิเศษ</h2>
              <input type="date" required value={blockDate} onChange={(e) => setBlockDate(e.target.value)} className="min-h-10 w-full rounded-lg border border-gold/25 bg-navy px-3 text-sm text-cream" />
              <input value={blockNote} onChange={(e) => setBlockNote(e.target.value)} className="min-h-10 w-full rounded-lg border border-gold/25 bg-navy px-3 text-sm text-cream" />
              <button type="submit" className="inline-flex min-h-10 items-center gap-1 rounded-full bg-gold px-5 text-xs font-semibold text-navy"><Plus className="h-3.5 w-3.5" />บันทึก</button>
            </form>
          </div>
        )}

        {/* ARTICLES */}
        {tab === "articles" && (
          <div className="space-y-4">
            <button type="button" onClick={() => setShowNewArticle((p) => !p)} className="inline-flex min-h-10 items-center gap-1 rounded-full bg-gold px-5 text-xs font-semibold text-navy">
              <Plus className="h-3.5 w-3.5" /> เขียนบทความใหม่
            </button>
            {showNewArticle && (
              <form onSubmit={createArticle} className="space-y-3 rounded-2xl border border-gold/25 bg-deep-blue p-6">
                <input required placeholder="ชื่อบทความ (TH)" value={artTitle} onChange={(e) => setArtTitle(e.target.value)} className="min-h-10 w-full rounded-lg border border-gold/25 bg-navy px-3 text-sm text-cream" />
                <input placeholder="Title (EN)" value={artTitleEn} onChange={(e) => setArtTitleEn(e.target.value)} className="min-h-10 w-full rounded-lg border border-gold/25 bg-navy px-3 text-sm text-cream" />
                <input required placeholder="slug-english" value={artSlug} onChange={(e) => setArtSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))} className="min-h-10 w-full rounded-lg border border-gold/25 bg-navy px-3 text-sm text-cream" />
                <select value={artCatId} onChange={(e) => setArtCatId(e.target.value)} className="min-h-10 w-full rounded-lg border border-gold/25 bg-navy px-3 text-sm text-cream">
                  {data.categories.map((c) => <option key={c.id} value={c.id}>{c.name_th}</option>)}
                </select>
                <input required placeholder="คำโปรย" value={artExcerpt} onChange={(e) => setArtExcerpt(e.target.value)} className="min-h-10 w-full rounded-lg border border-gold/25 bg-navy px-3 text-sm text-cream" />
                <textarea required rows={4} placeholder="เนื้อหา..." value={artContent} onChange={(e) => setArtContent(e.target.value)} className="w-full rounded-lg border border-gold/25 bg-navy p-3 text-sm text-cream" />
                <button type="submit" className="rounded-full bg-gold px-5 py-2 text-xs font-semibold text-navy">บันทึกและเผยแพร่</button>
              </form>
            )}
            {data.articles.map((a) => (
              <div key={a.id} className="flex items-center justify-between rounded-2xl border border-gold/15 bg-deep-blue p-4">
                <div>
                  <p className="text-xs text-gold">{a.is_published ? "เผยแพร่แล้ว" : "ร่าง"}</p>
                  <p className="font-semibold text-cream">{a.title}</p>
                </div>
                <button type="button" onClick={async () => { await fetch(`/api/admin/articles?id=${a.id}`, { method: "DELETE" }); await refreshAll(); }} className="text-muted hover:text-rose-300"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
        )}

        {/* HORARY MANAGEMENT */}
        {tab === "horary" && <HoraryAdminPanel />}

        {/* USERS & ROLES */}
        {tab === "users" && (
          <div className="rounded-2xl border border-gold/15 bg-deep-blue p-6 overflow-x-auto">
            {data.users.length === 0 ? (
              <p className="text-sm text-muted">ยังไม่มีบัญชีผู้ใช้ที่สมัครผ่านหน้าเว็บ</p>
            ) : (
              <table className="w-full text-left text-xs sm:text-sm">
                <caption className="visually-hidden">บัญชีผู้ใช้และสิทธิ์</caption>
                <thead className="border-b border-gold/15 text-muted">
                  <tr>
                    <th scope="col" className="py-2 pr-4">ชื่อ</th>
                    <th scope="col" className="py-2 pr-4">อีเมล</th>
                    <th scope="col" className="py-2">บทบาท (Role)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gold/10">
                  {data.users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-3 pr-4 text-cream">{u.full_name}</td>
                      <td className="py-3 pr-4 text-muted">{u.email}</td>
                      <td className="py-3">
                        <select
                          aria-label={`Role for ${u.email}`}
                          value={u.roles[0] || "customer"}
                          onChange={(e) => updateRoles(u.id, e.target.value as RoleName)}
                          className="min-h-9 rounded-lg border border-gold/25 bg-navy px-2.5 text-xs text-cream"
                        >
                          <option value="customer">Customer</option>
                          <option value="astrologer">Astrologer</option>
                          <option value="editor">Editor</option>
                          <option value="admin">Admin</option>
                          <option value="super_admin">Super Admin</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* REPORTS & AUDIT */}
        {tab === "reports" && (
          <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-gold/15 bg-deep-blue p-6">
                <h2 className="font-semibold text-cream">ความนิยมของบริการ</h2>
                <ul className="mt-3 space-y-2 text-xs text-muted">
                  {Object.entries(data.analytics.byService).map(([name, count]) => (
                    <li key={name} className="flex justify-between">
                      <span className="text-cream">{name}</span>
                      <span className="text-gold">{count} ครั้ง</span>
                    </li>
                  ))}
                  {Object.keys(data.analytics.byService).length === 0 && <li>ยังไม่มีข้อมูล</li>}
                </ul>
              </div>
              <div className="rounded-2xl border border-gold/15 bg-deep-blue p-6">
                <h2 className="font-semibold text-cream">บันทึกการแจ้งเตือน ({data.analytics.notifications.length})</h2>
                <ul className="mt-3 max-h-48 space-y-2 overflow-y-auto text-xs text-muted">
                  {data.analytics.notifications.slice(0, 10).map((n) => (
                    <li key={n.id} className="border-b border-gold/10 pb-1.5">
                      <span className="text-gold">[{n.mode}/{n.status}]</span> {n.subject} → {n.recipient_address}
                    </li>
                  ))}
                  {data.analytics.notifications.length === 0 && <li>ยังไม่มีบันทึก</li>}
                </ul>
              </div>
            </div>

            <div className="rounded-2xl border border-gold/15 bg-deep-blue p-6">
              <h2 className="font-semibold text-cream">Audit Logs ล่าสุด ({data.analytics.auditLogs.length})</h2>
              <ul className="mt-3 max-h-64 space-y-1.5 overflow-y-auto font-mono text-[11px] text-muted">
                {data.analytics.auditLogs.slice(0, 30).map((log) => (
                  <li key={log.id}>
                    <span className="text-gold">{log.created_at.slice(0, 19).replace("T", " ")}</span>{" "}
                    [{log.action}] {log.entity_type}:{log.entity_id || "-"} by {log.actor_email || "system"}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* CONTENT & REVIEWS */}
        {tab === "content" && (
          <div className="space-y-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingContent(true);
                await fetch("/api/admin/content", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(siteForm) });
                setSavingContent(false);
                notify("ok", "บันทึกเนื้อหาแล้ว");
              }}
              className="space-y-3 rounded-2xl border border-gold/15 bg-deep-blue p-6"
            >
              <h2 className="font-semibold text-cream">แก้ไขเนื้อหาเว็บไซต์</h2>
              <input value={siteForm.hero_tagline_th} onChange={(e) => setSiteForm({ ...siteForm, hero_tagline_th: e.target.value })} className="min-h-10 w-full rounded-lg border border-gold/25 bg-navy px-3 text-sm text-cream" />
              <textarea rows={3} value={siteForm.astrologer_bio} onChange={(e) => setSiteForm({ ...siteForm, astrologer_bio: e.target.value })} className="w-full rounded-lg border border-gold/25 bg-navy p-3 text-sm text-cream" />
              <button type="submit" disabled={savingContent} className="rounded-full bg-gold px-5 py-2 text-xs font-semibold text-navy">บันทึก</button>
            </form>

            <div className="rounded-2xl border border-gold/15 bg-deep-blue p-6">
              <h2 className="font-semibold text-cream">เพิ่มรีวิวที่ยืนยันแล้ว</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await fetch("/api/admin/testimonials", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ client_display_name: tstName, service_name: tstService || null, quote: tstQuote, rating: 5, is_verified: true, is_published: true }) });
                  setTstName(""); setTstService(""); setTstQuote("");
                  await refreshAll();
                }}
                className="mt-3 grid gap-2 sm:grid-cols-2"
              >
                <input required placeholder="ชื่อที่แสดง" value={tstName} onChange={(e) => setTstName(e.target.value)} className="min-h-10 rounded-lg border border-gold/25 bg-navy px-3 text-sm text-cream" />
                <input placeholder="บริการ" value={tstService} onChange={(e) => setTstService(e.target.value)} className="min-h-10 rounded-lg border border-gold/25 bg-navy px-3 text-sm text-cream" />
                <textarea required rows={2} placeholder="ข้อความรีวิวจริง..." value={tstQuote} onChange={(e) => setTstQuote(e.target.value)} className="rounded-lg border border-gold/25 bg-navy p-3 text-sm text-cream sm:col-span-2" />
                <button type="submit" className="w-fit rounded-full bg-gold px-5 py-2 text-xs font-semibold text-navy">เพิ่มรีวิว</button>
              </form>
            </div>

            <div className="rounded-2xl border border-gold/15 bg-deep-blue p-6">
              <h2 className="flex items-center gap-2 font-semibold text-cream"><Mail className="h-4 w-4 text-gold" />ข้อความติดต่อ ({data.messages.length})</h2>
              <ul className="mt-3 space-y-2 text-xs">
                {data.messages.map((m) => (
                  <li key={m.id} className="rounded-xl bg-navy/60 p-3">
                    <p className="font-semibold text-cream">{m.subject} — {m.full_name} ({m.email})</p>
                    <p className="mt-1 text-muted">{m.message}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
