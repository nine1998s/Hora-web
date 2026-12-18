import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createBooking, saveNotification } from "@/lib/db";
import { bookingCreateSchema, extractFirstZodError } from "@/lib/validation";
import { buildBookingNotification, dispatchNotification } from "@/lib/integrations/notifications";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp, isSameOrigin } from "@/lib/security";

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  const ip = getClientIp(req);
  const rl = checkRateLimit(`booking:${ip}`, { limit: 15, windowMs: 60_000 });
  if (!rl.allowed) {
    return NextResponse.json({ error: "ส่งคำขอจองบ่อยเกินไป กรุณารอสักครู่" }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = bookingCreateSchema.safeParse(body);
    if (!parsed.success) {
      const { message, fieldErrors } = extractFirstZodError(parsed.error.issues);
      return NextResponse.json({ error: message, fieldErrors }, { status: 400 });
    }
    if (parsed.data.website && parsed.data.website.length > 0) {
      return NextResponse.json({ ok: true, reference_code: "AKH-RECEIVED" }, { status: 201 });
    }

    const session = await getSession();
    const locale = parsed.data.locale ?? "th";

    const { booking, service, customer } = await createBooking({
      service_id: parsed.data.service_id,
      locale,
      user_id: session?.id ?? null,
      full_name: parsed.data.full_name,
      email: parsed.data.email,
      phone: parsed.data.phone || undefined,
      line_id: parsed.data.line_id || undefined,
      preferred_contact: parsed.data.preferred_contact,
      birth_date: parsed.data.birth_date,
      birth_time: parsed.data.birth_time || undefined,
      birth_time_unknown: parsed.data.birth_time_unknown,
      birthplace: parsed.data.birthplace || undefined,
      appointment_date: parsed.data.appointment_date,
      appointment_time: parsed.data.appointment_time,
      consultation_topic: parsed.data.consultation_topic || undefined,
      customer_notes: parsed.data.customer_notes || undefined,
      ip_address: ip,
    });

    // Dispatch/log booking confirmation notification (mock_logged when no live provider)
    const msg = buildBookingNotification({
      templateKey: "booking_received",
      locale,
      customerName: customer.full_name,
      referenceCode: booking.reference_code,
      serviceName: locale === "en" ? service.name_en : service.name_th,
      appointmentDate: booking.appointment_date,
      appointmentTime: booking.appointment_time,
    });
    const dispatch = await dispatchNotification({
      recipientAddress: customer.email,
      channel: "email",
      templateKey: "booking_received",
      locale,
      subject: msg.subject,
      body: msg.body,
    });
    await saveNotification({
      recipient_user_id: session?.id ?? null,
      recipient_address: customer.email,
      channel: "email",
      template_key: "booking_received",
      locale,
      subject: msg.subject,
      body: msg.body,
      mode: dispatch.mode,
      status: dispatch.status,
      provider_message_id: dispatch.providerMessageId,
    });

    return NextResponse.json(
      {
        ok: true,
        confirmation: {
          booking_id: booking.id,
          reference_code: booking.reference_code,
          service_name: locale === "en" ? service.name_en : service.name_th,
          appointment_date: booking.appointment_date,
          appointment_time: booking.appointment_time,
          timezone: booking.timezone || "Asia/Bangkok",
          status: booking.status,
          preferred_contact: parsed.data.preferred_contact,
          notification_mode: dispatch.mode,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "เกิดข้อผิดพลาดในการบันทึกคำขอนัดหมาย";
    const status = message.includes("ไม่ว่าง") || message.includes("ถูกจอง") ? 409 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
