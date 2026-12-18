import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSession } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp, isSameOrigin } from "@/lib/security";
import { extractFirstZodError } from "@/lib/validation";
import { horaryRequestSchema } from "@/modules/horary/schemas";
import { HoraryEngine } from "@/modules/horary/engine";
import {
  buildIdempotencyKey,
  findByIdempotencyKey,
  getTrialQuotaStatus,
  saveHoraryRecord,
} from "@/modules/horary/services/store";
import { TRIAL_COOKIE_NAME } from "../settings/route";

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rl = checkRateLimit(`horary:${ip}`, { limit: 15, windowMs: 60_000 });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "ส่งคำขอคำนวณบ่อยเกินไป กรุณารอสักครู่ / Too many requests, please wait." },
      { status: 429 }
    );
  }

  const session = await getSession();
  const cookieStore = await cookies();
  let anonId = cookieStore.get(TRIAL_COOKIE_NAME)?.value || null;
  let shouldSetCookie = false;
  if (!session && !anonId) {
    anonId = `anon-${crypto.randomUUID()}`;
    shouldSetCookie = true;
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = horaryRequestSchema.safeParse(body);
  if (!parsed.success) {
    const { message, fieldErrors } = extractFirstZodError(parsed.error.issues);
    return NextResponse.json({ error: message, fieldErrors }, { status: 400 });
  }

  if (parsed.data.website && parsed.data.website.length > 0) {
    return NextResponse.json({ error: "Rejected" }, { status: 400 });
  }

  const quota = await getTrialQuotaStatus({
    userId: session?.id ?? null,
    anonymousId: anonId,
  });

  if (!quota.settings.trial_enabled) {
    return NextResponse.json(
      {
        error:
          parsed.data.locale === "en"
            ? "The free horary trial is currently paused."
            : "ระบบทดลองดูดวงยามโหรทายหนูปิดปรับปรุงชั่วคราว",
      },
      { status: 503 }
    );
  }

  if (!session && !quota.settings.guest_trial_enabled) {
    return NextResponse.json(
      {
        error:
          parsed.data.locale === "en"
            ? "Please sign in to use the horary trial."
            : "กรุณาเข้าสู่ระบบสมาชิกก่อนใช้งานทดลอง",
      },
      { status: 401 }
    );
  }

  if (quota.globalUsedToday >= quota.settings.daily_rate_limit) {
    return NextResponse.json(
      {
        error:
          parsed.data.locale === "en"
            ? "Daily trial capacity has been reached. Please try again tomorrow."
            : "สิทธิ์ทดลองใช้งานประจำวันเต็มแล้ว กรุณาลองใหม่ในวันพรุ่งนี้",
      },
      { status: 429 }
    );
  }

  const actorKey = session ? `u:${session.id}` : `a:${anonId}`;
  const idempotencyKey = buildIdempotencyKey(actorKey, parsed.data);

  // Prevent duplicate submission from consuming extra trial quota
  const existing = await findByIdempotencyKey(idempotencyKey);
  if (existing && existing.result) {
    return NextResponse.json({
      ok: true,
      duplicate: true,
      calculation_id: existing.id,
      result: existing.result,
      remaining: quota.remaining,
    });
  }

  if (quota.remaining <= 0) {
    return NextResponse.json(
      {
        error:
          parsed.data.locale === "en"
            ? `You have used all ${quota.settings.trial_limit_per_user} free trial readings. Book a private consultation for a full reading.`
            : `คุณใช้สิทธิ์ทดลองฟรีครบ ${quota.settings.trial_limit_per_user} ครั้งแล้ว กรุณาจองคิวพยากรณ์ส่วนตัวเพื่อรับคำปรึกษาฉบับเต็ม`,
        remaining: 0,
      },
      { status: 429 }
    );
  }

  const started = Date.now();
  try {
    const output = HoraryEngine.calculate(parsed.data, {
      th: quota.settings.placeholder_template_th,
      en: quota.settings.placeholder_template_en,
    });
    const durationMs = Date.now() - started;

    const saved = await saveHoraryRecord({
      userId: session?.id ?? null,
      anonymousId: anonId,
      idempotencyKey,
      status: "completed",
      durationMs,
      result: output,
    });

    const res = NextResponse.json(
      {
        ok: true,
        duplicate: false,
        calculation_id: saved.id,
        result: output,
        remaining: Math.max(0, quota.remaining - 1),
      },
      { status: 201 }
    );

    if (shouldSetCookie && anonId) {
      res.cookies.set(TRIAL_COOKIE_NAME, anonId, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production" && Boolean(process.env.VERCEL),
        path: "/",
        maxAge: 60 * 60 * 24 * 90,
      });
    }
    return res;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Calculation error";
    await saveHoraryRecord({
      userId: session?.id ?? null,
      anonymousId: anonId,
      idempotencyKey: `${idempotencyKey}-err-${Date.now()}`,
      status: "error",
      errorMessage: message,
      durationMs: Date.now() - started,
      result: null,
    });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
