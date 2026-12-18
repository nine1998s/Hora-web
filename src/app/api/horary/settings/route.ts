import crypto from "crypto";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSession } from "@/lib/auth";
import { getTrialQuotaStatus } from "@/modules/horary/services/store";
import { getCurrentBangkokDateTime } from "@/modules/horary/calculations/time-context";

export const dynamic = "force-dynamic";
export const TRIAL_COOKIE_NAME = "armkanghora_horary_trial";

export async function GET() {
  const session = await getSession();
  const cookieStore = await cookies();
  let anonId = cookieStore.get(TRIAL_COOKIE_NAME)?.value || null;
  let shouldSetCookie = false;

  if (!session && !anonId) {
    anonId = `anon-${crypto.randomUUID()}`;
    shouldSetCookie = true;
  }

  const quota = await getTrialQuotaStatus({
    userId: session?.id ?? null,
    anonymousId: anonId,
  });

  const serverNow = getCurrentBangkokDateTime();

  const res = NextResponse.json({
    trial_enabled: quota.settings.trial_enabled,
    guest_trial_enabled: quota.settings.guest_trial_enabled,
    trial_limit_per_user: quota.settings.trial_limit_per_user,
    used_total: quota.usedTotal,
    remaining: quota.remaining,
    is_authenticated: Boolean(session),
    cta: {
      label_th: quota.settings.cta_label_th,
      label_en: quota.settings.cta_label_en,
      href: quota.settings.cta_href,
    },
    server_bangkok_now: serverNow,
  });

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
}
