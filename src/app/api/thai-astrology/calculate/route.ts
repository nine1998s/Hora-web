import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { calculateThaiAstrology } from "@/modules/thai-astrology";
import { thaiAstrologyRequestSchema } from "@/modules/thai-astrology/schemas";

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const rl = checkRateLimit(`thai-astro:${ip}`, { limit: 60, windowMs: 60_000 });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "ส่งคำขอคำนวณถี่เกินไป กรุณารอสักครู่" },
        { status: 429 }
      );
    }

    const raw = await req.json();
    const parsed = thaiAstrologyRequestSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "ข้อมูลไม่ถูกต้อง กรุณาตรวจสอบวันที่ เวลา พิกัด หรือเขตเวลา",
          issues: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
        },
        { status: 400 }
      );
    }

    const result = calculateThaiAstrology(parsed.data);
    return NextResponse.json({ ok: true, result });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "คำนวณดวงชะตาไม่สำเร็จ" },
      { status: 400 }
    );
  }
}
