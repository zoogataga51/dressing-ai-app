-- Dressing AI : une seule génération de looks à la fois par personne, jour et humeur (2026-12-21).
-- Deux demandes simultanées (ouverture de l'appli) produisaient deux séries de looks et deux coûts IA.
create table if not exists public.outfit_jobs (
  user_id uuid not null references public.profiles (id) on delete cascade,
  for_date date not null,
  mood text not null,
  started_at timestamptz not null default now(),
  primary key (user_id, for_date, mood)
);
alter table public.outfit_jobs enable row level security; -- aucun accès depuis l'appli (clé serveur uniquement)
