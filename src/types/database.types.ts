export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      categories: {
        Row: {
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean
          name: string
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      inventory_transactions: {
        Row: {
          created_at: string
          id: string
          order_id: string | null
          performed_by: string | null
          quantity_delta: number
          reason: string | null
          reserved_delta: number
          transaction_type: string
          variant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          order_id?: string | null
          performed_by?: string | null
          quantity_delta: number
          reason?: string | null
          reserved_delta: number
          transaction_type: string
          variant_id: string
        }
        Update: {
          created_at?: string
          id?: string
          order_id?: string | null
          performed_by?: string | null
          quantity_delta?: number
          reason?: string | null
          reserved_delta?: number
          transaction_type?: string
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_transactions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_transactions_performed_by_fkey"
            columns: ["performed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_transactions_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          created_at: string
          id: string
          line_total_centavos: number
          order_id: string
          product_id: string | null
          product_name: string
          quantity: number
          sku: string
          unit_price_centavos: number
          variant_id: string | null
          variant_title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          line_total_centavos: number
          order_id: string
          product_id?: string | null
          product_name: string
          quantity: number
          sku: string
          unit_price_centavos: number
          variant_id?: string | null
          variant_title: string
        }
        Update: {
          created_at?: string
          id?: string
          line_total_centavos?: number
          order_id?: string
          product_id?: string | null
          product_name?: string
          quantity?: number
          sku?: string
          unit_price_centavos?: number
          variant_id?: string | null
          variant_title?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          cancelled_at: string | null
          created_at: string
          currency: string
          customer_notes: string | null
          delivered_at: string | null
          guest_access_token: string | null
          guest_email: string | null
          id: string
          order_number: string
          order_status: string
          paid_at: string | null
          payment_status: string
          reserved_until: string | null
          shipped_at: string | null
          shipping_address_snapshot: NonNullable<Json>
          shipping_courier: string | null
          shipping_fee_centavos: number
          subtotal_centavos: number
          total_centavos: number
          tracking_number: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          cancelled_at?: string | null
          created_at?: string
          currency?: string
          customer_notes?: string | null
          delivered_at?: string | null
          guest_access_token?: string | null
          guest_email?: string | null
          id?: string
          order_number: string
          order_status?: string
          paid_at?: string | null
          payment_status?: string
          reserved_until?: string | null
          shipped_at?: string | null
          shipping_address_snapshot: NonNullable<Json>
          shipping_courier?: string | null
          shipping_fee_centavos: number
          subtotal_centavos: number
          total_centavos: number
          tracking_number?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          cancelled_at?: string | null
          created_at?: string
          currency?: string
          customer_notes?: string | null
          delivered_at?: string | null
          guest_access_token?: string | null
          guest_email?: string | null
          id?: string
          order_number?: string
          order_status?: string
          paid_at?: string | null
          payment_status?: string
          reserved_until?: string | null
          shipped_at?: string | null
          shipping_address_snapshot?: NonNullable<Json>
          shipping_courier?: string | null
          shipping_fee_centavos?: number
          subtotal_centavos?: number
          total_centavos?: number
          tracking_number?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount_centavos: number
          created_at: string
          currency: string
          gcash_receipt_url: string | null
          gcash_reference_number: string | null
          id: string
          last_webhook_event_id: string | null
          order_id: string
          payment_method: "stripe" | "gcash_qr"
          payment_method_type: string | null
          processed_event_ids: string[]
          provider: string
          provider_payment_intent_id: string | null
          provider_session_id: string | null
          raw_metadata: NonNullable<Json>
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_centavos: number
          created_at?: string
          currency?: string
          gcash_receipt_url?: string | null
          gcash_reference_number?: string | null
          id?: string
          last_webhook_event_id?: string | null
          order_id: string
          payment_method?: "stripe" | "gcash_qr"
          payment_method_type?: string | null
          processed_event_ids?: string[]
          provider?: string
          provider_payment_intent_id?: string | null
          provider_session_id?: string | null
          raw_metadata?: NonNullable<Json>
          status?: string
          updated_at?: string
        }
        Update: {
          amount_centavos?: number
          created_at?: string
          currency?: string
          gcash_receipt_url?: string | null
          gcash_reference_number?: string | null
          id?: string
          last_webhook_event_id?: string | null
          order_id?: string
          payment_method?: "stripe" | "gcash_qr"
          payment_method_type?: string | null
          processed_event_ids?: string[]
          provider?: string
          provider_payment_intent_id?: string | null
          provider_session_id?: string | null
          raw_metadata?: NonNullable<Json>
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      product_images: {
        Row: {
          alt_text: string | null
          created_at: string
          id: string
          is_primary: boolean
          product_id: string
          public_url: string
          sort_order: number
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          alt_text?: string | null
          created_at?: string
          id?: string
          is_primary?: boolean
          product_id: string
          public_url: string
          sort_order?: number
          storage_path: string
        }
        Update: {
          alt_text?: string | null
          created_at?: string
          id?: string
          is_primary?: boolean
          product_id?: string
          public_url?: string
          sort_order?: number
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variants: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          is_default: boolean
          low_stock_threshold: number
          options: NonNullable<Json>
          price_centavos: number
          product_id: string
          reserved_quantity: number
          sku: string
          stock_quantity: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          is_default?: boolean
          low_stock_threshold?: number
          options?: NonNullable<Json>
          price_centavos: number
          product_id: string
          reserved_quantity?: number
          sku: string
          stock_quantity?: number
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          is_default?: boolean
          low_stock_threshold?: number
          options?: NonNullable<Json>
          price_centavos?: number
          product_id?: string
          reserved_quantity?: number
          sku?: string
          stock_quantity?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          base_price_centavos: number
          brand: string | null
          category_id: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          is_featured: boolean
          name: string
          playstyle: "power" | "control" | "all_court" | null
          skill_level: "beginner" | "intermediate" | "advanced" | null
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          base_price_centavos: number
          brand?: string | null
          category_id: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          is_featured?: boolean
          name: string
          playstyle?: "power" | "control" | "all_court" | null
          skill_level?: "beginner" | "intermediate" | "advanced" | null
          slug: string
          updated_at?: string
        }
        Update: {
          base_price_centavos?: number
          brand?: string | null
          category_id?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          is_featured?: boolean
          name?: string
          playstyle?: "power" | "control" | "all_court" | null
          skill_level?: "beginner" | "intermediate" | "advanced" | null
          slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string | null
          id: string
          phone: string | null
          role: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          full_name?: string | null
          id: string
          phone?: string | null
          role?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
      store_settings: {
        Row: {
          free_shipping_threshold_centavos: number
          gcash_account_name: string | null
          gcash_account_number: string | null
          gcash_enabled: boolean
          gcash_qr_url: string | null
          id: string
          luzon_shipping_centavos: number
          metro_manila_shipping_centavos: number
          mindanao_shipping_centavos: number
          provincial_shipping_centavos: number
          updated_at: string
          visayas_shipping_centavos: number
        }
        ComputedFields: never
        Insert: {
          free_shipping_threshold_centavos?: number
          gcash_account_name?: string | null
          gcash_account_number?: string | null
          gcash_enabled?: boolean
          gcash_qr_url?: string | null
          id?: string
          luzon_shipping_centavos?: number
          metro_manila_shipping_centavos?: number
          mindanao_shipping_centavos?: number
          provincial_shipping_centavos?: number
          updated_at?: string
          visayas_shipping_centavos?: number
        }
        Update: {
          free_shipping_threshold_centavos?: number
          gcash_account_name?: string | null
          gcash_account_number?: string | null
          gcash_enabled?: boolean
          gcash_qr_url?: string | null
          id?: string
          luzon_shipping_centavos?: number
          metro_manila_shipping_centavos?: number
          mindanao_shipping_centavos?: number
          provincial_shipping_centavos?: number
          updated_at?: string
          visayas_shipping_centavos?: number
        }
        Relationships: []
      }
      shipping_addresses: {
        Row: {
          barangay: string
          city: string
          created_at: string
          id: string
          is_default: boolean
          phone: string
          postal_code: string
          province: string
          recipient_name: string
          street_line1: string
          street_line2: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          barangay: string
          city: string
          created_at?: string
          id?: string
          is_default?: boolean
          phone: string
          postal_code: string
          province: string
          recipient_name: string
          street_line1: string
          street_line2?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          barangay?: string
          city?: string
          created_at?: string
          id?: string
          is_default?: boolean
          phone?: string
          postal_code?: string
          province?: string
          recipient_name?: string
          street_line1?: string
          street_line2?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shipping_addresses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      confirm_order_payment: {
        Args: {
          p_order_id: string
          p_payment_intent_id?: string
          p_payment_method_type?: string
          p_webhook_event_id: string
        }
        Returns: boolean
      }
      create_order_with_reservation: {
        Args: {
          p_customer_notes: string
          p_guest_access_token?: string | null
          p_guest_email?: string | null
          p_items: Json
          p_order_number: string
          p_shipping_address: Json
          p_shipping_fee_centavos: number
          p_user_id: string | null
        }
        Returns: string
      }
      release_order_reservation: {
        Args: {
          p_new_payment_status?: string
          p_order_id: string
          p_reason?: string
        }
        Returns: boolean
      }
      restock_cancelled_order_items: {
        Args: { p_admin_user_id: string; p_order_id: string; p_reason?: string }
        Returns: number
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
