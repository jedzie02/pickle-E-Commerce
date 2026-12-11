-- Add regional Philippine shipping tier columns to store_settings

alter table public.store_settings
  add column if not exists luzon_shipping_centavos integer not null default 20000 check (luzon_shipping_centavos >= 0),
  add column if not exists visayas_shipping_centavos integer not null default 30000 check (visayas_shipping_centavos >= 0),
  add column if not exists mindanao_shipping_centavos integer not null default 35000 check (mindanao_shipping_centavos >= 0);
