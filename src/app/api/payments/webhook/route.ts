import { NextRequest, NextResponse } from "next/server";
import { getPaymentProvider } from "@/lib/integrations/payment";
import { recordAuditLog } from "@/lib/db";

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-payment-signature");
  const provider = getPaymentProvider();
  const verified = await provider.verifyWebhook(rawBody, signature);

  if (!verified.verified) {
    return NextResponse.json({ error: verified.reason || "Invalid signature" }, { status: 400 });
  }

  await recordAuditLog({
    action: `payment.webhook.${verified.eventType || "unknown"}`,
    entity_type: "payment",
    entity_id: verified.checkoutId || null,
    metadata: { eventId: verified.eventId, provider: provider.name },
  });

  return NextResponse.json({ received: true, mode: provider.mode });
}
