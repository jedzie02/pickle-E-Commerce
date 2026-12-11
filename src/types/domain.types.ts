export type SkillLevel = "beginner" | "intermediate" | "advanced";

export type Playstyle = "power" | "control" | "all_court";

export type UserRole = "customer" | "admin";

export type OrderStatus =
  | "pending"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export type PaymentMethod = "stripe" | "gcash_qr";

export type PaymentStatus =
  | "unpaid"
  | "pending_verification"
  | "paid"
  | "failed"
  | "expired"
  | "refunded"
  | "partially_refunded";

export type InventoryTxType =
  | "reserve"
  | "release"
  | "sale_deduct"
  | "manual_restock"
  | "manual_adjust"
  | "refund_restock";

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  brand: string | null;
  description: string | null;
  base_price_centavos: number;
  skill_level: SkillLevel | null;
  playstyle: Playstyle | null;
  is_active: boolean;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductImage {
  id: string;
  product_id: string;
  storage_path: string;
  public_url: string;
  alt_text: string | null;
  sort_order: number;
  is_primary: boolean;
  created_at: string;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  sku: string;
  title: string;
  options: Record<string, string>;
  price_centavos: number;
  stock_quantity: number;
  reserved_quantity: number;
  low_stock_threshold: number;
  is_default: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ShippingAddress {
  id: string;
  user_id: string;
  recipient_name: string;
  phone: string;
  street_line1: string;
  street_line2: string | null;
  barangay: string;
  city: string;
  province: string;
  postal_code: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface ShippingAddressInput {
  recipientName: string;
  phone: string;
  streetLine1: string;
  streetLine2?: string;
  barangay: string;
  city: string;
  province: string;
  postalCode: string;
  isDefault?: boolean;
}

export interface CartLineInput {
  variantId: string;
  quantity: number;
}

export interface ProductFilterInput {
  categorySlug?: string;
  query?: string;
  sort?: "newest" | "price_asc" | "price_desc";
  minPriceCentavos?: number;
  maxPriceCentavos?: number;
  inStockOnly?: boolean;
  skillLevel?: SkillLevel;
  playstyle?: Playstyle;
}

export interface CreateOrderInput {
  items: CartLineInput[];
  shippingAddress: ShippingAddressInput;
  customerNotes?: string;
  paymentMethod?: PaymentMethod;
  guestEmail?: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  variant_id: string | null;
  product_name: string;
  variant_title: string;
  sku: string;
  unit_price_centavos: number;
  quantity: number;
  line_total_centavos: number;
  created_at: string;
}

export interface OrderRecord {
  id: string;
  order_number: string;
  user_id: string | null;
  guest_email?: string | null;
  guest_access_token?: string | null;
  order_status: OrderStatus;
  payment_status: PaymentStatus;
  subtotal_centavos: number;
  shipping_fee_centavos: number;
  total_centavos: number;
  currency: string;
  shipping_address_snapshot: ShippingAddressInput;
  shipping_courier: string | null;
  tracking_number: string | null;
  customer_notes: string | null;
  reserved_until: string | null;
  paid_at: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderWithItems extends OrderRecord {
  items: OrderItem[];
  payment_method?: PaymentMethod;
  gcash_reference_number?: string | null;
  gcash_receipt_url?: string | null;
}

export interface StoreSettings {
  id: "default";
  gcash_enabled: boolean;
  gcash_account_name: string | null;
  gcash_account_number: string | null;
  gcash_qr_url: string | null;
  metro_manila_shipping_centavos: number;
  luzon_shipping_centavos: number;
  visayas_shipping_centavos: number;
  mindanao_shipping_centavos: number;
  provincial_shipping_centavos: number;
  free_shipping_threshold_centavos: number;
  updated_at: string;
}

export interface InventoryTransaction {
  id: string;
  variant_id: string;
  order_id: string | null;
  performed_by: string | null;
  transaction_type: InventoryTxType;
  quantity_delta: number;
  reserved_delta: number;
  reason: string | null;
  created_at: string;
}
