import { NextRequest, NextResponse } from "next/server";
import { createContactMessage } from "@/lib/db";
import { contactCreateSchema, extractFirstZodError } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = contactCreateSchema.safeParse(body);
    if (!parsed.success) {
      const { message, fieldErrors } = extractFirstZodError(parsed.error.issues);
      return NextResponse.json({ error: message, fieldErrors }, { status: 400 });
    }

    if (parsed.data.website && parsed.data.website.length > 0) {
      return NextResponse.json({ ok: true }, { status: 201 });
    }

    const created = await createContactMessage({
      full_name: parsed.data.full_name,
      email: parsed.data.email,
      phone: parsed.data.phone || null,
      subject: parsed.data.subject,
      message: parsed.data.message,
    });

    return NextResponse.json({ ok: true, id: created.id }, { status: 201 });
  } catch (err) {
    console.error("POST /api/contact error:", err);
    return NextResponse.json({ error: "ไม่สามารถส่งข้อความได้ในขณะนี้" }, { status: 500 });
  }
}
