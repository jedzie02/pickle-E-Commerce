-- Phase 1: Row Level Security (RLS) Policies
-- Ensures every table enforces access rules inside PostgreSQL, not just in UI code.

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.shipping_addresses enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.inventory_transactions enable row level security;

-- PROFILES
create policy "Users view own profile or admin views all"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

create policy "Users update own profile without escalating role"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

create policy "Admins manage profiles"
  on public.profiles for all
  using (public.is_admin())
  with check (public.is_admin());

-- CATEGORIES
create policy "Public reads active categories"
  on public.categories for select
  using (is_active = true or public.is_admin());

create policy "Admins manage categories"
  on public.categories for all
  using (public.is_admin())
  with check (public.is_admin());

-- PRODUCTS
create policy "Public reads active products in active categories"
  on public.products for select
  using (
    public.is_admin()
    or (
      is_active = true
      and exists (
        select 1 from public.categories c
        where c.id = products.category_id and c.is_active = true
      )
    )
  );

create policy "Admins manage products"
  on public.products for all
  using (public.is_admin())
  with check (public.is_admin());

-- PRODUCT IMAGES
create policy "Public reads images of active products"
  on public.product_images for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.products p
      join public.categories c on c.id = p.category_id
      where p.id = product_images.product_id
        and p.is_active = true
        and c.is_active = true
    )
  );

create policy "Admins manage product images"
  on public.product_images for all
  using (public.is_admin())
  with check (public.is_admin());

-- PRODUCT VARIANTS
create policy "Public reads active variants of active products"
  on public.product_variants for select
  using (
    public.is_admin()
    or (
      is_active = true
      and exists (
        select 1 from public.products p
        join public.categories c on c.id = p.category_id
        where p.id = product_variants.product_id
          and p.is_active = true
          and c.is_active = true
      )
    )
  );

create policy "Admins manage product variants"
  on public.product_variants for all
  using (public.is_admin())
  with check (public.is_admin());

-- SHIPPING ADDRESSES
create policy "Customers manage own shipping addresses"
  on public.shipping_addresses for all
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id or public.is_admin());

-- ORDERS (customers can read own orders; creation/payment mutations use RPCs or server role)
create policy "Customers read own orders"
  on public.orders for select
  using (auth.uid() = user_id or public.is_admin());

create policy "Admins manage orders"
  on public.orders for all
  using (public.is_admin())
  with check (public.is_admin());

-- ORDER ITEMS
create policy "Customers read own order items"
  on public.order_items for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.orders o
      where o.id = order_items.order_id and o.user_id = auth.uid()
    )
  );

create policy "Admins manage order items"
  on public.order_items for all
  using (public.is_admin())
  with check (public.is_admin());

-- PAYMENTS (read-only for owner/admin; written by server webhook via service role)
create policy "Customers read own payments"
  on public.payments for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.orders o
      where o.id = payments.order_id and o.user_id = auth.uid()
    )
  );

-- INVENTORY TRANSACTIONS (admin only)
create policy "Admins read and insert inventory transactions"
  on public.inventory_transactions for select
  using (public.is_admin());

create policy "Admins insert inventory transactions"
  on public.inventory_transactions for insert
  with check (public.is_admin());
