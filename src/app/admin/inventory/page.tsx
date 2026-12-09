import { io } from "next/cache";
import {
  listInventoryLedger,
  listInventoryVariants,
} from "@/lib/services/inventory.service";
import { StockAdjustmentPanel } from "@/components/admin/StockAdjustmentPanel";

export default async function AdminInventoryPage() {
  await io();
  const [variants, ledger] = await Promise.all([
    listInventoryVariants(),
    listInventoryLedger(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">
          Inventory & Stock Ledger
        </h1>
        <p className="text-sm text-neutral-600">
          Monitor physical vs. reserved units across all SKUs and record audited stock adjustments.
        </p>
      </div>

      <StockAdjustmentPanel variants={variants} ledger={ledger} />
    </div>
  );
}
