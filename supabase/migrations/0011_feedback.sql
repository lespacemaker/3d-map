-- Retours des visiteurs (bouton « Un commentaire ? » de la carte). Tout le monde peut écrire ; seuls les admins lisent. Relançable.
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  message text not null check (char_length(message) between 3 and 2000),
  email text check (email is null or char_length(email) <= 200),
  context text check (context is null or char_length(context) <= 300),
  done boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.feedback enable row level security;
drop policy if exists "envoi public" on public.feedback;
drop policy if exists "admin" on public.feedback;
create policy "envoi public" on public.feedback for insert with check (done = false);
create policy "admin" on public.feedback for all using (public.is_admin()) with check (public.is_admin());

grant insert on public.feedback to anon, authenticated;
grant select, update, delete on public.feedback to authenticated;
