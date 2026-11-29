create table if not exists public.consultation_reserved_slots (
  reserved_date date not null,
  reserved_time time without time zone not null,
  reason text,
  created_at timestamp with time zone not null default now(),
  constraint consultation_reserved_slots_pkey primary key (reserved_date, reserved_time),
  constraint consultation_reserved_slots_time_check check (
    reserved_time in ('10:00', '11:00', '12:00', '14:00', '15:00', '16:00')
  )
);

alter table public.consultation_reserved_slots enable row level security;
revoke all on public.consultation_reserved_slots from anon, authenticated;

create or replace function public.enforce_consultation_reserved_slot_limits()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  month_key integer := extract(year from new.reserved_date)::integer * 100
    + extract(month from new.reserved_date)::integer;
begin
  -- Serialize changes per calendar month so concurrent edits cannot exceed five dates.
  perform pg_advisory_xact_lock(98173, month_key);

  if not exists (
    select 1
    from public.consultation_reserved_slots
    where reserved_date = new.reserved_date
  ) and (
    select count(distinct reserved_date)
    from public.consultation_reserved_slots
    where reserved_date >= date_trunc('month', new.reserved_date)::date
      and reserved_date < (date_trunc('month', new.reserved_date) + interval '1 month')::date
  ) >= 5 then
    raise exception 'No more than five dates can have reserved consultation slots in one month.';
  end if;

  if exists (
    select 1
    from public.consultations c
    where c.consultation_date = new.reserved_date
      and c.consultation_time = new.reserved_time
      and lower(coalesce(c.status, 'pending')) not in
        ('cancelled', 'canceled', 'rejected', 'declined', 'void', 'no_show', 'no show')
  ) then
    raise exception 'That consultation time is already booked.';
  end if;

  return new;
end;
$$;

drop trigger if exists consultation_reserved_slot_limits on public.consultation_reserved_slots;
create trigger consultation_reserved_slot_limits
before insert or update on public.consultation_reserved_slots
for each row execute function public.enforce_consultation_reserved_slot_limits();

create or replace function public.get_consultation_availability(p_date date default null)
returns table (
  consultation_date date,
  consultation_time time without time zone,
  status text
)
language sql
stable
security definer
set search_path = public
as $$
  select c.consultation_date, c.consultation_time, c.status
  from public.consultations as c
  where (p_date is null or c.consultation_date = p_date)
    and lower(coalesce(c.status, 'pending')) not in
      ('cancelled', 'canceled', 'rejected', 'declined', 'void', 'no_show', 'no show')
  union all
  select r.reserved_date, r.reserved_time, 'reserved'::text
  from public.consultation_reserved_slots as r
  where p_date is null or r.reserved_date = p_date;
$$;

revoke all on function public.get_consultation_availability(date) from public;
grant execute on function public.get_consultation_availability(date) to anon, authenticated;
