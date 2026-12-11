import { z } from "zod";

export const categoryInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Category name must be at least 2 characters.")
    .max(60, "Category name must be 60 characters or fewer."),
  description: z
    .string()
    .trim()
    .max(300, "Description must be 300 characters or fewer.")
    .optional()
    .or(z.literal("")),
  sortOrder: z.coerce
    .number()
    .int("Sort order must be a whole number.")
    .min(0, "Sort order cannot be negative.")
    .default(0),
  isActive: z.boolean().default(true),
});

export const SKILL_LEVEL_VALUES = ["beginner", "intermediate", "advanced"] as const;
export const PLAYSTYLE_VALUES = ["power", "control", "all_court"] as const;

export const productInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Product name must be at least 2 characters.")
    .max(120, "Product name must be 120 characters or fewer."),
  categoryId: z.string().uuid("Please select a valid category."),
  brand: z
    .string()
    .trim()
    .max(60, "Brand must be 60 characters or fewer.")
    .optional()
    .or(z.literal("")),
  description: z
    .string()
    .trim()
    .max(2000, "Description must be 2,000 characters or fewer.")
    .optional()
    .or(z.literal("")),
  basePricePesos: z.coerce
    .number()
    .finite("Price must be a valid number.")
    .min(0, "Price cannot be negative.")
    .max(1000000, "Price exceeds maximum allowed value."),
  skillLevel: z.enum(SKILL_LEVEL_VALUES).optional().or(z.literal("")),
  playstyle: z.enum(PLAYSTYLE_VALUES).optional().or(z.literal("")),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
});

export const variantInputSchema = z.object({
  id: z.string().uuid().optional(),
  sku: z
    .string()
    .trim()
    .min(2, "SKU must be at least 2 characters.")
    .max(60, "SKU must be 60 characters or fewer."),
  title: z
    .string()
    .trim()
    .min(1, "Variation title is required.")
    .max(100, "Variation title must be 100 characters or fewer."),
  pricePesos: z.coerce
    .number()
    .finite("Price must be a valid number.")
    .min(0, "Price cannot be negative.")
    .max(1000000, "Price exceeds maximum allowed value."),
  stockQuantity: z.coerce
    .number()
    .int("Stock quantity must be a whole number.")
    .min(0, "Stock quantity cannot be negative.")
    .default(0),
  lowStockThreshold: z.coerce
    .number()
    .int("Low-stock threshold must be a whole number.")
    .min(0, "Low-stock threshold cannot be negative.")
    .default(5),
  options: z.record(z.string(), z.string()).default({}),
  isActive: z.boolean().default(true),
});

export function parseVariantOptionsInput(
  raw: Record<string, string | undefined>
): Record<string, string> {
  const cleaned: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw)) {
    const trimmedKey = key.trim();
    const trimmedVal = value?.trim() ?? "";
    if (trimmedKey && trimmedVal) {
      cleaned[trimmedKey] = trimmedVal;
    }
  }
  return cleaned;
}

export type CategoryInput = z.infer<typeof categoryInputSchema>;
export type ProductInput = z.infer<typeof productInputSchema>;
export type VariantInput = z.infer<typeof variantInputSchema>;
