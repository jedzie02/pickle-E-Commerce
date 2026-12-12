"use client";

import { useActionState } from "react";
import Image from "next/image";
import { BRAND } from "@/lib/brand";
import type { EmailConfigStatus } from "@/lib/email/resend";
import {
  updateStoreSettingsAction,
  type StoreSettingsActionState,
} from "@/app/actions/settings.actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import type { StoreSettings } from "@/types/domain.types";

const initialState: StoreSettingsActionState = {};

export function StoreSettingsForm({
  settings,
  emailStatus,
}: {
  settings: StoreSettings;
  emailStatus?: EmailConfigStatus;
}) {
  const [state, formAction, isPending] = useActionState(
    updateStoreSettingsAction,
    initialState
  );

  const previewQrUrl = state.qrUrl ?? settings.gcash_qr_url ?? "/gcash-qr.jpg";

  return (
    <form action={formAction} className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>GCash QR Payment</CardTitle>
            <Badge variant={settings.gcash_enabled ? "default" : "outline"}>
              {settings.gcash_enabled ? "Enabled at Checkout" : "Hidden"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <label className="flex items-center gap-2.5 text-sm font-medium text-neutral-800">
            <input
              type="checkbox"
              name="gcashEnabled"
              defaultChecked={settings.gcash_enabled}
              className="h-4 w-4 rounded border-neutral-300"
            />
            Enable GCash QR at Checkout
          </label>

          <Separator />

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="gcash-acc-name">GCash Account Name</Label>
              <Input
                id="gcash-acc-name"
                name="gcashAccountName"
                defaultValue={settings.gcash_account_name ?? ""}
                placeholder={`e.g. ${BRAND.name}`}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="gcash-acc-number">GCash Account Number</Label>
              <Input
                id="gcash-acc-number"
                name="gcashAccountNumber"
                defaultValue={settings.gcash_account_number ?? ""}
                placeholder="e.g. 0917 000 0000"
                className="font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-[180px_1fr] sm:items-center">
            <div className="relative aspect-square w-40 overflow-hidden rounded-lg border border-neutral-200 bg-neutral-50">
              <Image
                src={previewQrUrl}
                alt="Store GCash QR Preview"
                fill
                sizes="160px"
                className="object-contain p-2"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="gcash-qr-file">
                Upload New GCash QR Image (Optional)
              </Label>
              <Input
                id="gcash-qr-file"
                name="gcashQrFile"
                type="file"
                accept="image/png,image/jpeg,image/webp"
              />
              <p className="text-xs text-neutral-500">
                PNG, JPEG, or WebP up to 5 MB. Falls back to /gcash-qr.jpg if unset.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Shipping Rates (PHP ₱)</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="ship-manila">Metro Manila (NCR) (₱)</Label>
            <Input
              id="ship-manila"
              name="metroManilaShippingPesos"
              type="number"
              step="0.01"
              min="0"
              required
              defaultValue={(
                settings.metro_manila_shipping_centavos / 100
              ).toFixed(2)}
              className="font-mono tabular-nums"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ship-luzon">Luzon (outside NCR) (₱)</Label>
            <Input
              id="ship-luzon"
              name="luzonShippingPesos"
              type="number"
              step="0.01"
              min="0"
              required
              defaultValue={(settings.luzon_shipping_centavos / 100).toFixed(2)}
              className="font-mono tabular-nums"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ship-visayas">Visayas (₱)</Label>
            <Input
              id="ship-visayas"
              name="visayasShippingPesos"
              type="number"
              step="0.01"
              min="0"
              required
              defaultValue={(settings.visayas_shipping_centavos / 100).toFixed(
                2
              )}
              className="font-mono tabular-nums"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ship-mindanao">
              Mindanao &amp; Remote Islands (₱)
            </Label>
            <Input
              id="ship-mindanao"
              name="mindanaoShippingPesos"
              type="number"
              step="0.01"
              min="0"
              required
              defaultValue={(settings.mindanao_shipping_centavos / 100).toFixed(
                2
              )}
              className="font-mono tabular-nums"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ship-threshold">
              Free Metro Manila Threshold (₱)
            </Label>
            <Input
              id="ship-threshold"
              name="freeShippingThresholdPesos"
              type="number"
              step="0.01"
              min="0"
              required
              defaultValue={(
                settings.free_shipping_threshold_centavos / 100
              ).toFixed(2)}
              className="font-mono tabular-nums"
            />
            <p className="text-xs text-[#5A6772]">
              Applies to Metro Manila orders only. Set to 0 to disable.
            </p>
          </div>
        </CardContent>
      </Card>

      {state.error ? (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      ) : null}

      {state.successMessage ? (
        <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {state.successMessage}
        </p>
      ) : null}

      <Button type="submit" disabled={isPending}>
        {isPending ? "Saving..." : "Save Store Settings"}
      </Button>

      {emailStatus ? (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>Transactional Email (Resend)</CardTitle>
              <Badge variant={emailStatus.configured ? "default" : "outline"}>
                {emailStatus.configured ? "Configured" : "Not Configured"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-neutral-700">
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-neutral-500">Sender (From)</span>
              <span className="font-mono text-xs text-neutral-900">
                {emailStatus.fromEmail}
              </span>
            </div>
            {emailStatus.missingEnvVars.length > 0 ? (
              <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                Missing environment variable
                {emailStatus.missingEnvVars.length > 1 ? "s" : ""}:{" "}
                <span className="font-mono font-semibold">
                  {emailStatus.missingEnvVars.join(", ")}
                </span>
                . Order verification and shipping emails are skipped until{" "}
                <span className="font-mono">RESEND_API_KEY</span> is set.
              </p>
            ) : (
              <p className="text-xs text-neutral-500">
                Order verification and shipping emails are active via Resend.
              </p>
            )}
            <p className="text-xs text-neutral-500">
              For high account sign-up and password-reset volume, also connect Resend
              as Custom SMTP in Supabase Dashboard → Authentication → SMTP Settings.
            </p>
          </CardContent>
        </Card>
      ) : null}
    </form>
  );
}
