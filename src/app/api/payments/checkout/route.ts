import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getBookingById, getCustomerForUser, savePaymentRecord } from "@/lib/db";
import { getPaymentProvider } from "@/lib/integrations/payment";

export async function POST(req: NextRequest) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { booking_id } = (await req.json()) as { booking_id?: string };
    if (!booking_id) return NextResponse.json({ error: "Missing booking_id" }, { status: 400 });

    const booking = await getBookingById(booking_id);
    if (!booking) return NextResponse.json({ error: "Booking not found" }, { status: 404 });

    const isAdmin = user.roles.includes("admin") || user.roles.includes("super_admin");
    const customer = await getCustomerForUser(user);
    if (!isAdmin && (!customer || booking.customer_id !== customer.id)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const amount = booking.quoted_price_thb ?? booking.service?.price_thb ?? null;
    if (amount === null || amount <= 0) {
      return NextResponse.json(
        { error: "ยังไม่ได้กำหนดอัตราค่าบริการสำหรับรายการนี้ กรุณารอทีมงานยืนยันราคา" },
        { status: 400 }
      );
    }

    const provider = getPaymentProvider();
    const checkout = await provider.createCheckout({
      bookingId: booking.id,
      referenceCode: booking.reference_code,
      amountThb: amount,
      customerEmail: booking.customer?.email || user.email,
      description: booking.service?.name_en || "Astrology Consultation",
      locale: booking.locale || "th",
    });

    const record = await savePaymentRecord({
      booking_id: booking.id,
      provider: checkout.provider,
      provider_mode: checkout.mode,
      provider_checkout_id: checkout.checkoutId,
      amount_thb: amount,
      currency: "THB",
      status: checkout.status,
      checkout_url: checkout.checkoutUrl,
      paid_at: null,
      refunded_at: null,
    });

    return NextResponse.json({ ok: true, payment: record, note: checkout.note });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "สร้างรายการชำระเงินไม่สำเร็จ" }, { status: 400 });
  }
}
