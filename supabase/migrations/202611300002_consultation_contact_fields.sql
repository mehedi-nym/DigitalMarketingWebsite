alter table public.consultations
  add column if not exists email text,
  add column if not exists service text;
