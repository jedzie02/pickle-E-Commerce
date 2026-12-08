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
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
});

export type CategoryInput = z.infer<typeof categoryInputSchema>;
export type ProductInput = z.infer<typeof productInputSchema>;
