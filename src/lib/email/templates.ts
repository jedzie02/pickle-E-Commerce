import { getBrandConfig } from "@/lib/brand";
import { formatPhp } from "@/lib/utils/currency";
import type { AdminOrderDetail } from "@/lib/services/order.service";

export function escapeHtml(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatAddressHtml(order: AdminOrderDetail): string {
  const addr = order.shipping_address_snapshot;
  const street = addr.streetLine2
    ? `${addr.streetLine1}, ${addr.streetLine2}`
    : addr.streetLine1;
  return [
    escapeHtml(addr.recipientName),
    escapeHtml(addr.phone),
    escapeHtml(street),
    escapeHtml(
      `Brgy. ${addr.barangay}, ${addr.city}, ${addr.province} ${addr.postalCode}`
    ),
  ].join("<br/>");
}

function formatAddressText(order: AdminOrderDetail): string {
  const addr = order.shipping_address_snapshot;
  const street = addr.streetLine2
    ? `${addr.streetLine1}, ${addr.streetLine2}`
    : addr.streetLine1;
  return `${addr.recipientName} | ${addr.phone} | ${street}, Brgy. ${addr.barangay}, ${addr.city}, ${addr.province} ${addr.postalCode}`;
}

function buildItemsRowsHtml(order: AdminOrderDetail): string {
  return order.items
    .map(
      (item) => `
      <tr>
        <td style="padding:8px 0;border-bottom:1px solid #DCE2DC;font-size:14px;color:#0E2439;">
          <strong>${escapeHtml(item.product_name)}</strong><br/>
          <span style="font-size:12px;color:#5A6772;">${escapeHtml(item.variant_title)} · SKU: ${escapeHtml(item.sku)} · Qty: ${item.quantity}</span>
        </td>
        <td style="padding:8px 0;border-bottom:1px solid #DCE2DC;text-align:right;font-family:monospace;font-size:14px;color:#0E2439;">
          ${escapeHtml(formatPhp(item.line_total_centavos))}
        </td>
      </tr>`
    )
    .join("");
}

function buildItemsText(order: AdminOrderDetail): string {
  return order.items
    .map(
      (item) =>
        `- ${item.quantity}x ${item.product_name} (${item.variant_title} | SKU: ${item.sku}) — ${formatPhp(item.line_total_centavos)}`
    )
    .join("\n");
}

export function resolveOrderTrackingUrl(
  order: Pick<AdminOrderDetail, "id" | "guest_access_token">,
  siteUrl: string
): string {
  const base = siteUrl.replace(/\/+$/, "");
  if (order.guest_access_token) {
    return `${base}/orders/track?orderId=${encodeURIComponent(order.id)}&token=${encodeURIComponent(order.guest_access_token)}`;
  }
  return `${base}/account/orders/${encodeURIComponent(order.id)}`;
}

export function buildGcashVerifiedEmail(
  order: AdminOrderDetail,
  siteUrl: string
): { subject: string; html: string; text: string } {
  const storeName = getBrandConfig().name;
  const escapedStoreName = escapeHtml(storeName);
  const orderUrl = resolveOrderTrackingUrl(order, siteUrl);
  const ref = order.gcash_reference_number ?? "Verified";
  const total = formatPhp(order.total_centavos);
  const subject = `GCash Payment Verified — Order ${order.order_number} | ${storeName}`;

  const html = `
  <div style="font-family:system-ui,-apple-system,sans-serif;background:#F7F8F5;padding:24px;color:#0E2439;">
    <div style="max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid #DCE2DC;border-radius:8px;padding:24px;">
      <p style="margin:0 0 8px;font-size:12px;font-weight:700;color:#1B5E3F;text-transform:uppercase;">${escapedStoreName}</p>
      <h1 style="margin:0 0 12px;font-size:22px;color:#0E2439;">GCash Payment Verified</h1>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.5;color:#5A6772;">
        Thank you for your order! Your GCash QR payment has been verified and your gear is now being prepared for dispatch.
      </p>
      <div style="background:#F7F8F5;border:1px solid #DCE2DC;border-radius:6px;padding:12px 16px;margin-bottom:16px;font-size:14px;">
        <div><strong>Order Number:</strong> <span style="font-family:monospace;">${escapeHtml(order.order_number)}</span></div>
        <div><strong>GCash Reference:</strong> <span style="font-family:monospace;">${escapeHtml(ref)}</span></div>
        <div><strong>Total Paid:</strong> <span style="font-family:monospace;color:#1B5E3F;font-weight:700;">${escapeHtml(total)}</span></div>
      </div>
      <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">
        ${buildItemsRowsHtml(order)}
      </table>
      <p style="margin:0 0 16px;">
        <a href="${escapeHtml(orderUrl)}" style="display:inline-block;background:#1B5E3F;color:#FFFFFF;text-decoration:none;padding:10px 18px;border-radius:6px;font-size:14px;font-weight:600;">
          View Order Status
        </a>
      </p>
      <p style="margin:0;padding-top:12px;border-top:1px solid #DCE2DC;font-size:12px;color:#5A6772;">
        <strong>30-Day Manufacturing Defect Warranty:</strong> All authentic ${escapedStoreName} gear is covered for 30 days from delivery against manufacturing defects.
      </p>
    </div>
  </div>`;

  const text = [
    `${storeName} — GCash Payment Verified`,
    ``,
    `Order Number: ${order.order_number}`,
    `GCash Reference: ${ref}`,
    `Total Paid: ${total}`,
    ``,
    `Items:`,
    buildItemsText(order),
    ``,
    `View your order: ${orderUrl}`,
    ``,
    `30-Day Manufacturing Defect Warranty: Authentic house-brand gear is covered for 30 days from delivery against manufacturing defects.`,
  ].join("\n");

  return { subject, html, text };
}

export function buildOrderShippedEmail(
  order: AdminOrderDetail,
  siteUrl: string
): { subject: string; html: string; text: string } {
  const storeName = getBrandConfig().name;
  const escapedStoreName = escapeHtml(storeName);
  const orderUrl = resolveOrderTrackingUrl(order, siteUrl);
  const courier = order.shipping_courier || "Assigned Courier";
  const tracking = order.tracking_number || "Pending tracking update";
  const subject = `Order ${order.order_number} Shipped via ${courier} | ${storeName}`;

  const html = `
  <div style="font-family:system-ui,-apple-system,sans-serif;background:#F7F8F5;padding:24px;color:#0E2439;">
    <div style="max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid #DCE2DC;border-radius:8px;padding:24px;">
      <p style="margin:0 0 8px;font-size:12px;font-weight:700;color:#1B5E3F;text-transform:uppercase;">${escapedStoreName}</p>
      <h1 style="margin:0 0 12px;font-size:22px;color:#0E2439;">Your Order Has Shipped</h1>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.5;color:#5A6772;">
        Your pickleball gear is on the way. Use the courier and tracking details below to follow your delivery.
      </p>
      <div style="background:#F7F8F5;border:1px solid #DCE2DC;border-radius:6px;padding:12px 16px;margin-bottom:16px;font-size:14px;">
        <div><strong>Order Number:</strong> <span style="font-family:monospace;">${escapeHtml(order.order_number)}</span></div>
        <div><strong>Courier:</strong> ${escapeHtml(courier)}</div>
        <div><strong>Tracking Number:</strong> <span style="font-family:monospace;font-weight:700;">${escapeHtml(tracking)}</span></div>
      </div>
      <div style="margin-bottom:16px;font-size:13px;color:#5A6772;">
        <strong style="color:#0E2439;">Shipping Address:</strong><br/>
        ${formatAddressHtml(order)}
      </div>
      <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">
        ${buildItemsRowsHtml(order)}
      </table>
      <p style="margin:0;">
        <a href="${escapeHtml(orderUrl)}" style="display:inline-block;background:#1B5E3F;color:#FFFFFF;text-decoration:none;padding:10px 18px;border-radius:6px;font-size:14px;font-weight:600;">
          Track Your Order
        </a>
      </p>
    </div>
  </div>`;

  const text = [
    `${storeName} — Order Shipped`,
    ``,
    `Order Number: ${order.order_number}`,
    `Courier: ${courier}`,
    `Tracking Number: ${tracking}`,
    ``,
    `Shipping Address: ${formatAddressText(order)}`,
    ``,
    `Items:`,
    buildItemsText(order),
    ``,
    `View your order: ${orderUrl}`,
  ].join("\n");

  return { subject, html, text };
}
