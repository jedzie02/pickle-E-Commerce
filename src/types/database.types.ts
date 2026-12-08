import type {
  Category,
  InventoryTransaction,
  OrderItem,
  OrderRecord,
  Product,
  ProductImage,
  ProductVariant,
  Profile,
  ShippingAddress,
} from "./domain.types";

export interface PaymentRecord {
  id: string;
  order_id: string;
  provider: string;
  provider_session_id: string | null;
  provider_payment_intent_id: string | null;
  last_webhook_event_id: string | null;
  amount_centavos: number;
  currency: string;
  status: "pending" | "paid" | "failed" | "expired" | "refunded" | "partially_refunded";
  payment_method_type: string | null;
  raw_metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

/**
 * Typed Supabase schema contract matching supabase/migrations/0001_initial_schema.sql.
 * Can later be replaced or verified via `supabase gen types typescript`.
 */
export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Omit<Profile, "created_at" | "updated_at" | "role"> & {
          role?: Profile["role"];
        };
        Update: Partial<Pick<Profile, "full_name" | "phone" | "role">>;
        Relationships: [];
      };
      categories: {
        Row: Category;
        Insert: Omit<Category, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<Category, "id" | "created_at" | "updated_at">>;
        Relationships: [];
      };
      products: {
        Row: Product;
        Insert: Omit<Product, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<Product, "id" | "created_at" | "updated_at">>;
        Relationships: [];
      };
      product_images: {
        Row: ProductImage;
        Insert: Omit<ProductImage, "id" | "created_at">;
        Update: Partial<Omit<ProductImage, "id" | "created_at">>;
        Relationships: [];
      };
      product_variants: {
        Row: ProductVariant;
        Insert: Omit<ProductVariant, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<ProductVariant, "id" | "created_at" | "updated_at">>;
        Relationships: [];
      };
      shipping_addresses: {
        Row: ShippingAddress;
        Insert: Omit<ShippingAddress, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<ShippingAddress, "id" | "created_at" | "updated_at">>;
        Relationships: [];
      };
      orders: {
        Row: OrderRecord;
        Insert: Omit<OrderRecord, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<OrderRecord, "id" | "created_at" | "updated_at">>;
        Relationships: [];
      };
      order_items: {
        Row: OrderItem;
        Insert: Omit<OrderItem, "id" | "created_at">;
        Update: never;
        Relationships: [];
      };
      payments: {
        Row: PaymentRecord;
        Insert: Omit<PaymentRecord, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<PaymentRecord, "id" | "created_at" | "updated_at">>;
        Relationships: [];
      };
      inventory_transactions: {
        Row: InventoryTransaction;
        Insert: Omit<InventoryTransaction, "id" | "created_at">;
        Update: never;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      create_order_with_reservation: {
        Args: {
          p_user_id: string;
          p_order_number: string;
          p_shipping_address: Record<string, unknown>;
          p_shipping_fee_centavos: number;
          p_customer_notes: string | null;
          p_items: Array<{ variant_id: string; quantity: number }>;
        };
        Returns: string;
      };
      confirm_order_payment: {
        Args: {
          p_order_id: string;
          p_webhook_event_id: string;
          p_payment_intent_id: string | null;
          p_payment_method_type?: string | null;
        };
        Returns: boolean;
      };
      release_order_reservation: {
        Args: {
          p_order_id: string;
          p_new_payment_status?: string;
          p_reason?: string;
        };
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
