-- A signed-in account can only ask about itself; policies always pass auth.uid().
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role = _role
      and (auth.uid() is null or _user_id = auth.uid())
  )
$$;

create table public.security_events (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  kind text not null check (kind in ('rate_limited', 'event_rejected')),
  detail text not null default '' check (length(detail) <= 120)
);
create index security_events_at_idx on public.security_events (at desc);
grant select on public.security_events to authenticated;
grant all on public.security_events to service_role;
alter table public.security_events enable row level security;
create policy "Admins read security events" on public.security_events
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));

create table public.rate_limits (
  bucket text not null check (length(bucket) <= 120),
  window_start timestamptz not null,
  hits integer not null default 1,
  primary key (bucket, window_start)
);
create index rate_limits_window_idx on public.rate_limits (window_start);
grant all on public.rate_limits to service_role;
alter table public.rate_limits enable row level security;

-- Counts one hit for the bucket in the current window and says whether it is still allowed.
create or replace function public.rate_limit_hit(_bucket text, _limit integer, _window_seconds integer)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  _secs integer := least(greatest(_window_seconds, 1), 86400);
  _start timestamptz := to_timestamp(floor(extract(epoch from now()) / _secs) * _secs);
  _hits integer;
begin
  insert into public.rate_limits (bucket, window_start) values (left(_bucket, 120), _start)
  on conflict (bucket, window_start) do update set hits = public.rate_limits.hits + 1
  returning hits into _hits;
  if _hits = _limit + 1 then
    insert into public.security_events (kind, detail)
    values ('rate_limited', split_part(_bucket, ':', 1));
  end if;
  if random() < 0.02 then
    delete from public.rate_limits where window_start < now() - interval '1 day';
  end if;
  return _hits <= _limit;
end $$;
revoke execute on function public.rate_limit_hit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, integer, integer) to service_role;