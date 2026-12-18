import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { requestAccountDeletion } from "@/lib/db";

export async function POST() {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const requestedAt = await requestAccountDeletion(user);
  return NextResponse.json({ ok: true, deletion_requested_at: requestedAt });
}
