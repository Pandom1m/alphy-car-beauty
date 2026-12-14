import Stripe from "stripe";
import type { ChargeRequest, ChargeResult, PaymentProvider, RefundResult } from "./types";

export class StripePaymentProvider implements PaymentProvider {
  readonly name = "STRIPE" as const;

  isConfigured(): boolean {
    const key = process.env.STRIPE_SECRET_KEY;
    return typeof key === "string" && key.startsWith("sk_");
  }

  private getClient(): Stripe {
    if (!this.isConfigured()) {
      throw new Error("STRIPE_SECRET_KEY is not configured in environment");
    }
    return new Stripe(process.env.STRIPE_SECRET_KEY!);
  }

  async charge(req: ChargeRequest): Promise<ChargeResult> {
    const stripe = this.getClient();
    const unitAmount = Math.max(50, Math.round(req.amount * 100));

    // If confirming an existing PaymentIntent created on frontend
    if (req.stripePaymentIntentId) {
      const pi = await stripe.paymentIntents.retrieve(req.stripePaymentIntentId);
      const paid = pi.status === "succeeded";
      return {
        success: paid,
        provider: "STRIPE",
        providerTxId: pi.id,
        status: paid ? "PAID" : pi.status === "processing" ? "PENDING" : "FAILED",
        clientSecret: pi.client_secret ?? undefined,
        receipt: {
          merchant: "Alphy Car Beauty",
          mode: "STRIPE",
          paymentIntentId: pi.id,
          bookingCode: req.bookingCode,
          amount: req.amount,
          currency: req.currency,
          paidAt: new Date().toISOString(),
        },
        errorMessage: paid ? undefined : `Stripe status: ${pi.status}`,
      };
    }

    // Create a Stripe PaymentIntent (supports automatic payment methods in test/live mode)
    const intent = await stripe.paymentIntents.create({
      amount: unitAmount,
      currency: req.currency.toLowerCase(),
      receipt_email: req.customerEmail,
      description: `Alphy Car Beauty — ${req.bookingCode}: ${req.description}`,
      metadata: {
        bookingId: req.bookingId,
        bookingCode: req.bookingCode,
      },
      automatic_payment_methods: { enabled: true },
    });

    return {
      success: true,
      provider: "STRIPE",
      providerTxId: intent.id,
      status: "PENDING",
      clientSecret: intent.client_secret ?? undefined,
      receipt: {
        merchant: "Alphy Car Beauty",
        mode: "STRIPE",
        paymentIntentId: intent.id,
        bookingCode: req.bookingCode,
      },
    };
  }

  async refund(providerTxId: string, amount: number): Promise<RefundResult> {
    try {
      const stripe = this.getClient();
      const refund = await stripe.refunds.create({
        payment_intent: providerTxId,
        amount: Math.round(amount * 100),
      });
      return { success: true, refundId: refund.id };
    } catch (err) {
      return {
        success: false,
        refundId: "",
        errorMessage: err instanceof Error ? err.message : "Stripe refund failed",
      };
    }
  }
}
