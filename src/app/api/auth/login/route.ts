import { NextRequest, NextResponse } from "next/server";
import { setSessionCookie, verifyEnvAdminCredentials } from "@/lib/auth";
import { recordAuditLog, verifyUserCredentials } from "@/lib/db";
import { extractFirstZodError, loginSchema } from "@/lib/validation";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp, isSameOrigin } from "@/lib/security";

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  const ip = getClientIp(req);
  const rl = checkRateLimit(`login:${ip}`, { limit: 20, windowMs: 60_000 });
  if (!rl.allowed) {
    return NextResponse.json({ error: "ลองเข้าสู่ระบบบ่อยเกินไป กรุณารอสักครู่" }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: extractFirstZodError(parsed.error.issues).message }, { status: 400 });
    }

    const envAdmin = await verifyEnvAdminCredentials(parsed.data.email, parsed.data.password);
    const user = envAdmin ?? (await verifyUserCredentials(parsed.data.email, parsed.data.password));
    if (!user) {
      return NextResponse.json({ error: "อีเมลหรือรหัสผ่านไม่ถูกต้อง" }, { status: 401 });
    }

    await setSessionCookie(user);
    await recordAuditLog({ actor: user, action: "auth.login", entity_type: "user", entity_id: user.id, metadata: { ip } });
    return NextResponse.json({ ok: true, user });
  } catch (err) {
    console.error("POST /api/auth/login error:", err);
    return NextResponse.json({ error: "เกิดข้อผิดพลาดในการเข้าสู่ระบบ" }, { status: 500 });
  }
}
