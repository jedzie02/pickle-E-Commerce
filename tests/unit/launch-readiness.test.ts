import { describe, expect, it } from "vitest";
import {
  generateGuestAccessToken,
  isMatchingGuestToken,
} from "@/lib/services/order.service";
import { resolveOrderTrackingUrl } from "@/lib/email/templates";
import {
  checkoutSubmitSchema,
  gcashSubmissionSchema,
  trackOrderLookupSchema,
} from "@/lib/validators/checkout.validator";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
} from "@/lib/validators/auth.validator";
import robots from "@/app/robots";

describe("guest checkout token helpers", () => {
  it("generates 64-char hex tokens and verifies them in constant time", () => {
    const token = generateGuestAccessToken();
    expect(token).toMatch(/^[a-f0-9]{64}$/);
    expect(isMatchingGuestToken(token, token)).toBe(true);
    const mutated = token.slice(0, -1) + (token.endsWith("0") ? "1" : "0");
    expect(isMatchingGuestToken(token, mutated)).toBe(false);
    expect(isMatchingGuestToken("short", "short")).toBe(false);
    expect(isMatchingGuestToken(null, token)).toBe(false);
  });
});

describe("tokenized email tracking URLs", () => {
  it("uses /orders/track with token for guest orders and /account/orders for signed-in orders", () => {
    expect(
      resolveOrderTrackingUrl(
        { id: "ord-guest", guest_access_token: "a".repeat(64) },
        "https://dinkandsmash.ph/"
      )
    ).toBe(
      `https://dinkandsmash.ph/orders/track?orderId=ord-guest&token=${"a".repeat(64)}`
    );

    expect(
      resolveOrderTrackingUrl(
        { id: "ord-user", guest_access_token: null },
        "https://dinkandsmash.ph/"
      )
    ).toBe("https://dinkandsmash.ph/account/orders/ord-user");
  });
});

describe("guest checkout & track order validators", () => {
  it("accepts valid guest checkout payload and rejects invalid guest email", () => {
    const base = {
      items: [{ variantId: "00000000-0000-4000-8000-000000000001", quantity: 1 }],
      shippingAddress: {
        recipientName: "Juan Dela Cruz",
        phone: "09171234567",
        streetLine1: "Unit 5B, 28th St",
        barangay: "Fort Bonifacio",
        city: "Taguig",
        province: "Metro Manila",
        postalCode: "1634",
      },
      paymentMethod: "gcash_qr" as const,
    };

    expect(
      checkoutSubmitSchema.safeParse({ ...base, guestEmail: "juan@example.ph" })
        .success
    ).toBe(true);

    expect(
      checkoutSubmitSchema.safeParse({ ...base, guestEmail: "not-an-email" })
        .success
    ).toBe(false);
  });

  it("validates guestToken on GCash proof submission and order lookup", () => {
    expect(
      gcashSubmissionSchema.safeParse({
        orderId: "00000000-0000-4000-8000-000000000001",
        referenceNumber: "1234567890123",
        guestToken: "b".repeat(64),
      }).success
    ).toBe(true);

    expect(
      trackOrderLookupSchema.safeParse({
        orderNumber: "PB-20261211-ABC123",
        email: "guest@example.ph",
      }).success
    ).toBe(true);
  });
});

describe("password reset validators", () => {
  it("validates forgot-password email and matching reset passwords", () => {
    expect(
      forgotPasswordSchema.safeParse({ email: "PLAYER@Example.PH" })
    ).toEqual({
      success: true,
      data: { email: "player@example.ph" },
    });

    expect(
      resetPasswordSchema.safeParse({
        password: "newpassword123",
        confirmPassword: "differentpassword",
      }).success
    ).toBe(false);

    expect(
      resetPasswordSchema.safeParse({
        password: "newpassword123",
        confirmPassword: "newpassword123",
      }).success
    ).toBe(true);
  });
});

describe("robots.ts launch rules", () => {
  it("disallows private routes and exposes sitemap", () => {
    const config = robots();
    const rules = Array.isArray(config.rules) ? config.rules[0] : config.rules;
    const disallow = Array.isArray(rules?.disallow) ? rules.disallow : [];
    expect(disallow).toContain("/admin");
    expect(disallow).toContain("/account");
    expect(disallow).toContain("/checkout");
    expect(disallow).toContain("/orders/track");
    expect(config.sitemap).toMatch(/\/sitemap\.xml$/);
  });
});
