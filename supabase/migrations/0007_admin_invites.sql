-- Invitations d'admin par courriel : si la personne a déjà un compte, elle devient admin tout de suite ;
-- sinon, elle le devient en créant son compte avec ce courriel. Relançable.

create table if not exists public.admin_invites (
  email text primary key,
  invited_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.admin_invites enable row level security;
drop policy if exists "admin" on public.admin_invites;
create policy "admin" on public.admin_invites for all using (public.is_admin()) with check (public.is_admin());

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, role)
  values (new.id, new.email,
    case when not exists (select 1 from public.profiles where role = 'admin')
           or exists (select 1 from public.admin_invites where lower(email) = lower(new.email))
         then 'admin' else 'manager' end);
  delete from public.admin_invites where lower(email) = lower(new.email);
  insert into public.workshop_managers (workshop_id, user_id)
    select workshop_id, new.id from public.workshop_invites where lower(email) = lower(new.email)
    on conflict do nothing;
  delete from public.workshop_invites where lower(email) = lower(new.email);
  return new;
end $$;

create or replace function public.invite_admin(mail text) returns text
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Réservé aux organisateurs'; end if;
  mail := lower(trim(mail));
  if exists (select 1 from public.profiles where lower(email) = mail) then
    update public.profiles set role = 'admin' where lower(email) = mail;
    return 'promu';
  end if;
  insert into public.admin_invites (email, invited_by) values (mail, auth.uid()) on conflict do nothing;
  return 'invité';
end $$;

grant select, insert, update, delete on public.admin_invites to authenticated;
grant execute on function public.invite_admin(text) to authenticated;
