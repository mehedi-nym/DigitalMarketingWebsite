alter table public.consultations
  add column if not exists email text,
  add column if not exists service text,
  add column if not exists meeting_type text not null default 'online';

alter table public.consultations
  drop constraint if exists consultations_meeting_type_check;

alter table public.consultations
  add constraint consultations_meeting_type_check
  check (meeting_type in ('online', 'offline'));

alter table public.consultation_settings
  add column if not exists office_address text,
  add column if not exists office_map_url text;
