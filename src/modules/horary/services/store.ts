import fs from "fs/promises";
import os from "os";
import path from "path";
import crypto from "crypto";
import { getSupabaseAdmin, readPrivateState, writePrivateState } from "@/lib/supabase";
import type {
  HoraryCalculationInput,
  HoraryEngineOutput,
  HoraryFeedback,
  HoraryMethodVersion,
  HoraryTrialSettings,
  StoredHoraryRecord,
} from "../types";
import { HORARY_PLACEHOLDER_VERSION } from "../engine";
import {
  DEFAULT_PLACEHOLDER_TEMPLATE_EN,
  DEFAULT_PLACEHOLDER_TEMPLATE_TH,
} from "../interpretations/templates";
import { getCurrentBangkokDateTime } from "../calculations/time-context";

interface HoraryDb {
  settings: HoraryTrialSettings;
  method_versions: HoraryMethodVersion[];
  records: StoredHoraryRecord[];
  feedback: HoraryFeedback[];
}

const SUPABASE_HORARY_KEY = "private:horary_db";
const DB_PATH = process.env.VERCEL
  ? path.join(os.tmpdir(), "armkanghora", "horary-db.json")
  : path.join(process.cwd(), "data", "horary-db.json");

export const DEFAULT_HORARY_SETTINGS: HoraryTrialSettings = {
  trial_enabled: true,
  guest_trial_enabled: true,
  trial_limit_per_user: 3,
  daily_rate_limit: 200,
  cta_label_th: "จองคิวดูดวงยามโหรทายหนูส่วนตัว",
  cta_label_en: "Book a Private Horathainu Reading",
  cta_href: "/booking?service=horathainu-horary",
  placeholder_template_th: DEFAULT_PLACEHOLDER_TEMPLATE_TH,
  placeholder_template_en: DEFAULT_PLACEHOLDER_TEMPLATE_EN,
};

function createInitialDb(): HoraryDb {
  return {
    settings: { ...DEFAULT_HORARY_SETTINGS },
    method_versions: [
      {
        id: "hmv-01",
        version: HORARY_PLACEHOLDER_VERSION,
        name_th: "อะแดปเตอร์พัฒนา (รอการยืนยันตำราต้นฉบับ)",
        name_en: "Development Placeholder (Awaiting Verified Rules)",
        status: "development_placeholder",
        description:
          "Deterministic structural placeholder used until original ARMKANGHORA Horathainu rules are verified.",
        rules_verified: false,
        is_active: true,
        created_at: new Date().toISOString(),
      },
    ],
    records: [],
    feedback: [],
  };
}

function mergeDb(parsed: Partial<HoraryDb> | null | undefined): HoraryDb {
  const d = createInitialDb();
  if (!parsed) return d;
  return {
    settings: { ...d.settings, ...(parsed.settings ?? {}) },
    method_versions: parsed.method_versions?.length ? parsed.method_versions : d.method_versions,
    records: parsed.records ?? [],
    feedback: parsed.feedback ?? [],
  };
}

