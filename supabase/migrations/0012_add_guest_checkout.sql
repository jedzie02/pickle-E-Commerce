-- Add guest checkout support: nullable orders.user_id, guest_email, and opaque guest_access_token.
-- Keeps RLS on public.orders strictly restricted (anon has no direct table access);
-- guest order reads/mutations happen exclusively through server-side service_role helpers
-- after validating guest_access_token or (order_number + guest_email).

-- 1. Allow nullable user_id and add guest identity columns on public.orders
alter table public.orders
  alter column user_id drop not null;

alter table public.orders
  add column if not exists guest_email text,
  add column if not exists guest_access_token text;

alter table public.orders
  drop constraint if exists orders_owner_identity_check;

alter table public.orders
  add constraint orders_owner_identity_check
    check (
      user_id is not null
      or (
        guest_email is not null
        and length(trim(guest_email)) > 0
        and guest_access_token is not null
        and length(guest_access_token) >= 32
      )
    );

-- 2. Partial indexes for fast guest token and order-number+email lookups
create unique index if not exists idx_orders_guest_access_token
  on public.orders (guest_access_token)
  where guest_access_token is not null;

create index if not exists idx_orders_number_guest_email
  on public.orders (order_number, lower(guest_email))
  where guest_email is not null;

-- 3. Replace create_order_with_reservation to support both signed-in and guest orders
drop function if exists public.create_order_with_reservation(
  uuid,
  text,
  jsonb,
  integer,
  text,
  jsonb
);

create or replace function public.create_order_with_reservation(
  p_user_id uuid,
  p_order_number text,
  p_shipping_address jsonb,
  p_shipping_fee_centavos integer,
  p_customer_notes text,
  p_items jsonb,
  p_guest_email text default null,
  p_guest_access_token text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
  v_subtotal integer := 0;
  v_item record;
  v_variant record;
  v_clean_guest_email text;
  v_clean_guest_token text;
begin
  v_clean_guest_email := nullif(lower(trim(coalesce(p_guest_email, ''))), '');
  v_clean_guest_token := nullif(trim(coalesce(p_guest_access_token, '')), '');

  if p_user_id is not null then
    if auth.uid() is not null and auth.uid() <> p_user_id then
      raise exception 'Forbidden: user mismatch';
    end if;
  else
    if v_clean_guest_email is null or v_clean_guest_token is null or length(v_clean_guest_token) < 32 then
      raise exception 'Guest orders require a valid email and access token';
    end if;
  end if;

  if p_shipping_fee_centavos < 0 then
    raise exception 'Invalid shipping fee';
  end if;

  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'Cart cannot be empty';
  end if;

  -- Create order header first with temporary 0 subtotal, then update after validating items
  insert into public.orders (
    order_number,
    user_id,
    guest_email,
    guest_access_token,
    order_status,
    payment_status,
    subtotal_centavos,
    shipping_fee_centavos,
    total_centavos,
    shipping_address_snapshot,
    customer_notes,
    reserved_until
  ) values (
    p_order_number,
    p_user_id,
    case when p_user_id is null then v_clean_guest_email else null end,
    case when p_user_id is null then v_clean_guest_token else null end,
    'pending',
    'unpaid',
    0,
    p_shipping_fee_centavos,
    p_shipping_fee_centavos,
    p_shipping_address,
    nullif(trim(coalesce(p_customer_notes, '')), ''),
    now() + interval '30 minutes'
  )
  returning id into v_order_id;

  -- Lock variants in deterministic UUID order to prevent deadlocks under concurrency
  for v_item in
    select
      (elem ->> 'variant_id')::uuid as variant_id,
      sum((elem ->> 'quantity')::integer)::integer as quantity
    from jsonb_array_elements(p_items) as elem
    group by (elem ->> 'variant_id')::uuid
    order by (elem ->> 'variant_id')::uuid
  loop
    if v_item.quantity is null or v_item.quantity <= 0 then
      raise exception 'Invalid quantity for variant %', v_item.variant_id;
    end if;

    select
      pv.id,
      pv.product_id,
      pv.sku,
      pv.title as variant_title,
      pv.price_centavos,
      pv.stock_quantity,
      pv.reserved_quantity,
      pv.is_active as variant_active,
      p.name as product_name,
      p.is_active as product_active,
      c.is_active as category_active
    into v_variant
    from public.product_variants pv
    join public.products p on p.id = pv.product_id
    join public.categories c on c.id = p.category_id
    where pv.id = v_item.variant_id
    for update of pv;

    if not found then
      raise exception 'Variant % not found', v_item.variant_id;
    end if;

    if not (v_variant.variant_active and v_variant.product_active and v_variant.category_active) then
      raise exception 'Product % is no longer available', v_variant.product_name;
    end if;

    if (v_variant.stock_quantity - v_variant.reserved_quantity) < v_item.quantity then
      raise exception 'Insufficient stock for % (%)', v_variant.product_name, v_variant.variant_title;
    end if;

    update public.product_variants
    set reserved_quantity = reserved_quantity + v_item.quantity
    where id = v_variant.id;

    insert into public.order_items (
      order_id,
      product_id,
      variant_id,
      product_name,
      variant_title,
      sku,
      unit_price_centavos,
      quantity,
      line_total_centavos
    ) values (
      v_order_id,
      v_variant.product_id,
      v_variant.id,
      v_variant.product_name,
      v_variant.variant_title,
      v_variant.sku,
      v_variant.price_centavos,
      v_item.quantity,
      v_variant.price_centavos * v_item.quantity
    );

    insert into public.inventory_transactions (
      variant_id,
      order_id,
      performed_by,
      transaction_type,
      quantity_delta,
      reserved_delta,
      reason
    ) values (
      v_variant.id,
      v_order_id,
      p_user_id,
      'reserve',
      0,
      v_item.quantity,
      'Checkout reservation for order ' || p_order_number
    );

    v_subtotal := v_subtotal + (v_variant.price_centavos * v_item.quantity);
  end loop;

  update public.orders
  set
    subtotal_centavos = v_subtotal,
    total_centavos = v_subtotal + p_shipping_fee_centavos
  where id = v_order_id;

  return v_order_id;
end;
$$;

revoke all on function public.create_order_with_reservation(
  uuid,
  text,
  jsonb,
  integer,
  text,
  jsonb,
  text,
  text
) from public, anon, authenticated;

grant execute on function public.create_order_with_reservation(
  uuid,
  text,
  jsonb,
  integer,
  text,
  jsonb,
  text,
  text
) to service_role;
