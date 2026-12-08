"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { hydrateCartAction } from "@/app/actions/cart.actions";
import { placeOrderAction } from "@/app/actions/checkout.actions";
import type { CartValidationResult } from "@/lib/services/cart.service";
import { formatPhp } from "@/lib/utils/currency";
import { useCart } from "@/components/cart/CartProvider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ShippingAddress } from "@/types/domain.types";

function estimateShippingCentavos(province: string, subtotalCentavos: number): number {
  if (subtotalCentavos >= 300000) return 0;
  const p = province.trim().toLowerCase();
  if (p.includes("metro manila") || p.includes("ncr") || p.includes("national capital")) {
    return 15000;
  }
  return 25000;
}

export function CheckoutForm({
  savedAddresses,
  customerEmail,
}: {
  savedAddresses: ShippingAddress[];
  customerEmail: string;
}) {
  const router = useRouter();
  const { items, isHydrated, acknowledgePriceChanges, clearCart } = useCart();

  const defaultAddr = savedAddresses.find((a) => a.is_default) ?? savedAddresses[0];

  const [recipientName, setRecipientName] = useState(
    defaultAddr?.recipient_name ?? ""
  );
  const [phone, setPhone] = useState(defaultAddr?.phone ?? "");
  const [streetLine1, setStreetLine1] = useState(
    defaultAddr?.street_line1 ?? ""
  );
  const [streetLine2, setStreetLine2] = useState(
    defaultAddr?.street_line2 ?? ""
  );
  const [barangay, setBarangay] = useState(defaultAddr?.barangay ?? "");
  const [city, setCity] = useState(defaultAddr?.city ?? "");
  const [province, setProvince] = useState(
    defaultAddr?.province ?? "Metro Manila"
  );
  const [postalCode, setPostalCode] = useState(defaultAddr?.postal_code ?? "");
  const [saveAddress, setSaveAddress] = useState(savedAddresses.length === 0);
  const [customerNotes, setCustomerNotes] = useState("");

  const [validated, setValidated] = useState<CartValidationResult | null>(null);
  const [validatedKey, setValidatedKey] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cartKey = useMemo(() => JSON.stringify(items), [items]);
  const loadingCart =
    isHydrated && items.length > 0 && validatedKey !== cartKey && !error;

  useEffect(() => {
    if (!isHydrated || items.length === 0) return;
    let cancelled = false;
    hydrateCartAction(items)
      .then((res) => {
        if (!cancelled) {
          setValidated(res);
          setValidatedKey(cartKey);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to verify cart.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [items, isHydrated, cartKey]);

  const subtotal = validated?.subtotalCentavos ?? 0;
  const hasPriceChanges = Boolean(
    validated?.items.some((item) => item.priceChanged)
  );
  const estimatedShipping = useMemo(
    () => estimateShippingCentavos(province, subtotal),
    [province, subtotal]
  );
  const estimatedTotal = subtotal + estimatedShipping;

  function handleAcknowledgePrices() {
    if (!validated) return;
    const map: Record<string, number> = {};
    for (const item of validated.items) {
      map[item.variantId] = item.unitPriceCentavos;
    }
    acknowledgePriceChanges(map);
  }

  function applySavedAddress(addr: ShippingAddress) {
    setRecipientName(addr.recipient_name);
    setPhone(addr.phone);
    setStreetLine1(addr.street_line1);
    setStreetLine2(addr.street_line2 ?? "");
    setBarangay(addr.barangay);
    setCity(addr.city);
    setProvince(addr.province);
    setPostalCode(addr.postal_code);
    setSaveAddress(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validated?.canCheckout) return;

    setSubmitting(true);
    setError(null);

    const res = await placeOrderAction({
      items,
      shippingAddress: {
        recipientName,
        phone,
        streetLine1,
        streetLine2,
        barangay,
        city,
        province,
        postalCode,
        isDefault: saveAddress && savedAddresses.length === 0,
      },
      saveAddress,
      customerNotes,
    });

    if (res.error) {
      setError(res.error);
      setSubmitting(false);
      return;
    }

    if (res.checkoutUrl) {
      window.location.href = res.checkoutUrl;
      return;
    }

    clearCart();
    if (res.orderId) {
      router.push(`/account/orders/${res.orderId}`);
    }
  }

  if (!isHydrated || loadingCart) {
    return <div className="h-64 animate-pulse rounded-xl bg-neutral-200" />;
  }

  if (items.length === 0) {
    return (
      <Card className="p-10 text-center">
        <h2 className="text-lg font-semibold text-neutral-900">
          Your cart is empty
        </h2>
        <p className="mt-1 text-sm text-neutral-600">
          Add pickleball equipment to your cart before checking out.
        </p>
        <Link href="/products" className="mt-5 inline-block">
          <Button>Browse Equipment</Button>
        </Link>
      </Card>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        {savedAddresses.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Saved Philippine Addresses</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {savedAddresses.map((addr) => (
                <Button
                  key={addr.id}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => applySavedAddress(addr)}
                >
                  {addr.recipient_name} — {addr.city}, {addr.province}
                </Button>
              ))}
            </CardContent>
          </Card>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle>Shipping Information ({customerEmail})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ship-name">Recipient Full Name</Label>
                <Input
                  id="ship-name"
                  required
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Juan Dela Cruz"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ship-phone">Mobile / Contact Number</Label>
                <Input
                  id="ship-phone"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0917 123 4567"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ship-street1">Street Address / House / Unit</Label>
              <Input
                id="ship-street1"
                required
                value={streetLine1}
                onChange={(e) => setStreetLine1(e.target.value)}
                placeholder="Unit 12B, High Street South"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ship-street2">Building / Landmark (optional)</Label>
              <Input
                id="ship-street2"
                value={streetLine2}
                onChange={(e) => setStreetLine2(e.target.value)}
                placeholder="Near pickleball courts"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ship-brgy">Barangay</Label>
                <Input
                  id="ship-brgy"
                  required
                  value={barangay}
                  onChange={(e) => setBarangay(e.target.value)}
                  placeholder="Fort Bonifacio"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ship-city">City / Municipality</Label>
                <Input
                  id="ship-city"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Taguig"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ship-province">Province / Region</Label>
                <Input
                  id="ship-province"
                  required
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  placeholder="Metro Manila"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ship-postal">Postal Code (4 digits)</Label>
                <Input
                  id="ship-postal"
                  required
                  pattern="\d{4}"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="1634"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ship-notes">Delivery Notes (optional)</Label>
              <Input
                id="ship-notes"
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                placeholder="Leave with reception or call upon arrival"
              />
            </div>

            <label className="flex items-center gap-2 text-sm text-neutral-700">
              <input
                type="checkbox"
                checked={saveAddress}
                onChange={(e) => setSaveAddress(e.target.checked)}
                className="h-4 w-4 rounded border-neutral-300"
              />
              Save this shipping address to my account
            </label>
          </CardContent>
        </Card>
      </div>

      <Card className="h-fit">
        <CardHeader>
          <CardTitle>Order Review</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="divide-y divide-neutral-100">
            {(validated?.items ?? []).map((item) => (
              <div
                key={item.variantId}
                className="flex items-start justify-between gap-2 py-2.5 text-sm"
              >
                <div>
                  <p className="font-medium text-neutral-900">
                    {item.productName}
                  </p>
                  <p className="text-xs text-neutral-500">
                    {item.variantTitle} × {item.requestedQuantity}
                  </p>
                  {item.priceChanged && item.previousPriceCentavos !== null ? (
                    <p className="text-xs font-medium text-amber-700">
                      Updated from {formatPhp(item.previousPriceCentavos)} to{" "}
                      {formatPhp(item.unitPriceCentavos)}
                    </p>
                  ) : null}
                </div>
                <span className="font-medium text-neutral-900">
                  {formatPhp(item.lineTotalCentavos)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-2 border-t border-neutral-200 pt-3 text-sm">
            <div className="flex justify-between">
              <span className="text-neutral-600">Subtotal</span>
              <span>{formatPhp(subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-600">
                Shipping ({subtotal >= 300000 ? "Free ≥ ₱3,000" : province || "PH"})
              </span>
              <span>{formatPhp(estimatedShipping)}</span>
            </div>
            <div className="flex justify-between border-t border-neutral-200 pt-2 text-base font-bold text-neutral-900">
              <span>Total (PHP)</span>
              <span>{formatPhp(estimatedTotal)}</span>
            </div>
          </div>

          {hasPriceChanges ? (
            <div className="space-y-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <p>
                One or more item prices changed since you added them. Confirm the updated PHP total before paying.
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleAcknowledgePrices}
              >
                Confirm Updated Prices
              </Button>
            </div>
          ) : null}

          {!validated?.canCheckout ? (
            <p className="rounded-md bg-red-50 p-2.5 text-xs text-red-700">
              Your cart has stock or availability changes.{" "}
              <Link href="/cart" className="font-semibold underline">
                Return to Cart
              </Link>{" "}
              to resolve them first.
            </p>
          ) : null}

          {error ? (
            <p className="rounded-md bg-red-50 p-2.5 text-xs text-red-700">
              {error}
            </p>
          ) : null}

          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={submitting || !validated?.canCheckout || hasPriceChanges}
          >
            {submitting ? "Reserving Stock..." : "Place Order & Reserve Stock"}
          </Button>
        </CardContent>
      </Card>
    </form>
  );
}
