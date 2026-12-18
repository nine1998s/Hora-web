import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { deleteArticle, upsertArticle } from "@/lib/db";
import { articleUpsertSchema, extractFirstZodError } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const { id, ...rest } = body;
    const parsed = articleUpsertSchema.safeParse(rest);
    if (!parsed.success) {
      return NextResponse.json(
        { error: extractFirstZodError(parsed.error.issues).message },
        { status: 400 }
      );
    }
    const saved = await upsertArticle({
      id: typeof id === "string" && id ? id : undefined,
      ...parsed.data,
      category_id: parsed.data.category_id ?? null,
    });
    return NextResponse.json({ ok: true, article: saved });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "บันทึกบทความไม่สำเร็จ" },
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
    await deleteArticle(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "ลบบทความไม่สำเร็จ" },
      { status: 400 }
    );
  }
}
