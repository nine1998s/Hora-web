import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getBookingById, saveNotification, updateBookingAdmin } from "@/lib/db";
import { bookingUpdateSchema, extractFirstZodError } from "@/lib/validation";
import { BOOKING_STATUS_LABELS } from "@/lib/config";
import { buildBookingNotification, dispatchNotification } from "@/lib/integrations/notifications";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  try {
    const body = await req.json();
    const parsed = bookingUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: extractFirstZodError(parsed.error.issues).message }, { status: 400 });
    }
    const { note, ...patch } = parsed.data;
    const before = await getBookingById(id);
    const updated = await updateBookingAdmin(id, patch, session, note);

    if (before?.customer && patch.status && patch.status !== before.status) {
      const locale = before.locale || "th";
      const label = BOOKING_STATUS_LABELS[patch.status][locale];
      const msg = buildBookingNotification({
        templateKey: "booking_status_changed",
        locale,
        customerName: before.customer.full_name,
        referenceCode: before.reference_code,
        serviceName: locale === "en" ? before.service?.name_en || "Consultation" : before.service?.name_th || "คำปรึกษา",
        appointmentDate: updated.appointment_date,
        appointmentTime: updated.appointment_time,
        statusLabel: label,
      });
      const dispatch = await dispatchNotification({
        recipientAddress: before.customer.email,
        channel: "email",
        templateKey: "booking_status_changed",
        locale,
        subject: msg.subject,
        body: msg.body,
      });
      await saveNotification({
        recipient_user_id: before.customer.user_id ?? null,
        recipient_address: before.customer.email,
        channel: "email",
        template_key: "booking_status_changed",
        locale,
        subject: msg.subject,
        body: msg.body,
        mode: dispatch.mode,
        status: dispatch.status,
        provider_message_id: dispatch.providerMessageId,
      });
    }

    return NextResponse.json({ ok: true, booking: updated });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "อัปเดตสถานะไม่สำเร็จ" }, { status: 400 });
  }
}
