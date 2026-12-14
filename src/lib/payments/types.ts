export type PaymentProviderName = "MOCK" | "STRIPE";

export interface CardInput {
  cardHolder: string;
  cardNumber: string;
  expiry: string; // MM/YY
  cvv: string;
}

export interface ChargeRequest {
  bookingId: string;
  bookingCode: string;
  amount: number;
  currency: string;
  customerEmail: string;
  description: string;
  card?: CardInput;
  stripePaymentIntentId?: string;
}

export interface ChargeResult {
  success: boolean;
  provider: PaymentProviderName;
  providerTxId: string;
  status: "PAID" | "FAILED" | "PENDING";
  cardLast4?: string;
  cardBrand?: string;
  clientSecret?: string;
  errorMessage?: string;
  receipt: Record<string, unknown>;
}

export interface RefundResult {
  success: boolean;
  refundId: string;
  errorMessage?: string;
}

export interface PaymentProvider {
  readonly name: PaymentProviderName;
  isConfigured(): boolean;
  charge(req: ChargeRequest): Promise<ChargeResult>;
  refund(providerTxId: string, amount: number): Promise<RefundResult>;
}
