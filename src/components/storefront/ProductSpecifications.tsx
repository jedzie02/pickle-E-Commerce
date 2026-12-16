import { Fragment } from "react";
import { Separator } from "@/components/ui/separator";
import type { Playstyle, ProductVariant, SkillLevel } from "@/types/domain.types";

const SKILL_LEVEL_LABELS: Record<SkillLevel, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced / Pro",
};

const PLAYSTYLE_LABELS: Record<Playstyle, string> = {
  power: "Power",
  control: "Control",
  all_court: "All-Court",
};

export interface ProductSpecRow {
  label: string;
  value: string;
  isMono?: boolean;
  isAvailability?: boolean;
  inStock?: boolean;
}

export function buildProductSpecRows({
  skillLevel,
  playstyle,
  selectedVariant,
  availableStock,
}: {
  skillLevel?: SkillLevel | null;
  playstyle?: Playstyle | null;
  selectedVariant?: Pick<ProductVariant, "title" | "sku" | "options">;
  availableStock: number;
}): ProductSpecRow[] {
  const rows: ProductSpecRow[] = [];

  if (skillLevel && skillLevel in SKILL_LEVEL_LABELS) {
    rows.push({
      label: "Skill Level",
      value: SKILL_LEVEL_LABELS[skillLevel],
    });
  }

  if (playstyle && playstyle in PLAYSTYLE_LABELS) {
    rows.push({
      label: "Playstyle",
      value: PLAYSTYLE_LABELS[playstyle],
    });
  }

  if (selectedVariant) {
    rows.push({
      label: "Variation",
      value: selectedVariant.title,
    });

    const gripSize = selectedVariant.options?.grip_size;
    if (gripSize) {
      rows.push({
        label: "Grip Size",
        value: gripSize,
        isMono: true,
      });
    }

    rows.push({
      label: "SKU",
      value: selectedVariant.sku,
      isMono: true,
    });
  }

  rows.push({
    label: "Availability",
    value: availableStock > 0 ? `${availableStock} in stock` : "Out of stock",
    isAvailability: true,
    inStock: availableStock > 0,
  });

  return rows;
}

export function ProductSpecifications({
  skillLevel,
  playstyle,
  selectedVariant,
  availableStock,
}: {
  skillLevel?: SkillLevel | null;
  playstyle?: Playstyle | null;
  selectedVariant?: Pick<ProductVariant, "title" | "sku" | "options">;
  availableStock: number;
}) {
  const rows = buildProductSpecRows({
    skillLevel,
    playstyle,
    selectedVariant,
    availableStock,
  });

  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
      <h2 className="font-display text-lg font-bold uppercase tracking-wide text-[#0E1014]">
        Specifications
      </h2>
      <dl className="mt-3 text-sm">
        {rows.map((row, idx) => (
          <Fragment key={row.label}>
            {idx > 0 ? <Separator className="bg-[#E5E7EB]" /> : null}
            <div className="flex items-center justify-between gap-4 py-2.5">
              <dt className="font-mono text-xs uppercase tracking-wider text-[#4B5563]">
                {row.label}
              </dt>
              <dd className="text-right">
                {row.isAvailability ? (
                  <span
                    className={
                      row.inStock
                        ? "inline-flex items-center gap-1.5 rounded-full bg-[#D4F82A] px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase tabular-nums text-[#0E1014]"
                        : "inline-flex items-center rounded-full bg-red-600 px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase tabular-nums text-white"
                    }
                  >
                    {row.value}
                  </span>
                ) : (
                  <span
                    className={
                      row.isMono
                        ? "font-mono text-xs font-bold tabular-nums text-[#0E1014]"
                        : "text-xs font-bold text-[#0E1014]"
                    }
                  >
                    {row.value}
                  </span>
                )}
              </dd>
            </div>
          </Fragment>
        ))}
      </dl>
    </div>
  );
}
