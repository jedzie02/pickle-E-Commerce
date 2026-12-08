-- Phase 4: Supabase Storage Bucket & Policies for Product Images

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880, -- 5 MB max per image
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Public read access for storefront images
create policy "Public reads product images"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'product-images');

-- Admin upload/replace/delete policies (upsert requires SELECT + INSERT + UPDATE)
create policy "Admins upload product images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'product-images'
    and private.is_admin()
  );

create policy "Admins update product images"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'product-images'
    and private.is_admin()
  )
  with check (
    bucket_id = 'product-images'
    and private.is_admin()
  );

create policy "Admins delete product images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'product-images'
    and private.is_admin()
  );
