-- Expose only availability fields to the public booking UI. This avoids
-- granting anonymous users access to consultation names or phone numbers.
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
      ('cancelled', 'canceled', 'rejected', 'declined', 'void', 'no_show', 'no show');
$$;

revoke all on function public.get_consultation_availability(date) from public;
grant execute on function public.get_consultation_availability(date) to anon, authenticated;
