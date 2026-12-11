"use client";

import { useActionState } from "react";
import {
  trackOrderLookupAction,
  type TrackOrderLookupState,
} from "@/app/actions/checkout.actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: TrackOrderLookupState = {};

export function TrackOrderLookupForm() {
  const [state, formAction, isPending] = useActionState(
    trackOrderLookupAction,
    initialState
  );

  return (
    <Card className="rounded-lg border-[#DCE2DC] bg-white shadow-none">
      <CardHeader>
        <CardTitle className="font-display text-lg font-bold text-[#0E2439]">
          Look Up Your Guest Order
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="track-order-number">Order Number</Label>
            <Input
              id="track-order-number"
              name="orderNumber"
              required
              placeholder="PB-20261211-ABC123"
              className="font-mono uppercase"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="track-email">Checkout Email Address</Label>
            <Input
              id="track-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
            />
          </div>

          {state.error ? (
            <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {state.error}
            </p>
          ) : null}

          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? "Finding Order..." : "Track Order"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
