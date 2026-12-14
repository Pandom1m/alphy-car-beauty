import crypto from "crypto";
import type { ChargeRequest, ChargeResult, PaymentProvider, RefundResult } from "./types";

export function luhnCheck(rawDigits: string): boolean {
  const digits = rawDigits.replace(/\D/g, "");
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = parseInt(digits[i], 10);
    if (shouldDouble) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

export function detectCardBrand(digits: string): string {
  if (/^4/.test(digits)) return "VISA";
  if (/^5[1-5]/.test(digits) || /^2[2-7]/.test(digits)) return "MASTERCARD";
  if (/^3[47]/.test(digits)) return "AMEX";
  if (/^9792/.test(digits) || /^65/.test(digits)) return "TROY";
  return "CARD";
}

export function validateExpiry(expiry: string): boolean {
  const match = /^(\d{2})\/(\d{2})$/.exec(expiry.trim());
  if (!match) return false;
  const month = parseInt(match[1], 10);
  const year = 2000 + parseInt(match[2], 10);
  if (month < 1 || month > 12) return false;
  const now = new Date();
  const expEnd = new Date(year, month, 0, 23, 59, 59);
  return expEnd.getTime() >= now.getTime();
}

export class MockSandboxPaymentProvider implements PaymentProvider {
  readonly name = "MOCK" as const;

  isConfigured(): boolean {
    return true;
  }

  async charge(req: ChargeRequest): Promise<ChargeResult> {
    const txId = `TX-MOCK-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;

    if (req.amount === 0) {
      return {
        success: true,
        provider: "MOCK",
        providerTxId: txId,
        status: "PAID",
        cardLast4: "0000",
        cardBrand: "LOYALTY",
        receipt: {
          merchant: "Alphy Car Beauty",
          mode: "MOCK_SANDBOX",
          bookingCode: req.bookingCode,
          description: req.description,
          amount: 0,
          currency: req.currency,
          paidAt: new Date().toISOString(),
        },
      };
    }

    if (!req.card) {
      return {
        success: false,
        provider: "MOCK",
        providerTxId: txId,
        status: "FAILED",
        errorMessage: "Card details are required",
        receipt: {},
      };
    }

    const digits = req.card.cardNumber.replace(/\D/g, "");
    const cvv = req.card.cvv.replace(/\D/g, "");

    if (!req.card.cardHolder || req.card.cardHolder.trim().length < 2) {
      return {
        success: false,
        provider: "MOCK",
        providerTxId: txId,
        status: "FAILED",
        errorMessage: "Invalid cardholder name",
        receipt: {},
      };
    }

    // Explicit test decline card (matches Stripe's official decline test card)
    if (digits === "4000000000000002") {
      return {
        success: false,
        provider: "MOCK",
        providerTxId: txId,
        status: "FAILED",
        cardLast4: "0002",
        cardBrand: "VISA",
        errorMessage: "Card declined: Insufficient funds (Test Simulation)",
        receipt: { declined: true, reason: "insufficient_funds" },
      };
    }

    if (!luhnCheck(digits)) {
      return {
        success: false,
        provider: "MOCK",
        providerTxId: txId,
        status: "FAILED",
        errorMessage: "Invalid card number (Luhn verification failed)",
        receipt: {},
      };
    }

    if (!validateExpiry(req.card.expiry)) {
      return {
        success: false,
        provider: "MOCK",
        providerTxId: txId,
        status: "FAILED",
        errorMessage: "Card expiry date is invalid or expired (use MM/YY)",
        receipt: {},
      };
    }

    if (cvv.length < 3 || cvv.length > 4) {
      return {
        success: false,
        provider: "MOCK",
        providerTxId: txId,
        status: "FAILED",
        errorMessage: "Invalid CVV security code",
        receipt: {},
      };
    }

    const cardLast4 = digits.slice(-4);
    const cardBrand = detectCardBrand(digits);

    return {
      success: true,
      provider: "MOCK",
      providerTxId: txId,
      status: "PAID",
      cardLast4,
      cardBrand,
      receipt: {
        merchant: "Alphy Car Beauty",
        address: "Mutlukent Mah. 1920. Cadde No: 45/A, Beysukent, Çankaya / ANKARA",
        mode: "MOCK_SANDBOX",
        bookingCode: req.bookingCode,
        customerEmail: req.customerEmail,
        description: req.description,
        amount: req.amount,
        currency: req.currency,
        cardBrand,
        cardLast4,
        paidAt: new Date().toISOString(),
      },
    };
  }

  async refund(providerTxId: string, amount: number): Promise<RefundResult> {
    return {
      success: true,
      refundId: `RF-MOCK-${providerTxId.slice(-6)}-${Math.round(amount)}`,
    };
  }
}
