import { NextResponse } from "next/server";
import {
  handleStripeWebhookEvent,
  WebhookSignatureError,
} from "@/lib/services/payment.service";

/**
 * Stripe Webhook endpoint.
 * Reads raw text body (never JSON.parse before constructEvent) so Stripe's HMAC signature matches.
 */
export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("stripe-signature") ?? "";

  try {
    const result = await handleStripeWebhookEvent(rawBody, signature);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    if (err instanceof WebhookSignatureError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }

    const message =
      err instanceof Error ? err.message : "Webhook processing failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
