alter table public.admin_invites add constraint admin_invites_email_check
  check (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$');

grant select, insert on public.admin_invites to authenticated;
create policy "Admins read invites" on public.admin_invites
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "Admins create invites" on public.admin_invites
  for insert to authenticated
  with check (public.has_role(auth.uid(), 'admin') and claimed_by is null and claimed_at is null);

create or replace function public.revoke_admin_access(_email text)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  _uid uuid := auth.uid();
  _target uuid;
  _own text;
begin
  if _uid is null or not public.has_role(_uid, 'admin') then
    raise exception 'not allowed';
  end if;
  select lower(u.email) into _own from auth.users u where u.id = _uid;
  if lower(_email) = _own then
    raise exception 'cannot remove own access';
  end if;
  select claimed_by into _target from public.admin_invites where email = lower(_email);
  if _target = _uid then
    raise exception 'cannot remove own access';
  end if;
  delete from public.admin_invites where email = lower(_email);
  if _target is not null then
    delete from public.user_roles where user_id = _target and role = 'admin';
  end if;
  return true;
end $$;
revoke execute on function public.revoke_admin_access(text) from public, anon;
grant execute on function public.revoke_admin_access(text) to authenticated;

insert into public.admin_invites (email) values ('biayotti@gmail.com'), ('gopokt@gmail.com')
  on conflict (email) do nothing;