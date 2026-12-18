import { NextRequest, NextResponse } from "next/server";
import { runAstrologyCalculation } from "@/lib/astrology";
import { getAstrologerSession } from "@/lib/auth";
import { saveAstrologyCalculation } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      date?: string;
      time?: string | null;
      time_unknown?: boolean;
      birthplace?: string | null;
      wednesday_night_rahu?: boolean;
      booking_id?: string;
    };
    if (!body.date || !/^\d{4}-\d{2}-\d{2}$/.test(body.date)) {
      return NextResponse.json({ error: "กรุณาระบุวันที่ในรูปแบบ YYYY-MM-DD" }, { status: 400 });
    }
    const record = await runAstrologyCalculation({
      date: body.date,
      time: body.time || null,
      time_unknown: Boolean(body.time_unknown),
      birthplace: body.birthplace || null,
      wednesday_night_rahu: body.wednesday_night_rahu !== false,
    });

    // Persist if invoked by an astrologer/admin for a specific booking
    if (body.booking_id) {
      const staff = await getAstrologerSession();
      if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      await saveAstrologyCalculation({ ...record, booking_id: body.booking_id, created_by: staff.id });
    }

    return NextResponse.json({ ok: true, calculation: record });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "คำนวณไม่สำเร็จ" }, { status: 400 });
  }
}
