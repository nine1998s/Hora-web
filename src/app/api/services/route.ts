import { NextResponse } from "next/server";
import { listServices } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const services = await listServices({ activeOnly: true });
    return NextResponse.json({ services });
  } catch (err) {
    console.error("GET /api/services error:", err);
    return NextResponse.json({ error: "ไม่สามารถโหลดรายการบริการได้" }, { status: 500 });
  }
}
