import { describe, expect, it } from "vitest";
import { safeReleaseExpiredReservations } from "@/lib/services/inventory.service";

describe("safeReleaseExpiredReservations", () => {
  it("returns 0 gracefully instead of throwing when sweep fails", async () => {
    const count = await safeReleaseExpiredReservations(async () => {
      throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY");
    });
    expect(count).toBe(0);
  });

  it("returns released order count when sweep succeeds", async () => {
    const count = await safeReleaseExpiredReservations(async () => 3);
    expect(count).toBe(3);
  });
});
