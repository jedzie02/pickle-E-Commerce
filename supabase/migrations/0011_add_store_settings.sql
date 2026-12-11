-- Singleton store_settings table and store-assets storage bucket

create table if not exists public.store_settings (
  id text primary key default 'default' check (id = 'default'),
  gcash_enabled boolean not null default true,
  gcash_account_name text,
  gcash_account_number text,
  gcash_qr_url text,
  metro_manila_shipping_centavos integer not null default 15000 check (metro_manila_shipping_centavos >= 0),
  provincial_shipping_centavos integer not null default 25000 check (provincial_shipping_centavos >= 0),
  free_shipping_threshold_centavos integer not null default 500000 check (free_shipping_threshold_centavos >= 0),
  updated_at timestamptz not null default now()
);

create trigger trg_store_settings_updated_at
  before update on public.store_settings
  for each row execute function public.set_updated_at();

insert into public.store_settings (id)
values ('default')
on conflict (id) do nothing;

alter table public.store_settings enable row level security;

create policy "Public reads store settings"
  on public.store_settings for select
  to anon, authenticated
  using (true);

create policy "Admins insert store settings"
  on public.store_settings for insert
  to authenticated
  with check (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

create policy "Admins update store settings"
  on public.store_settings for update
  to authenticated
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

grant select on public.store_settings to anon, authenticated;
grant insert, update on public.store_settings to authenticated;

-- Store assets bucket (GCash QR & store media)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'store-assets',
  'store-assets',
  true,
  5242880, -- 5 MB max
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Public reads store assets"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'store-assets');

create policy "Admins upload store assets"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'store-assets'
    and private.is_admin()
  );

create policy "Admins update store assets"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'store-assets'
    and private.is_admin()
  )
  with check (
    bucket_id = 'store-assets'
    and private.is_admin()
  );

create policy "Admins delete store assets"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'store-assets'
    and private.is_admin()
  );
