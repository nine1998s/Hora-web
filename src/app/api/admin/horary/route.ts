import { NextRequest, NextResponse } from "next/server";
import { getAdminSession, hasAnyRole } from "@/lib/auth";
import { extractFirstZodError } from "@/lib/validation";
import { horarySettingsPatchSchema } from "@/modules/horary/schemas";
import { getHoraryAdminOverview, updateHorarySettings } from "@/modules/horary/services/store";
import { recordAuditLog } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!hasAnyRole(session, ["admin", "super_admin"])) {
    return NextResponse.json({ error: "Unauthorized" }, { status: session ? 403 : 401 });
  }
  const overview = await getHoraryAdminOverview();
  return NextResponse.json(overview);
}

export async function PATCH(req: NextRequest) {
  const session = await getAdminSession();
  if (!hasAnyRole(session, ["admin", "super_admin"]) || !session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: session ? 403 : 401 });
  }
  try {
    const body = await req.json();
    const parsed = horarySettingsPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: extractFirstZodError(parsed.error.issues).message }, { status: 400 });
    }
    const updated = await updateHorarySettings(parsed.data);
    await recordAuditLog({
      actor: session,
      action: "horary.settings_updated",
      entity_type: "horary_settings",
      metadata: parsed.data,
    });
    return NextResponse.json({ ok: true, settings: updated });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Update failed" }, { status: 400 });
  }
}
