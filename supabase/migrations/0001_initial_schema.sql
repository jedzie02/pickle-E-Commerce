-- Phase 1: Initial Database Schema for Philippine Pickleball E-commerce Store
-- Money values are stored as integer centavos (100 centavos = 1.00 PHP) to avoid float rounding bugs.

create extension if not exists "pgcrypto";

-- Shared trigger function to keep updated_at current on row updates
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. PROFILES (extends Supabase auth.users)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  phone text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Automatically create a customer profile whenever a user signs up in Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    'customer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. CATEGORIES
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  image_url text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_categories_active_sort on public.categories (is_active, sort_order);

create trigger trg_categories_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

-- 3. PRODUCTS
create table public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete restrict,
  name text not null,
  slug text not null unique,
  brand text,
  description text,
  base_price_centavos integer not null check (base_price_centavos >= 0),
  is_active boolean not null default true,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_products_category_active on public.products (category_id, is_active);
create index idx_products_featured on public.products (is_featured) where is_active = true;

create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- 4. PRODUCT IMAGES
create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  storage_path text not null,
  public_url text not null,
  alt_text text,
  sort_order integer not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

create index idx_product_images_product_sort on public.product_images (product_id, sort_order);

-- 5. PRODUCT VARIANTS (SKUs & per-variant stock)
-- Every product has at least one variant (is_default = true for simple products).
create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  sku text not null unique,
  title text not null,
  options jsonb not null default '{}'::jsonb,
  price_centavos integer not null check (price_centavos >= 0),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  reserved_quantity integer not null default 0 check (reserved_quantity >= 0),
  low_stock_threshold integer not null default 5 check (low_stock_threshold >= 0),
  is_default boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_reserved_le_stock check (reserved_quantity <= stock_quantity)
);

create index idx_product_variants_product_active on public.product_variants (product_id, is_active);

create trigger trg_product_variants_updated_at
  before update on public.product_variants
  for each row execute function public.set_updated_at();

-- 6. SHIPPING ADDRESSES
create table public.shipping_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  recipient_name text not null,
  phone text not null,
  street_line1 text not null,
  street_line2 text,
  barangay text not null,
  city text not null,
  province text not null,
  postal_code text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_shipping_addresses_user on public.shipping_addresses (user_id);

create trigger trg_shipping_addresses_updated_at
  before update on public.shipping_addresses
  for each row execute function public.set_updated_at();

-- 7. ORDERS
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid not null references public.profiles(id) on delete restrict,
  order_status text not null default 'pending' check (order_status in ('pending', 'processing', 'shipped', 'delivered', 'cancelled')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'paid', 'failed', 'expired', 'refunded', 'partially_refunded')),
  subtotal_centavos integer not null check (subtotal_centavos >= 0),
  shipping_fee_centavos integer not null check (shipping_fee_centavos >= 0),
  total_centavos integer not null check (total_centavos = subtotal_centavos + shipping_fee_centavos),
  currency text not null default 'PHP',
  shipping_address_snapshot jsonb not null,
  shipping_courier text,
  tracking_number text,
  customer_notes text,
  reserved_until timestamptz,
  paid_at timestamptz,
  shipped_at timestamptz,
  delivered_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_orders_user_created on public.orders (user_id, created_at desc);
create index idx_orders_status_created on public.orders (order_status, created_at desc);
create index idx_orders_reserved_until on public.orders (reserved_until) where order_status = 'pending' and payment_status = 'unpaid';

create trigger trg_orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

-- 8. ORDER ITEMS (immutable snapshot of product name, variant, and unit price)
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name text not null,
  variant_title text not null,
  sku text not null,
  unit_price_centavos integer not null check (unit_price_centavos >= 0),
  quantity integer not null check (quantity > 0),
  line_total_centavos integer not null check (line_total_centavos = unit_price_centavos * quantity),
  created_at timestamptz not null default now()
);

create index idx_order_items_order on public.order_items (order_id);

-- 9. PAYMENTS
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  provider text not null default 'stripe',
  provider_session_id text unique,
  provider_payment_intent_id text unique,
  last_webhook_event_id text unique,
  amount_centavos integer not null check (amount_centavos >= 0),
  currency text not null default 'PHP',
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'expired', 'refunded', 'partially_refunded')),
  payment_method_type text,
  raw_metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_payments_order on public.payments (order_id);

create trigger trg_payments_updated_at
  before update on public.payments
  for each row execute function public.set_updated_at();

-- 10. INVENTORY TRANSACTIONS (append-only stock ledger)
create table public.inventory_transactions (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  performed_by uuid references public.profiles(id) on delete set null,
  transaction_type text not null check (
    transaction_type in (
      'reserve',
      'release',
      'sale_deduct',
      'manual_restock',
      'manual_adjust',
      'refund_restock'
    )
  ),
  quantity_delta integer not null,
  reserved_delta integer not null,
  reason text,
  created_at timestamptz not null default now()
);

create index idx_inventory_tx_variant_created on public.inventory_transactions (variant_id, created_at desc);
create index idx_inventory_tx_order on public.inventory_transactions (order_id);
