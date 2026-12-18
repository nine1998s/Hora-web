import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { deleteService, upsertService } from "@/lib/db";
import { extractFirstZodError, serviceUpsertSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const { id, ...rest } = body;
    const parsed = serviceUpsertSchema.safeParse(rest);
    if (!parsed.success) {
      return NextResponse.json(
        { error: extractFirstZodError(parsed.error.issues).message },
        { status: 400 }
      );
    }
    const saved = await upsertService({
      id: typeof id === "string" && id ? id : undefined,
      ...parsed.data,
      duration_minutes: parsed.data.duration_minutes ?? null,
      price_thb: parsed.data.price_thb ?? null,
    });
    return NextResponse.json({ ok: true, service: saved });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "บันทึกบริการไม่สำเร็จ" },
      { status: 400 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  try {
    await deleteService(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "ลบบริการไม่สำเร็จ" },
      { status: 400 }
    );
  }
}
