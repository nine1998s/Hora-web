import { NextRequest, NextResponse } from "next/server";
import { setSessionCookie } from "@/lib/auth";
import { recordAuditLog, registerCustomerAccount } from "@/lib/db";
import { extractFirstZodError, registerSchema } from "@/lib/validation";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp, isSameOrigin } from "@/lib/security";

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  const ip = getClientIp(req);
  const rl = checkRateLimit(`register:${ip}`, { limit: 15, windowMs: 60_000 });
  if (!rl.allowed) {
    return NextResponse.json({ error: "ส่งคำขอสมัครสมาชิกบ่อยเกินไป กรุณารอสักครู่" }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      const { message, fieldErrors } = extractFirstZodError(parsed.error.issues);
      return NextResponse.json({ error: message, fieldErrors }, { status: 400 });
    }
    const user = await registerCustomerAccount({
      full_name: parsed.data.full_name,
      email: parsed.data.email,
      password: parsed.data.password,
      preferred_locale: parsed.data.preferred_locale,
      ip_address: ip,
    });
    await setSessionCookie(user);
    await recordAuditLog({ actor: user, action: "auth.register", entity_type: "user", entity_id: user.id });
    return NextResponse.json({ ok: true, user }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "สมัครสมาชิกไม่สำเร็จ";
    return NextResponse.json({ error: message }, { status: message.includes("มีบัญชี") ? 409 : 400 });
  }
}
