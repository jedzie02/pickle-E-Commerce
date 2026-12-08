import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function CheckoutCancelPage() {
  return (
    <main className="mx-auto max-w-xl px-4 py-12 sm:px-6">
      <Card>
        <CardHeader>
          <CardTitle>Payment Cancelled</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-neutral-600">
          <p>
            No payment was charged. If an unpaid reservation was created, it will automatically release its stock after 30 minutes.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/account/orders">
              <Button>View My Orders</Button>
            </Link>
            <Link href="/products">
              <Button variant="outline">Back to Catalog</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
