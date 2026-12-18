import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { deleteAvailabilityRule, upsertAvailabilityRule } from "@/lib/db";
import { availabilityUpsertSchema, extractFirstZodError } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const { id, ...rest } = body;
    const parsed = availabilityUpsertSchema.safeParse(rest);
    if (!parsed.success) {
      return NextResponse.json(
        { error: extractFirstZodError(parsed.error.issues).message },
        { status: 400 }
      );
    }
    const saved = await upsertAvailabilityRule({
      id: typeof id === "string" && id ? id : undefined,
      day_of_week: parsed.data.day_of_week ?? null,
      specific_date: parsed.data.specific_date ?? null,
      start_time: parsed.data.start_time,
      end_time: parsed.data.end_time,
      slot_interval_minutes: parsed.data.slot_interval_minutes,
      is_available: parsed.data.is_available,
      note: parsed.data.note ?? null,
    });
    return NextResponse.json({ ok: true, rule: saved });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "บันทึกตารางเวลาไม่สำเร็จ" },
      { status: 400 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  try {
    await deleteAvailabilityRule(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "ลบตารางเวลาไม่สำเร็จ" },
      { status: 400 }
    );
  }
}
