-- Gérants d'atelier : l'admin donne l'accès à un atelier par courriel.
-- Si la personne n'a pas encore de compte, l'invitation l'attend et s'applique à son inscription.
-- Ce script peut être relancé sans erreur.

create table if not exists public.workshop_invites (
  workshop_id text not null references public.workshops (id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now(),
  primary key (workshop_id, email)
);
alter table public.workshop_invites enable row level security;
drop policy if exists "admin" on public.workshop_invites;
create policy "admin" on public.workshop_invites for all using (public.is_admin()) with check (public.is_admin());

-- À l'inscription : profil (le premier compte devient admin) et application des invitations en attente
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, role)
  values (new.id, new.email, case when exists (select 1 from public.profiles where role = 'admin') then 'manager' else 'admin' end);
  insert into public.workshop_managers (workshop_id, user_id)
    select workshop_id, new.id from public.workshop_invites where lower(email) = lower(new.email)
    on conflict do nothing;
  delete from public.workshop_invites where lower(email) = lower(new.email);
  return new;
end $$;

-- Qui a accès à quoi (admin seulement) : gérants actifs et invitations en attente
create or replace function public.workshop_access()
returns table (workshop_id text, email text, pending boolean)
language sql stable security definer set search_path = public as $$
  select m.workshop_id, p.email, false from public.workshop_managers m join public.profiles p on p.id = m.user_id
  where public.is_admin()
  union all
  select i.workshop_id, i.email, true from public.workshop_invites i
  where public.is_admin()
  order by 2
$$;

-- Donner l'accès à un atelier : lien direct si le compte existe, sinon invitation
create or replace function public.grant_workshop(w text, mail text) returns text
language plpgsql security definer set search_path = public as $$
declare uid uuid;
begin
  if not public.is_admin() then raise exception 'Réservé aux organisateurs'; end if;
  if not exists (select 1 from public.workshops where id = w) then
    raise exception 'Atelier pas encore enregistré, réessaie dans un instant';
  end if;
  mail := lower(trim(mail));
  select id into uid from public.profiles where lower(email) = mail;
  if uid is null then
    insert into public.workshop_invites (workshop_id, email) values (w, mail) on conflict do nothing;
    return 'invité';
  end if;
  insert into public.workshop_managers (workshop_id, user_id) values (w, uid) on conflict do nothing;
  return 'ajouté';
end $$;

create or replace function public.revoke_workshop(w text, mail text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Réservé aux organisateurs'; end if;
  mail := lower(trim(mail));
  delete from public.workshop_invites where workshop_id = w and lower(email) = mail;
  delete from public.workshop_managers m using public.profiles p
    where m.workshop_id = w and m.user_id = p.id and lower(p.email) = mail;
end $$;

grant select, insert, update, delete on public.workshop_invites to authenticated;
grant execute on function public.workshop_access(), public.grant_workshop(text, text), public.revoke_workshop(text, text) to authenticated;
