-- Calage des plans uploadés et activation d'une version.
-- rect = [x0, y0, x1, y1] : rectangle couvert par l'image dans le cadrage commun des plans (0..1).
alter table public.plan_versions add column if not exists rect jsonb not null default '[0, 0, 1, 1]'::jsonb;

create or replace view public.floors_public with (security_invoker = true) as
  select f.id, f.name, f.level, p.path as plan_path, p.aspect as plan_aspect, p.id as plan_id, p.rect as plan_rect
  from public.floors f
  join public.plan_versions p on p.floor_id = f.id and p.is_active;

-- Rend une version active (et désactive l'ancienne) en une seule opération. Réservé aux admins par RLS.
create or replace function public.activate_plan(v uuid) returns void
language plpgsql as $$
declare f text;
begin
  select floor_id into f from public.plan_versions where id = v;
  update public.plan_versions set is_active = false where floor_id = f and is_active and id <> v;
  update public.plan_versions set is_active = true where id = v;
end $$;
