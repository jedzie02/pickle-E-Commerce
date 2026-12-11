-- Add GCash QR payment support and payment-receipts storage bucket

-- 1. Extend public.orders.payment_status check constraint to allow pending_verification
alter table public.orders
  drop constraint if exists orders_payment_status_check;

alter table public.orders
  add constraint orders_payment_status_check
    check (payment_status in ('unpaid', 'pending_verification', 'paid', 'failed', 'expired', 'refunded', 'partially_refunded'));

-- 2. Extend public.payments with payment_method, gcash_reference_number, gcash_receipt_url, and pending_verification status
alter table public.payments
  add column if not exists payment_method text not null default 'stripe'
    check (payment_method in ('stripe', 'gcash_qr')),
  add column if not exists gcash_reference_number text,
  add column if not exists gcash_receipt_url text;

alter table public.payments
  drop constraint if exists payments_status_check;

alter table public.payments
  add constraint payments_status_check
    check (status in ('pending', 'pending_verification', 'paid', 'failed', 'expired', 'refunded', 'partially_refunded'));

create index if not exists idx_payments_method_status
  on public.payments (payment_method, status);

-- 3. Allow confirm_order_payment and release_order_reservation to process pending_verification orders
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

  if v_order.payment_status not in ('unpaid', 'pending_verification') or v_order.order_status <> 'pending' then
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

  if v_order.order_status <> 'pending' or v_order.payment_status not in ('unpaid', 'pending_verification') then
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
  where order_id = p_order_id and status in ('pending', 'pending_verification');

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

revoke all on function public.confirm_order_payment(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.confirm_order_payment(uuid, text, text, text) to service_role;

revoke all on function public.release_order_reservation(uuid, text, text) from public, anon, authenticated;
grant execute on function public.release_order_reservation(uuid, text, text) to service_role;

-- 4. Storage bucket for GCash payment receipts
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'payment-receipts',
  'payment-receipts',
  true,
  5242880, -- 5 MB max per receipt
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Customers and admins read payment receipts"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'payment-receipts'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or private.is_admin()
    )
  );

create policy "Customers upload own payment receipts"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'payment-receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Admins delete payment receipts"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'payment-receipts'
    and private.is_admin()
  );
