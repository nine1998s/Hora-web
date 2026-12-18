import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { createTestimonial, deleteTestimonial } from "@/lib/db";
import { extractFirstZodError, testimonialCreateSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = testimonialCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: extractFirstZodError(parsed.error.issues).message },
        { status: 400 }
      );
    }
    const created = await createTestimonial({
      client_display_name: parsed.data.client_display_name,
      service_name: parsed.data.service_name ?? null,
      quote: parsed.data.quote,
      rating: parsed.data.rating ?? null,
      is_verified: parsed.data.is_verified,
      is_published: parsed.data.is_published,
      recorded_at: parsed.data.recorded_at ?? null,
    });
    return NextResponse.json({ ok: true, testimonial: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "บันทึกรีวิวไม่สำเร็จ" },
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
    await deleteTestimonial(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "ลบรีวิวไม่สำเร็จ" },
      { status: 400 }
    );
  }
}
