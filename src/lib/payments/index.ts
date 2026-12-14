import { MockSandboxPaymentProvider } from "./mockProvider";
import { StripePaymentProvider } from "./stripeProvider";
import type { PaymentProvider } from "./types";

export function getPaymentProvider(): PaymentProvider {
  const configured = (process.env.PAYMENT_PROVIDER || "mock").toLowerCase();
  if (configured === "stripe") {
    const stripeProvider = new StripePaymentProvider();
    if (stripeProvider.isConfigured()) {
      return stripeProvider;
    }
    console.warn("PAYMENT_PROVIDER=stripe requested but STRIPE_SECRET_KEY is missing; falling back to MockSandboxPaymentProvider.");
  }
  return new MockSandboxPaymentProvider();
}

export function getPaymentProviderInfo() {
  const stripe = new StripePaymentProvider();
  const active = getPaymentProvider();
  return {
    activeProvider: active.name,
    stripeReady: stripe.isConfigured(),
    publishableKey: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || null,
  };
}

export * from "./types";
export * from "./mockProvider";
export * from "./stripeProvider";
