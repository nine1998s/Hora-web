import { NextRequest, NextResponse } from "next/server";
import { getAvailableSlotsForDate } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const date = req.nextUrl.searchParams.get("date") || "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json(
      { error: "กรุณาระบุวันที่ในรูปแบบ YYYY-MM-DD" },
      { status: 400 }
    );
  }
  try {
    const slots = await getAvailableSlotsForDate(date);
    return NextResponse.json({ date, slots });
  } catch (err) {
    console.error("GET /api/availability error:", err);
    return NextResponse.json({ error: "ไม่สามารถตรวจสอบเวลาว่างได้" }, { status: 500 });
  }
}
