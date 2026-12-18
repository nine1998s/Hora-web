import type { Locale } from "@/lib/i18n";

export interface NotificationPayload {
  recipientAddress: string;
  channel: "email" | "line";
  templateKey: "booking_received" | "booking_status_changed" | "booking_reminder" | "report_published";
  locale: Locale;
  subject: string;
  body: string;
}

export interface NotificationDispatchResult {
  mode: "mock" | "live";
  status: "sent" | "failed" | "mock_logged";
  providerMessageId: string | null;
  note: string;
}

export function buildBookingNotification(params: {
  templateKey: NotificationPayload["templateKey"];
  locale: Locale;
  customerName: string;
  referenceCode: string;
  serviceName: string;
  appointmentDate: string;
  appointmentTime: string;
  statusLabel?: string;
}): { subject: string; body: string } {
  const { templateKey, locale, customerName, referenceCode, serviceName, appointmentDate, appointmentTime, statusLabel } = params;
  if (locale === "en") {
    if (templateKey === "booking_received") {
      return {
        subject: `[ARMKANGHORA] Booking Request Received (${referenceCode})`,
        body: `Dear ${customerName}, we received your request for ${serviceName} on ${appointmentDate} at ${appointmentTime} (Asia/Bangkok). Reference: ${referenceCode}. Our team will confirm shortly.`,
      };
    }
    if (templateKey === "report_published") {
      return {
        subject: `[ARMKANGHORA] Your Consultation Report is Ready (${referenceCode})`,
        body: `Dear ${customerName}, your consultation report for ${serviceName} (${referenceCode}) has been published in your member portal.`,
      };
    }
    return {
      subject: `[ARMKANGHORA] Booking Update (${referenceCode})`,
      body: `Dear ${customerName}, your booking ${referenceCode} (${serviceName}) status is now: ${statusLabel || "updated"}.`,
    };
  }

  if (templateKey === "booking_received") {
    return {
      subject: `[ARMKANGHORA] ได้รับคำขอนัดหมายแล้ว (${referenceCode})`,
      body: `เรียนคุณ ${customerName} ระบบได้รับคำขอนัดหมายบริการ "${serviceName}" วันที่ ${appointmentDate} เวลา ${appointmentTime} น. (Asia/Bangkok) รหัสอ้างอิง ${referenceCode} ทีมงานจะติดต่อกลับเพื่อยืนยันรอบนัดหมาย`,
    };
  }
  if (templateKey === "report_published") {
    return {
      subject: `[ARMKANGHORA] รายงานคำพยากรณ์ของคุณพร้อมอ่านแล้ว (${referenceCode})`,
      body: `เรียนคุณ ${customerName} รายงานคำพยากรณ์สำหรับบริการ "${serviceName}" (${referenceCode}) ได้รับการเผยแพร่ในพอร์ทัลส่วนตัวของคุณแล้ว`,
    };
  }
  return {
    subject: `[ARMKANGHORA] อัปเดตสถานะการจอง (${referenceCode})`,
    body: `เรียนคุณ ${customerName} สถานะการจอง ${referenceCode} (${serviceName}) ถูกอัปเดตเป็น: ${statusLabel || "อัปเดตแล้ว"}`,
  };
}

/**
 * Dispatches notification through configured provider or logs honestly as `mock_logged`.
 * Never claims a real email/LINE message was delivered without provider confirmation.
 */
export async function dispatchNotification(
  payload: NotificationPayload
): Promise<NotificationDispatchResult> {
  if (payload.channel === "email" && process.env.RESEND_API_KEY && process.env.EMAIL_FROM) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM,
          to: [payload.recipientAddress],
          subject: payload.subject,
          text: payload.body,
        }),
      });
      if (!res.ok) {
        return { mode: "live", status: "failed", providerMessageId: null, note: `HTTP ${res.status}` };
      }
      const data = (await res.json()) as { id?: string };
      return { mode: "live", status: "sent", providerMessageId: data.id || null, note: "Delivered via Resend" };
    } catch {
      return { mode: "live", status: "failed", providerMessageId: null, note: "Network error sending email" };
    }
  }

  return {
    mode: "mock",
    status: "mock_logged",
    providerMessageId: null,
    note: `Mock mode: ${payload.channel} provider is not configured. Recorded in notifications log without external delivery.`,
  };
}

export function isLiveEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}
