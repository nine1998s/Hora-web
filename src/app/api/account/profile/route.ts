import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getCustomerForUser, updateCustomerProfileForUser } from "@/lib/db";
import { extractFirstZodError, profileUpdateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const profile = await getCustomerForUser(user);
  return NextResponse.json({ user, profile });
}

export async function PATCH(req: NextRequest) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const body = await req.json();
    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: extractFirstZodError(parsed.error.issues).message }, { status: 400 });
    }
    const updated = await updateCustomerProfileForUser(user, {
      full_name: parsed.data.full_name,
      phone: parsed.data.phone || null,
      line_id: parsed.data.line_id || null,
      preferred_contact: parsed.data.preferred_contact,
      birth_date: parsed.data.birth_date || null,
      birth_time: parsed.data.birth_time_unknown ? null : parsed.data.birth_time || null,
      birth_time_unknown: parsed.data.birth_time_unknown,
      birthplace: parsed.data.birthplace || null,
    });
    return NextResponse.json({ ok: true, profile: updated });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "อัปเดตไม่สำเร็จ" }, { status: 400 });
  }
}
