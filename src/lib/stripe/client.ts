import Stripe from "stripe";

let stripeInstance: Stripe | null = null;

/**
 * Returns a server-only Stripe SDK instance.
 * Never import this file in Client Components ("use client").
 */
export function getStripeClient(): Stripe {
  if (typeof window !== "undefined") {
    throw new Error("getStripeClient must never run in the browser");
  }

  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey || secretKey === "sk_test_your_key") {
    throw new Error(
      "Missing STRIPE_SECRET_KEY in environment variables (.env.local)."
    );
  }

  if (!stripeInstance) {
    stripeInstance = new Stripe(secretKey);
  }

  return stripeInstance;
}
