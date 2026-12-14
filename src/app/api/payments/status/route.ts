import { NextResponse } from "next/server";
import { getPaymentProviderInfo } from "@/lib/payments";

export async function GET() {
  return NextResponse.json(getPaymentProviderInfo());
}
