insert into public.store_settings (key, value, is_public)
values (
  'delivery_policy',
  '{"bands":[{"upto_km":15,"fee_cents":2500},{"upto_km":20,"fee_cents":3000},{"upto_km":25,"fee_cents":3500},{"upto_km":30,"fee_cents":4000},{"upto_km":35,"fee_cents":4500},{"upto_km":40,"fee_cents":5500},{"upto_km":45,"fee_cents":6000},{"upto_km":50,"fee_cents":6500}]}'::jsonb,
  true
)
on conflict (key) do update
set value = jsonb_set(store_settings.value, '{bands}', excluded.value -> 'bands', true)
where store_settings.value -> 'bands' is null;

insert into public.store_settings (key, value, is_public)
values ('cake_modifiers', '{"decor_cents":2000,"red_cents":1000,"colour_cents":2000}'::jsonb, false)
on conflict (key) do nothing;
