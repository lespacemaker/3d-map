-- Droits d'accès de l'API : les nouveaux projets Supabase ne les donnent plus automatiquement.
-- Les règles RLS décident ensuite qui peut lire ou modifier quoi.
grant usage on schema public to anon, authenticated;
grant select on public.floors, public.plan_versions, public.floors_public, public.zones, public.workshops,
  public.workshop_photos, public.walls to anon, authenticated;
grant select, insert, update, delete on public.floors, public.plan_versions, public.zones, public.workshops,
  public.workshop_managers, public.workshop_photos, public.walls, public.profiles to authenticated;
grant execute on function public.is_admin(), public.manages(text), public.activate_plan(uuid) to anon, authenticated;
