import type { SalesReportRow } from "@/lib/services/dashboard.service";
import type { AdminOrderListRow } from "@/lib/services/order.service";

export const UTF8_BOM = "\uFEFF";

export function centavosToPhpDecimal(centavos: number): string {
  return (centavos / 100).toFixed(2);
}

export function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvContent(
  headers: ReadonlyArray<string>,
  rows: ReadonlyArray<ReadonlyArray<unknown>>
): string {
  const lines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((row) => row.map(escapeCsvCell).join(",")),
  ];
  return `${UTF8_BOM}${lines.join("\r\n")}`;
}

export function formatShippingAddressLine(
  addr?: AdminOrderListRow["shipping_address_snapshot"]
): string {
  if (!addr) return "";
  const street = addr.streetLine2
    ? `${addr.streetLine1}, ${addr.streetLine2}`
    : addr.streetLine1;
  return `${street}, Brgy. ${addr.barangay}, ${addr.city}, ${addr.province} ${addr.postalCode}`;
}

export const ORDERS_CSV_HEADERS = [
  "Order Number",
  "Placed At",
  "Order Status",
  "Payment Method",
  "Payment Status",
  "GCash Reference",
  "Customer Name",
  "Email",
  "Phone",
  "Shipping Address",
  "Items & SKUs",
  "Subtotal (PHP)",
  "Shipping Fee (PHP)",
  "Total (PHP)",
  "Shipping Courier",
  "Tracking Number",
] as const;

export function buildOrdersCsv(orders: ReadonlyArray<AdminOrderListRow>): string {
  const rows = orders.map((ord) => [
    ord.order_number,
    ord.created_at,
    ord.order_status,
    ord.payment_method === "gcash_qr" ? "GCash QR" : "Card (Stripe)",
    ord.payment_status,
    ord.gcash_reference_number ?? "",
    ord.customer_name ?? "",
    ord.customer_email,
    ord.customer_phone ?? ord.shipping_address_snapshot?.phone ?? "",
    formatShippingAddressLine(ord.shipping_address_snapshot),
    ord.items_summary ?? "",
    centavosToPhpDecimal(ord.subtotal_centavos ?? ord.total_centavos),
    centavosToPhpDecimal(ord.shipping_fee_centavos ?? 0),
    centavosToPhpDecimal(ord.total_centavos),
    ord.shipping_courier ?? "",
    ord.tracking_number ?? "",
  ]);

  return buildCsvContent(ORDERS_CSV_HEADERS, rows);
}

export const SALES_REPORT_CSV_HEADERS = [
  "Date (UTC)",
  "Paid Orders",
  "Revenue (PHP)",
] as const;

export function buildSalesReportCsv(
  rows: ReadonlyArray<SalesReportRow>
): string {
  const csvRows = rows.map((row) => [
    row.date,
    row.orderCount,
    centavosToPhpDecimal(row.revenueCentavos),
  ]);

  return buildCsvContent(SALES_REPORT_CSV_HEADERS, csvRows);
}
