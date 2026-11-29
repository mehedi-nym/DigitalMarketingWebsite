alter table public.consultation_settings
  add column if not exists office_map_url text;
