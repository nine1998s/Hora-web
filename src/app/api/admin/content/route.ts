import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { updateSiteContent } from "@/lib/db";
import type { SiteContent } from "@/types";

export async function PATCH(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = (await req.json()) as Partial<SiteContent>;
    const updated = await updateSiteContent(body);
    return NextResponse.json({ ok: true, siteContent: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "บันทึกเนื้อหาไม่สำเร็จ" },
      { status: 400 }
    );
  }
}
