import { z } from "zod";
import { cartHydrateRequestSchema } from "@/lib/validators/cart.validator";

export const shippingAddressSchema = z.object({
  recipientName: z
    .string()
    .trim()
    .min(2, "Recipient name is required.")
    .max(100),
  phone: z
    .string()
    .trim()
    .min(7, "Please enter a valid Philippine mobile or landline number.")
    .max(20),
  streetLine1: z
    .string()
    .trim()
    .min(4, "Street address is required.")
    .max(200),
  streetLine2: z.string().trim().max(200).optional().or(z.literal("")),
  barangay: z.string().trim().min(2, "Barangay is required.").max(100),
  city: z.string().trim().min(2, "City / Municipality is required.").max(100),
  province: z.string().trim().min(2, "Province / Region is required.").max(100),
  postalCode: z
    .string()
    .trim()
    .regex(/^\d{4}$/, "Philippine postal code must be 4 digits."),
  isDefault: z.boolean().optional(),
});

export const checkoutSubmitSchema = z.object({
  items: cartHydrateRequestSchema.min(1, "Your cart is empty."),
  shippingAddress: shippingAddressSchema,
  saveAddress: z.boolean().optional(),
  customerNotes: z.string().trim().max(500).optional().or(z.literal("")),
});

export type CheckoutSubmitInput = z.infer<typeof checkoutSubmitSchema>;
