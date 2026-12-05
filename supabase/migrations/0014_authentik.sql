-- Connexion Authentik (OIDC). Relançable.
-- 1) Seules les personnes invitées (admin ou gérant d'atelier) peuvent créer un compte, par Authentik comme par mot de passe.
--    Exception : tant qu'il n'y a aucun admin, le premier compte peut se créer (il devient admin, comme avant).
--    Un compte déjà inscrit avec le même courriel (vérifié côté Authentik) est rattaché par Supabase : pas de nouveau compte, donc pas concerné.
-- 2) Récapitulatif : quels comptes se sont déjà connectés avec Authentik.

create or replace function public.guard_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.profiles where role = 'admin')
     and not exists (select 1 from public.admin_invites where lower(email) = lower(new.email))
     and not exists (select 1 from public.workshop_invites where lower(email) = lower(new.email))
  then
    raise exception 'Aucune invitation pour %', new.email;
  end if;
  return new;
end $$;

drop trigger if exists before_auth_user_created on auth.users;
create trigger before_auth_user_created
  before insert on auth.users
  for each row execute function public.guard_new_user();

-- Modes de connexion de chaque compte (admin seulement)
create or replace function public.account_logins()
returns table (id uuid, providers text[], last_sign_in_at timestamptz)
language sql stable security definer set search_path = public, auth as $$
  select u.id,
         coalesce(array_agg(distinct i.provider) filter (where i.provider is not null), '{}'),
         u.last_sign_in_at
  from auth.users u
  left join auth.identities i on i.user_id = u.id
  where public.is_admin()
  group by u.id
$$;

grant execute on function public.account_logins() to authenticated;
