-- Phase 1 Hardening: Lock down SECURITY DEFINER RPCs & add covering FK indexes

-- 1. Move is_admin() into a non-exposed schema so it is not callable via /rest/v1/rpc/is_admin
create schema if not exists private;
grant usage on schema private to anon, authenticated, service_role;

create or replace function private.is_admin()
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

grant execute on function private.is_admin() to anon, authenticated, service_role;

-- Update policies to reference private.is_admin()
drop policy if exists "Users view own profile or admin views all" on public.profiles;
create policy "Users view own profile or admin views all"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id or private.is_admin());

drop policy if exists "Users update own profile without escalating role" on public.profiles;
create policy "Users update own profile without escalating role"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id or private.is_admin())
  with check (
    private.is_admin()
    or (
      (select auth.uid()) = id
      and role = (select p.role from public.profiles p where p.id = (select auth.uid()))
    )
  );

drop policy if exists "Admins insert profiles" on public.profiles;
create policy "Admins insert profiles" on public.profiles for insert to authenticated with check (private.is_admin());

drop policy if exists "Admins delete profiles" on public.profiles;
create policy "Admins delete profiles" on public.profiles for delete to authenticated using (private.is_admin());

drop policy if exists "Public reads active categories" on public.categories;
create policy "Public reads active categories" on public.categories for select to anon, authenticated using (is_active = true or private.is_admin());

drop policy if exists "Admins insert categories" on public.categories;
create policy "Admins insert categories" on public.categories for insert to authenticated with check (private.is_admin());

drop policy if exists "Admins update categories" on public.categories;
create policy "Admins update categories" on public.categories for update to authenticated using (private.is_admin()) with check (private.is_admin());

drop policy if exists "Admins delete categories" on public.categories;
create policy "Admins delete categories" on public.categories for delete to authenticated using (private.is_admin());

drop policy if exists "Public reads active products in active categories" on public.products;
create policy "Public reads active products in active categories"
  on public.products for select to anon, authenticated
  using (
    private.is_admin()
    or (
      is_active = true
      and exists (select 1 from public.categories c where c.id = products.category_id and c.is_active = true)
    )
  );

drop policy if exists "Admins insert products" on public.products;
create policy "Admins insert products" on public.products for insert to authenticated with check (private.is_admin());

drop policy if exists "Admins update products" on public.products;
create policy "Admins update products" on public.products for update to authenticated using (private.is_admin()) with check (private.is_admin());

drop policy if exists "Admins delete products" on public.products;
create policy "Admins delete products" on public.products for delete to authenticated using (private.is_admin());

drop policy if exists "Public reads images of active products" on public.product_images;
create policy "Public reads images of active products"
  on public.product_images for select to anon, authenticated
  using (
    private.is_admin()
    or exists (
      select 1 from public.products p
      join public.categories c on c.id = p.category_id
      where p.id = product_images.product_id and p.is_active = true and c.is_active = true
    )
  );

drop policy if exists "Admins insert product images" on public.product_images;
create policy "Admins insert product images" on public.product_images for insert to authenticated with check (private.is_admin());

drop policy if exists "Admins update product images" on public.product_images;
create policy "Admins update product images" on public.product_images for update to authenticated using (private.is_admin()) with check (private.is_admin());

drop policy if exists "Admins delete product images" on public.product_images;
create policy "Admins delete product images" on public.product_images for delete to authenticated using (private.is_admin());

drop policy if exists "Public reads active variants of active products" on public.product_variants;
create policy "Public reads active variants of active products"
  on public.product_variants for select to anon, authenticated
  using (
    private.is_admin()
    or (
      is_active = true
      and exists (
        select 1 from public.products p
        join public.categories c on c.id = p.category_id
        where p.id = product_variants.product_id and p.is_active = true and c.is_active = true
      )
    )
  );

drop policy if exists "Admins insert product variants" on public.product_variants;
create policy "Admins insert product variants" on public.product_variants for insert to authenticated with check (private.is_admin());

