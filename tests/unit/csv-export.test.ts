import { describe, expect, it, vi } from "vitest";
import {
  ORDERS_CSV_HEADERS,
  SALES_REPORT_CSV_HEADERS,
  UTF8_BOM,
  buildOrdersCsv,
  buildSalesReportCsv,
  centavosToPhpDecimal,
  escapeCsvCell,
} from "@/lib/csv-export";

const { eqCalls, inCalls } = vi.hoisted(() => ({
  eqCalls: [] as Array<[string, unknown]>,
  inCalls: [] as Array<[string, unknown]>,
}));

vi.mock("@/lib/services/auth.service", () => ({
  requireAdmin: async () => ({ userId: "admin-1", email: "admin@test.ph" }),
  ForbiddenError: class ForbiddenError extends Error {},
}));

vi.mock("@/lib/supabase/server", () => ({
  createServerSupabaseClient: async () => ({
    from: () => {
      const builder = {
        select: () => builder,
        order: () => builder,
        limit: () => builder,
        eq: (col: string, val: unknown) => {
          eqCalls.push([col, val]);
          return builder;
        },
        in: (col: string, val: unknown) => {
          inCalls.push([col, val]);
          return builder;
        },
        then: (resolve: (res: { data: unknown[]; error: null }) => void) =>
          resolve({ data: [], error: null }),
      };
      return builder;
    },
  }),
}));

import { listAdminOrders } from "@/lib/services/order.service";

describe("csv-export utilities", () => {
  it("escapes commas, double quotes, and newlines and converts centavos to PHP decimals", () => {
    expect(escapeCsvCell('Unit 4, "BGC"\nTaguig')).toBe(
      '"Unit 4, ""BGC""\nTaguig"'
    );
    expect(centavosToPhpDecimal(499900)).toBe("4999.00");
    expect(centavosToPhpDecimal(15000)).toBe("150.00");
  });

  it("builds Orders CSV with UTF-8 BOM, required headers, and escaped fields", () => {
    const csv = buildOrdersCsv([
      {
        id: "ord-1",
        order_number: "PB-20261210-123456",
        order_status: "pending",
        payment_status: "pending_verification",
        payment_method: "gcash_qr",
        gcash_reference_number: "0012345678901",
        customer_name: 'Juan "Ace" Dela Cruz',
        customer_email: "juan@example.ph",
        customer_phone: "09171234567",
        subtotal_centavos: 649000,
        shipping_fee_centavos: 0,
        total_centavos: 649000,
        shipping_address_snapshot: {
          recipientName: "Juan Dela Cruz",
          phone: "09171234567",
          streetLine1: "28th St, High St",
          barangay: "Fort Bonifacio",
          city: "Taguig",
          province: "Metro Manila",
          postalCode: "1634",
        },
        items_summary: '1x Aero Carbon 16mm (4.25" | SKU: DS-AERO-425)',
        created_at: "2026-12-10T10:00:00Z",
        shipping_courier: "J&T Express",
        tracking_number: "JT-998877",
      },
    ]);

    expect(csv.startsWith(UTF8_BOM)).toBe(true);
    const [headerLine, dataLine] = csv.slice(1).split("\r\n");
    expect(headerLine).toBe(ORDERS_CSV_HEADERS.join(","));
    expect(dataLine).toContain("PB-20261210-123456");
    expect(dataLine).toContain("GCash QR");
    expect(dataLine).toContain("pending_verification");
    expect(dataLine).toContain("0012345678901");
    expect(dataLine).toContain('"Juan ""Ace"" Dela Cruz"');
    expect(dataLine).toContain("6490.00");
  });

  it("builds Sales Report CSV with UTF-8 BOM and decimal PHP revenue", () => {
    const csv = buildSalesReportCsv([
      { date: "2026-12-10", orderCount: 3, revenueCentavos: 1295000 },
    ]);

    expect(csv.startsWith(UTF8_BOM)).toBe(true);
    const [headerLine, dataLine] = csv.slice(1).split("\r\n");
    expect(headerLine).toBe(SALES_REPORT_CSV_HEADERS.join(","));
    expect(dataLine).toBe("2026-12-10,3,12950.00");
  });
});

describe("pending_verification order filtering", () => {
  it("filters listAdminOrders by payment_status = pending_verification when requested", async () => {
    eqCalls.length = 0;
    inCalls.length = 0;

    await listAdminOrders({ paymentStatus: "pending_verification" });

    expect(eqCalls).toContainEqual(["payment_status", "pending_verification"]);
  });
});
