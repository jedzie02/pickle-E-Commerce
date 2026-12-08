-- Fix pass: Webhook event history idempotency, late/cancelled payment guard,
-- null payment_intent handling, and atomic restock RPC for cancelled paid orders.

alter table public.payments
  add column if not exists processed_event_ids text[] not null default '{}';

update public.payments
set processed_event_ids = array[last_webhook_event_id]
where last_webhook_event_id is not null
  and not (last_webhook_event_id = any(processed_event_ids));

create index if not exists idx_payments_processed_events
  on public.payments using gin (processed_event_ids);

create or replace function public.confirm_order_payment(
  p_order_id uuid,
  p_webhook_event_id text,
  p_payment_intent_id text default null,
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
  v_clean_pi text;
begin
  if exists (
    select 1
    from public.payments
    where last_webhook_event_id = p_webhook_event_id
       or p_webhook_event_id = any(processed_event_ids)
  ) then
    return false;
  end if;

  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'Order % not found', p_order_id;
  end if;

  -- Only unpaid pending orders may transition to paid & processing.
  -- Prevents double deduction on post-refund replay and blocks late payments on expired/cancelled orders.
  if v_order.payment_status <> 'unpaid' or v_order.order_status <> 'pending' then
    return false;
  end if;

  v_clean_pi := nullif(trim(coalesce(p_payment_intent_id, '')), '');

  update public.orders
  set
    payment_status = 'paid',
    order_status = 'processing',
    paid_at = coalesce(paid_at, now()),
    reserved_until = null
  where id = p_order_id;

  update public.payments
  set
    status = 'paid',
    provider_payment_intent_id = coalesce(v_clean_pi, provider_payment_intent_id),
    last_webhook_event_id = p_webhook_event_id,
    processed_event_ids = case
      when p_webhook_event_id = any(processed_event_ids) then processed_event_ids
      else array_append(processed_event_ids, p_webhook_event_id)
    end,
    payment_method_type = coalesce(p_payment_method_type, payment_method_type)
  where order_id = p_order_id;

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

create or replace function public.restock_cancelled_order_items(
  p_order_id uuid,
  p_admin_user_id uuid,
  p_reason text default 'Admin restock on cancelled order'
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item record;
  v_count integer := 0;
begin
  for v_item in
    select variant_id, quantity
    from public.order_items
    where order_id = p_order_id and variant_id is not null
    order by variant_id
  loop
    update public.product_variants
    set stock_quantity = stock_quantity + v_item.quantity
    where id = v_item.variant_id;

    insert into public.inventory_transactions (
      variant_id,
      order_id,
      performed_by,
      transaction_type,
      quantity_delta,
      reserved_delta,
      reason
    ) values (
      v_item.variant_id,
      p_order_id,
      p_admin_user_id,
      'refund_restock',
      v_item.quantity,
      0,
      p_reason
    );

    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;

revoke all on function public.restock_cancelled_order_items(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.restock_cancelled_order_items(uuid, uuid, text) to service_role;
