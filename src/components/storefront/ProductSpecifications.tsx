import { Fragment } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
    <Card className="rounded-lg border-[#DCE2DC] bg-white shadow-none">
      <CardHeader className="pb-3">
        <CardTitle className="font-display text-base font-bold text-[#0E2439]">
          Specifications
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <dl className="text-sm">
          {rows.map((row, idx) => (
            <Fragment key={row.label}>
              {idx > 0 ? <Separator className="bg-[#DCE2DC]" /> : null}
              <div className="flex items-center justify-between gap-4 py-2.5">
                <dt className="text-xs font-medium text-[#5A6772]">
                  {row.label}
                </dt>
                <dd className="text-right">
                  {row.isAvailability ? (
                    <Badge
                      variant={row.inStock ? "default" : "destructive"}
                      className={
                        row.inStock
                          ? "border-[#1B5E3F]/25 bg-[#C8E636]/40 font-mono font-semibold tabular-nums text-[#1B5E3F]"
                          : "font-mono tabular-nums"
                      }
                    >
                      {row.value}
                    </Badge>
                  ) : (
                    <span
                      className={
                        row.isMono
                          ? "font-mono text-xs font-semibold tabular-nums text-[#0E2439]"
                          : "text-xs font-semibold text-[#0E2439]"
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
      </CardContent>
    </Card>
  );
}