async function readDb(): Promise<HoraryDb> {
  if (getSupabaseAdmin()) {
    const remote = await readPrivateState<Partial<HoraryDb>>(SUPABASE_HORARY_KEY);
    if (remote) return mergeDb(remote);
    const init = createInitialDb();
    await writePrivateState(SUPABASE_HORARY_KEY, init);
    return init;
  }
  try {
    const raw = await fs.readFile(DB_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<HoraryDb>;
    return mergeDb(parsed);
  } catch {
    const init = createInitialDb();
    await writeDb(init);
    return init;
  }
}

async function writeDb(db: HoraryDb): Promise<void> {
  if (getSupabaseAdmin()) {
    await writePrivateState(SUPABASE_HORARY_KEY, db);
    return;
  }
  await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
  await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf8");
}

export function buildIdempotencyKey(actorKey: string, input: HoraryCalculationInput): string {
  const payload = `${actorKey}|${input.question_text.trim().toLowerCase()}|${input.date}|${input.time}|${input.timezone}`;
  return crypto.createHash("sha256").update(payload).digest("hex").slice(0, 32);
}

export async function getHorarySettings(): Promise<HoraryTrialSettings> {
  return (await readDb()).settings;
}

export async function updateHorarySettings(
  patch: Partial<HoraryTrialSettings>
): Promise<HoraryTrialSettings> {
  const db = await readDb();
  db.settings = { ...db.settings, ...patch };
  await writeDb(db);
  return db.settings;
}

export async function getTrialQuotaStatus(actor: {
  userId: string | null;
  anonymousId: string | null;
}): Promise<{
  settings: HoraryTrialSettings;
  usedToday: number;
  usedTotal: number;
  remaining: number;
  globalUsedToday: number;
}> {
  const db = await readDb();
  const today = getCurrentBangkokDateTime().date;

  const isSameActor = (r: StoredHoraryRecord) =>
    (actor.userId && r.user_id === actor.userId) ||
    (!actor.userId && actor.anonymousId && r.anonymous_session_id === actor.anonymousId);

  const actorRecords = db.records.filter((r) => r.status === "completed" && isSameActor(r));
  const usedTotal = actorRecords.length;
  const usedToday = actorRecords.filter((r) => r.created_at.startsWith(today)).length;
  const globalUsedToday = db.records.filter(
    (r) => r.status === "completed" && r.created_at.startsWith(today)
  ).length;
  const remaining = Math.max(0, db.settings.trial_limit_per_user - usedTotal);

  return { settings: db.settings, usedToday, usedTotal, remaining, globalUsedToday };
}

export async function findByIdempotencyKey(key: string): Promise<StoredHoraryRecord | null> {
  const db = await readDb();
  return db.records.find((r) => r.idempotency_key === key && r.status === "completed") ?? null;
}

export async function saveHoraryRecord(params: {
  userId: string | null;
  anonymousId: string | null;
  idempotencyKey: string;
  status: "completed" | "error";
  errorMessage?: string | null;
  durationMs: number;
  result: HoraryEngineOutput | null;
}): Promise<StoredHoraryRecord> {
  const db = await readDb();
  const rec: StoredHoraryRecord = {
    id: `hrc-${crypto.randomUUID().slice(0, 8)}`,
    question_id: `hrq-${crypto.randomUUID().slice(0, 8)}`,
    user_id: params.userId,
    anonymous_session_id: params.anonymousId,
    idempotency_key: params.idempotencyKey,
    status: params.status,
    error_message: params.errorMessage ?? null,
    duration_ms: params.durationMs,
    result: params.result,
    created_at: new Date().toISOString(),
  };
  db.records.unshift(rec);
  db.records = db.records.slice(0, 1000);
  await writeDb(db);
  return rec;
}

export async function saveHoraryFeedback(params: {
  calculationId: string;
  userId: string | null;
  anonymousId: string | null;
  rating: number;
  comment?: string | null;
}): Promise<HoraryFeedback> {
  const db = await readDb();
  if (!db.records.some((r) => r.id === params.calculationId)) {
    throw new Error("Calculation record not found");
  }
  const fb: HoraryFeedback = {
    id: `hfb-${crypto.randomUUID().slice(0, 8)}`,
    calculation_id: params.calculationId,
    user_id: params.userId,
    anonymous_session_id: params.anonymousId,
    rating: params.rating,
    comment: params.comment ?? null,
    created_at: new Date().toISOString(),
  };
  db.feedback.unshift(fb);
  await writeDb(db);
  return fb;
}

export async function getHoraryAdminOverview() {
  const db = await readDb();
  const completed = db.records.filter((r) => r.status === "completed");
  const errors = db.records.filter((r) => r.status === "error");
  const avgDurationMs =
    completed.length > 0
      ? Math.round(completed.reduce((s, r) => s + r.duration_ms, 0) / completed.length)
      : 0;
  const uniqueUsers = new Set(
    completed.map((r) => r.user_id || r.anonymous_session_id || "unknown")
  ).size;
  const avgRating =
    db.feedback.length > 0
      ? Number((db.feedback.reduce((s, f) => s + f.rating, 0) / db.feedback.length).toFixed(2))
      : null;

  return {
    settings: db.settings,
    method_versions: db.method_versions,
    stats: {
      total_calculations: db.records.length,
      completed_count: completed.length,
      error_count: errors.length,
      unique_trial_users: uniqueUsers,
      avg_duration_ms: avgDurationMs,
      feedback_count: db.feedback.length,
      avg_rating: avgRating,
    },
    recent_records: db.records.slice(0, 50).map((r) => ({
      id: r.id,
      status: r.status,
      error_message: r.error_message,
      duration_ms: r.duration_ms,
      locale: r.result?.inputs.locale || "th",
      category: r.result?.inputs.category || null,
      method_version: r.result?.method_version || HORARY_PLACEHOLDER_VERSION,
      is_placeholder: r.result?.is_development_placeholder ?? true,
      question_preview: r.result?.inputs.question_text
        ? `${r.result.inputs.question_text.slice(0, 60)}${r.result.inputs.question_text.length > 60 ? "…" : ""}`
        : null,
      created_at: r.created_at,
    })),
    feedback: db.feedback.slice(0, 50),
  };
}
