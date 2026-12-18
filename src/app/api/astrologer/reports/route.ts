import { NextRequest, NextResponse } from "next/server";
import { getAstrologerSession } from "@/lib/auth";
import {
  getBookingById,
  getConsultationWorkspace,
  listAstrologers,
  saveNotification,
  updateBookingAdmin,
  upsertConsultationReport,
} from "@/lib/db";
import { extractFirstZodError, reportUpsertSchema } from "@/lib/validation";
import { buildBookingNotification, dispatchNotification } from "@/lib/integrations/notifications";

export const dynamic = "force-dynamic";

async function canAccessBooking(bookingId: string, user: NonNullable<Awaited<ReturnType<typeof getAstrologerSession>>>) {
  const booking = await getBookingById(bookingId);
  if (!booking) return { allowed: false as const, booking: null };
  if (user.roles.includes("admin") || user.roles.includes("super_admin")) {
    return { allowed: true as const, booking };
  }
  const asts = await listAstrologers();
  const mine = asts.find((a) => a.user_id === user.id);
  return { allowed: Boolean(mine && booking.astrologer_id === mine.id), booking };
}

export async function GET(req: NextRequest) {
  const user = await getAstrologerSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const bookingId = req.nextUrl.searchParams.get("bookingId");
  if (!bookingId) return NextResponse.json({ error: "Missing bookingId" }, { status: 400 });

  const access = await canAccessBooking(bookingId, user);
  if (!access.allowed || !access.booking) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const workspace = await getConsultationWorkspace(bookingId);
  return NextResponse.json({ booking: access.booking, ...workspace });
}

export async function POST(req: NextRequest) {
  const user = await getAstrologerSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = reportUpsertSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: extractFirstZodError(parsed.error.issues).message }, { status: 400 });
    }

    const access = await canAccessBooking(parsed.data.booking_id, user);
    if (!access.allowed || !access.booking) {
      return NextResponse.json({ error: "Forbidden: not assigned to this booking" }, { status: 403 });
    }

    const report = await upsertConsultationReport({
      booking_id: parsed.data.booking_id,
      actor: user,
      title: parsed.data.title,
      summary: parsed.data.summary,
      interpretation: parsed.data.interpretation,
      recommendations: parsed.data.recommendations ?? null,
      private_notes: parsed.data.private_notes ?? null,
      publish: parsed.data.publish,
    });

    if (parsed.data.publish) {
      await updateBookingAdmin(parsed.data.booking_id, { status: "completed" }, user, "Report published");
      if (access.booking.customer) {
        const locale = access.booking.locale || "th";
        const msg = buildBookingNotification({
          templateKey: "report_published",
          locale,
          customerName: access.booking.customer.full_name,
          referenceCode: access.booking.reference_code,
          serviceName:
            locale === "en"
              ? access.booking.service?.name_en || "Consultation"
              : access.booking.service?.name_th || "คำปรึกษา",
          appointmentDate: access.booking.appointment_date,
          appointmentTime: access.booking.appointment_time,
        });
        const dispatch = await dispatchNotification({
          recipientAddress: access.booking.customer.email,
          channel: "email",
          templateKey: "report_published",
          locale,
          subject: msg.subject,
          body: msg.body,
        });
        await saveNotification({
          recipient_user_id: access.booking.customer.user_id ?? null,
          recipient_address: access.booking.customer.email,
          channel: "email",
          template_key: "report_published",
          locale,
          subject: msg.subject,
          body: msg.body,
          mode: dispatch.mode,
          status: dispatch.status,
          provider_message_id: dispatch.providerMessageId,
        });
      }
    }

    return NextResponse.json({ ok: true, report });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "บันทึกรายงานไม่สำเร็จ" }, { status: 400 });
  }
}
