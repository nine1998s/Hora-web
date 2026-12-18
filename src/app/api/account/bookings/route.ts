import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { listBookingsForUser, listPublishedReportsForUser } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const [bookings, reports] = await Promise.all([
    listBookingsForUser(user),
    listPublishedReportsForUser(user),
  ]);
  return NextResponse.json({ bookings, reports });
}