drop policy if exists "Admins update product variants" on public.product_variants;
create policy "Admins update product variants" on public.product_variants for update to authenticated using (private.is_admin()) with check (private.is_admin());

drop policy if exists "Admins delete product variants" on public.product_variants;
create policy "Admins delete product variants" on public.product_variants for delete to authenticated using (private.is_admin());

drop policy if exists "Customers read own shipping addresses" on public.shipping_addresses;
create policy "Customers read own shipping addresses" on public.shipping_addresses for select to authenticated using ((select auth.uid()) = user_id or private.is_admin());

drop policy if exists "Customers insert own shipping addresses" on public.shipping_addresses;
create policy "Customers insert own shipping addresses" on public.shipping_addresses for insert to authenticated with check ((select auth.uid()) = user_id or private.is_admin());

drop policy if exists "Customers update own shipping addresses" on public.shipping_addresses;
create policy "Customers update own shipping addresses" on public.shipping_addresses for update to authenticated using ((select auth.uid()) = user_id or private.is_admin()) with check ((select auth.uid()) = user_id or private.is_admin());

drop policy if exists "Customers delete own shipping addresses" on public.shipping_addresses;
create policy "Customers delete own shipping addresses" on public.shipping_addresses for delete to authenticated using ((select auth.uid()) = user_id or private.is_admin());

drop policy if exists "Customers read own orders" on public.orders;
create policy "Customers read own orders" on public.orders for select to authenticated using ((select auth.uid()) = user_id or private.is_admin());

drop policy if exists "Admins insert orders" on public.orders;
create policy "Admins insert orders" on public.orders for insert to authenticated with check (private.is_admin());

drop policy if exists "Admins update orders" on public.orders;
create policy "Admins update orders" on public.orders for update to authenticated using (private.is_admin()) with check (private.is_admin());

drop policy if exists "Admins delete orders" on public.orders;
create policy "Admins delete orders" on public.orders for delete to authenticated using (private.is_admin());

drop policy if exists "Customers read own order items" on public.order_items;
create policy "Customers read own order items"
  on public.order_items for select to authenticated
  using (
    private.is_admin()
    or exists (select 1 from public.orders o where o.id = order_items.order_id and o.user_id = (select auth.uid()))
  );

drop policy if exists "Admins insert order items" on public.order_items;
create policy "Admins insert order items" on public.order_items for insert to authenticated with check (private.is_admin());

drop policy if exists "Admins update order items" on public.order_items;
create policy "Admins update order items" on public.order_items for update to authenticated using (private.is_admin()) with check (private.is_admin());

drop policy if exists "Admins delete order items" on public.order_items;
create policy "Admins delete order items" on public.order_items for delete to authenticated using (private.is_admin());

drop policy if exists "Customers read own payments" on public.payments;
create policy "Customers read own payments"
  on public.payments for select to authenticated
  using (
    private.is_admin()
    or exists (select 1 from public.orders o where o.id = payments.order_id and o.user_id = (select auth.uid()))
  );

drop policy if exists "Admins read inventory transactions" on public.inventory_transactions;
create policy "Admins read inventory transactions" on public.inventory_transactions for select to authenticated using (private.is_admin());

drop policy if exists "Admins insert inventory transactions" on public.inventory_transactions;
create policy "Admins insert inventory transactions" on public.inventory_transactions for insert to authenticated with check (private.is_admin());

drop function if exists public.is_admin();

-- 2. Lock SECURITY DEFINER trigger & RPCs so clients cannot call them directly via Data API
revoke all on function public.handle_new_user() from public, anon, authenticated;

revoke all on function public.create_order_with_reservation(uuid, text, jsonb, integer, text, jsonb) from public, anon, authenticated;
grant execute on function public.create_order_with_reservation(uuid, text, jsonb, integer, text, jsonb) to service_role;

-- 3. Add covering indexes for foreign keys flagged by performance advisor
create index if not exists idx_inventory_tx_performed_by on public.inventory_transactions (performed_by);
create index if not exists idx_order_items_product on public.order_items (product_id);
create index if not exists idx_order_items_variant on public.order_items (variant_id);
