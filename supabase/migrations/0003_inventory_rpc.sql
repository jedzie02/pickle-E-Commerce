-- Phase 1: Atomic PostgreSQL RPCs for Oversell-Safe Checkout & Payment Lifecycle

-- 1. Create pending order & reserve variant stock atomically
-- p_items format: [{"variant_id": "<uuid>", "quantity": 2}, ...]
create or replace function public.create_order_with_reservation(
  p_user_id uuid,
  p_order_number text,
  p_shipping_address jsonb,
  p_shipping_fee_centavos integer,
  p_customer_notes text,
  p_items jsonb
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
begin
  if auth.uid() is not null and auth.uid() <> p_user_id then
    raise exception 'Forbidden: user mismatch';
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

-- 2. Confirm payment from verified Stripe webhook (idempotent)
create or replace function public.confirm_order_payment(
  p_order_id uuid,
  p_webhook_event_id text,
  p_payment_intent_id text,
  p_payment_method_type text default null
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order record;
  v_item record;
begin
  if exists (select 1 from public.payments where last_webhook_event_id = p_webhook_event_id) then
    return false;
  end if;

  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'Order % not found', p_order_id;
  end if;

  if v_order.payment_status = 'paid' then
    return false;
  end if;

  update public.orders
  set
    payment_status = 'paid',
    order_status = case when order_status = 'pending' then 'processing' else order_status end,
    paid_at = coalesce(paid_at, now()),
    reserved_until = null
  where id = p_order_id;

  update public.payments
  set
    status = 'paid',
    provider_payment_intent_id = coalesce(p_payment_intent_id, provider_payment_intent_id),
    last_webhook_event_id = p_webhook_event_id,
    payment_method_type = coalesce(p_payment_method_type, payment_method_type)
  where order_id = p_order_id;

  -- Convert reserved stock into deducted physical stock
  for v_item in
    select variant_id, quantity
    from public.order_items
    where order_id = p_order_id and variant_id is not null
    order by variant_id
  loop
    update public.product_variants
    set
      stock_quantity = greatest(0, stock_quantity - v_item.quantity),
      reserved_quantity = greatest(0, reserved_quantity - v_item.quantity)
    where id = v_item.variant_id;

    insert into public.inventory_transactions (
      variant_id,
      order_id,
      transaction_type,
      quantity_delta,
      reserved_delta,
      reason
    ) values (
      v_item.variant_id,
      p_order_id,
      'sale_deduct',
      -v_item.quantity,
      -v_item.quantity,
      'Payment confirmed for order ' || v_order.order_number
    );
  end loop;

  return true;
end;
$$;

-- 3. Release stock reservation when an unpaid order expires or is cancelled
create or replace function public.release_order_reservation(
  p_order_id uuid,
  p_new_payment_status text default 'expired',
  p_reason text default 'Reservation expired'
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order record;
  v_item record;
begin
  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    return false;
  end if;

  if v_order.order_status <> 'pending' or v_order.payment_status <> 'unpaid' then
    return false;
  end if;

  update public.orders
  set
    order_status = 'cancelled',
    payment_status = p_new_payment_status,
    cancelled_at = now(),
    reserved_until = null
  where id = p_order_id;

  update public.payments
  set status = case when p_new_payment_status in ('failed', 'expired') then p_new_payment_status else status end
  where order_id = p_order_id and status = 'pending';

  for v_item in
    select variant_id, quantity
    from public.order_items
    where order_id = p_order_id and variant_id is not null
    order by variant_id
  loop
    update public.product_variants
    set reserved_quantity = greatest(0, reserved_quantity - v_item.quantity)
    where id = v_item.variant_id;

    insert into public.inventory_transactions (
      variant_id,
      order_id,
      transaction_type,
      quantity_delta,
      reserved_delta,
      reason
    ) values (
      v_item.variant_id,
      p_order_id,
      'release',
      0,
      -v_item.quantity,
      p_reason
    );
  end loop;

  return true;
end;
$$;

-- Restrict SECURITY DEFINER RPC execution to appropriate Postgres roles
revoke all on function public.create_order_with_reservation(uuid, text, jsonb, integer, text, jsonb) from public;
grant execute on function public.create_order_with_reservation(uuid, text, jsonb, integer, text, jsonb) to authenticated, service_role;

revoke all on function public.confirm_order_payment(uuid, text, text, text) from public;
grant execute on function public.confirm_order_payment(uuid, text, text, text) to service_role;

revoke all on function public.release_order_reservation(uuid, text, text) from public;
grant execute on function public.release_order_reservation(uuid, text, text) to service_role;

