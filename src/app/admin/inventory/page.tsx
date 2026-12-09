import { Suspense } from "react";
import { io } from "next/cache";
import {
  listInventoryLedger,
  listInventoryVariants,
} from "@/lib/services/inventory.service";
import { AdminPageSkeleton } from "@/components/admin/AdminPageSkeleton";
import { StockAdjustmentPanel } from "@/components/admin/StockAdjustmentPanel";

async function AdminInventoryContent() {
  await io();
  const [variants, ledger] = await Promise.all([
    listInventoryVariants(),
    listInventoryLedger(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">
          Inventory &amp; Stock Ledger
        </h1>
        <p className="text-sm text-neutral-600">
          Monitor physical vs. reserved units across all SKUs and record audited stock adjustments.
        </p>
      </div>

      <StockAdjustmentPanel variants={variants} ledger={ledger} />
    </div>
  );
}

export default function AdminInventoryPage() {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <AdminInventoryContent />
    </Suspense>
  );
}
