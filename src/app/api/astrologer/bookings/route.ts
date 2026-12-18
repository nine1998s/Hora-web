import { NextResponse } from "next/server";
import { getAstrologerSession } from "@/lib/auth";
import { listBookingsForAstrologer } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getAstrologerSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const bookings = await listBookingsForAstrologer(user);
  return NextResponse.json({ user, bookings });
}
