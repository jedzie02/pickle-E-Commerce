-- Phase 1: Explicit Least-Privilege Postgres Table Grants for Supabase Data API
-- RLS controls row visibility; table GRANTs control which roles can reach the table at all.

grant usage on schema public to anon, authenticated, service_role;

-- Public storefront catalog read access for anonymous visitors
grant select on table
  public.categories,
  public.products,
  public.product_images,
  public.product_variants
to anon;

-- Authenticated users & admins (RLS enforces row ownership and private.is_admin())
grant select, insert, update, delete on table
  public.profiles,
  public.categories,
  public.products,
  public.product_images,
  public.product_variants,
  public.shipping_addresses,
  public.orders,
  public.order_items
to authenticated;

grant select on table public.payments to authenticated;
grant select, insert on table public.inventory_transactions to authenticated;

-- Service role full access for trusted server webhooks & atomic RPCs
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
