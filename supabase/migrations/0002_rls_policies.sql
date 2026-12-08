-- Phase 1: Row Level Security (RLS) Policies
-- Uses (select auth.uid()) for Postgres initPlan caching and avoids duplicate permissive policies.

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
    where id = (select auth.uid())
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
  to authenticated
  using ((select auth.uid()) = id or public.is_admin());

create policy "Users update own profile without escalating role"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id or public.is_admin())
  with check (
    public.is_admin()
    or (
      (select auth.uid()) = id
      and role = (select p.role from public.profiles p where p.id = (select auth.uid()))
    )
  );

create policy "Admins insert profiles"
  on public.profiles for insert
  to authenticated
  with check (public.is_admin());

create policy "Admins delete profiles"
  on public.profiles for delete
  to authenticated
  using (public.is_admin());

-- CATEGORIES
create policy "Public reads active categories"
  on public.categories for select
  to anon, authenticated
  using (is_active = true or public.is_admin());

create policy "Admins insert categories"
  on public.categories for insert
  to authenticated
  with check (public.is_admin());

create policy "Admins update categories"
  on public.categories for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins delete categories"
  on public.categories for delete
  to authenticated
  using (public.is_admin());

-- PRODUCTS
create policy "Public reads active products in active categories"
  on public.products for select
  to anon, authenticated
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

create policy "Admins insert products"
  on public.products for insert
  to authenticated
  with check (public.is_admin());

create policy "Admins update products"
  on public.products for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins delete products"
  on public.products for delete
  to authenticated
  using (public.is_admin());

-- PRODUCT IMAGES
create policy "Public reads images of active products"
  on public.product_images for select
  to anon, authenticated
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

create policy "Admins insert product images"
  on public.product_images for insert
  to authenticated
  with check (public.is_admin());

create policy "Admins update product images"
  on public.product_images for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins delete product images"
  on public.product_images for delete
  to authenticated
  using (public.is_admin());

-- PRODUCT VARIANTS
create policy "Public reads active variants of active products"
  on public.product_variants for select
  to anon, authenticated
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

create policy "Admins insert product variants"
  on public.product_variants for insert
  to authenticated
  with check (public.is_admin());

create policy "Admins update product variants"
  on public.product_variants for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins delete product variants"
  on public.product_variants for delete
  to authenticated
  using (public.is_admin());

-- SHIPPING ADDRESSES
create policy "Customers read own shipping addresses"
  on public.shipping_addresses for select
  to authenticated
  using ((select auth.uid()) = user_id or public.is_admin());

create policy "Customers insert own shipping addresses"
  on public.shipping_addresses for insert
  to authenticated
  with check ((select auth.uid()) = user_id or public.is_admin());

create policy "Customers update own shipping addresses"
  on public.shipping_addresses for update
  to authenticated
  using ((select auth.uid()) = user_id or public.is_admin())
  with check ((select auth.uid()) = user_id or public.is_admin());

create policy "Customers delete own shipping addresses"
  on public.shipping_addresses for delete
  to authenticated
  using ((select auth.uid()) = user_id or public.is_admin());

-- ORDERS (customers read own orders; creation/payment mutations use RPCs or server role)
create policy "Customers read own orders"
  on public.orders for select
  to authenticated
  using ((select auth.uid()) = user_id or public.is_admin());

create policy "Admins insert orders"
  on public.orders for insert
  to authenticated
  with check (public.is_admin());

create policy "Admins update orders"
  on public.orders for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins delete orders"
  on public.orders for delete
  to authenticated
  using (public.is_admin());

-- ORDER ITEMS
create policy "Customers read own order items"
  on public.order_items for select
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.orders o
      where o.id = order_items.order_id and o.user_id = (select auth.uid())
    )
  );

create policy "Admins insert order items"
  on public.order_items for insert
  to authenticated
  with check (public.is_admin());

create policy "Admins update order items"
  on public.order_items for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins delete order items"
  on public.order_items for delete
  to authenticated
  using (public.is_admin());

-- PAYMENTS (read-only for owner/admin; written by server webhook via service role)
create policy "Customers read own payments"
  on public.payments for select
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.orders o
      where o.id = payments.order_id and o.user_id = (select auth.uid())
    )
  );

-- INVENTORY TRANSACTIONS (admin only)
create policy "Admins read inventory transactions"
  on public.inventory_transactions for select
  to authenticated
  using (public.is_admin());

create policy "Admins insert inventory transactions"
  on public.inventory_transactions for insert
  to authenticated
  with check (public.is_admin());
