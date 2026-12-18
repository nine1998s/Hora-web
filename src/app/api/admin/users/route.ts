import { NextRequest, NextResponse } from "next/server";
import { getAdminSession, hasAnyRole } from "@/lib/auth";
import { listUsersAdmin, updateUserRoles } from "@/lib/db";
import { extractFirstZodError, roleUpdateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!hasAnyRole(session, ["admin", "super_admin"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const users = await listUsersAdmin();
  return NextResponse.json({ users });
}

export async function PATCH(req: NextRequest) {
  const session = await getAdminSession();
  if (!hasAnyRole(session, ["admin", "super_admin"]) || !session) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  try {
    const body = await req.json();
    const parsed = roleUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: extractFirstZodError(parsed.error.issues).message }, { status: 400 });
    }
    await updateUserRoles(parsed.data.user_id, parsed.data.roles, session);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "อัปเดตสิทธิ์ไม่สำเร็จ" }, { status: 400 });
  }
}
