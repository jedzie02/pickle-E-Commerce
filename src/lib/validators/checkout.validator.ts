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
  paymentMethod: z.enum(["stripe", "gcash_qr"]).default("stripe"),
  guestEmail: z
    .string()
    .trim()
    .email("Please enter a valid email address for order confirmation.")
    .max(200)
    .optional()
    .or(z.literal("")),
});

export const gcashSubmissionSchema = z.object({
  orderId: z.string().uuid("Invalid order ID."),
  referenceNumber: z
    .string()
    .trim()
    .regex(/^\d{13}$/, "GCash reference number must be exactly 13 digits."),
  guestToken: z.string().trim().min(32).max(128).optional().or(z.literal("")),
});

export const trackOrderLookupSchema = z.object({
  orderNumber: z
    .string()
    .trim()
    .min(4, "Please enter your order number.")
    .max(40),
  email: z
    .string()
    .trim()
    .email("Please enter the email address used at checkout.")
    .max(200),
});

export type CheckoutSubmitInput = z.infer<typeof checkoutSubmitSchema>;
export type GcashSubmissionInput = z.infer<typeof gcashSubmissionSchema>;
export type TrackOrderLookupInput = z.infer<typeof trackOrderLookupSchema>;
