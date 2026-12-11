-- Add optional paddle discovery attributes to public.products
-- Nullable so non-paddle items (balls, bags, accessories) do not require them.

alter table public.products
  add column if not exists skill_level text
    check (skill_level in ('beginner', 'intermediate', 'advanced')),
  add column if not exists playstyle text
    check (playstyle in ('power', 'control', 'all_court'));

create index if not exists idx_products_active_skill_playstyle
  on public.products (skill_level, playstyle)
  where is_active = true;
