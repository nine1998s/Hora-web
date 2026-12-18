import crypto from "crypto";
import { getSiteUrl } from "@/lib/config";

export type PaymentMode = "sandbox" | "live";

export interface CheckoutInput {
  bookingId: string;
  referenceCode: string;
  amountThb: number;
  customerEmail: string;
  description: string;
  locale: "th" | "en";
}

export interface CheckoutResult {
  provider: string;
  mode: PaymentMode;
  checkoutId: string;
  checkoutUrl: string;
  status: "pending" | "requires_action";
  note: string;
}

export interface WebhookVerificationResult {
  verified: boolean;
  eventType?: "payment.paid" | "payment.failed" | "payment.refunded";
  checkoutId?: string;
  eventId?: string;
  reason?: string;
}

export interface PaymentProvider {
  readonly name: string;
  readonly mode: PaymentMode;
  createCheckout(input: CheckoutInput): Promise<CheckoutResult>;
  verifyWebhook(rawBody: string, signature: string | null): Promise<WebhookVerificationResult>;
}

/**
 * Sandbox / mock adapter used when no live payment credentials (Stripe/Omise/PromptPay)
 * are configured. NEVER marks a payment as live-paid without explicit webhook verification.
 */
export class SandboxPaymentProvider implements PaymentProvider {
  readonly name = "sandbox";
  readonly mode: PaymentMode = "sandbox";

  async createCheckout(input: CheckoutInput): Promise<CheckoutResult> {
    const checkoutId = `sbx_chk_${crypto.randomBytes(8).toString("hex")}`;
    const base = getSiteUrl();
    return {
      provider: this.name,
      mode: "sandbox",
      checkoutId,
      checkoutUrl: `${base}/${input.locale}/account/bookings?sandbox_checkout=${checkoutId}&ref=${encodeURIComponent(input.referenceCode)}`,
      status: "requires_action",
      note: "Sandbox mode: No real charge is created. Configure PAYMENT_PROVIDER & PAYMENT_SECRET_KEY for live checkout.",
    };
  }

  async verifyWebhook(rawBody: string, signature: string | null): Promise<WebhookVerificationResult> {
    const secret = process.env.PAYMENT_WEBHOOK_SECRET?.trim();
    if (!secret) {
      return { verified: false, reason: "PAYMENT_WEBHOOK_SECRET is not configured" };
    }
    if (!signature) {
      return { verified: false, reason: "Missing webhook signature header" };
    }
    const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
    const a = Buffer.from(signature, "utf8");
    const b = Buffer.from(expected, "utf8");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return { verified: false, reason: "Invalid webhook signature" };
    }
    try {
      const parsed = JSON.parse(rawBody) as {
        id?: string;
        type?: "payment.paid" | "payment.failed" | "payment.refunded";
        checkoutId?: string;
      };
      return {
        verified: true,
        eventId: parsed.id || `evt_${Date.now()}`,
        eventType: parsed.type,
        checkoutId: parsed.checkoutId,
      };
    } catch {
      return { verified: false, reason: "Malformed JSON payload" };
    }
  }
}

export function getPaymentProvider(): PaymentProvider {
  // Extensible factory: plug in Stripe or Omise adapters when credentials are supplied
  return new SandboxPaymentProvider();
}

export function isLivePaymentConfigured(): boolean {
  return Boolean(process.env.PAYMENT_PROVIDER && process.env.PAYMENT_SECRET_KEY);
}
