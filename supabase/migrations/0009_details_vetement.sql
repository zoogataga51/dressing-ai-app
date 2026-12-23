-- Dressing AI : manches, longueur, décolleté, transparence (2026-12-23)
--
-- Remplis par la même analyse photo que le reste de la fiche, puis corrigeables.
-- Vide = pas encore renseigné (anciens vêtements, ou l'IA n'a pas pu le voir).
-- « unknown » = la personne a choisi « Je ne sais pas ».
-- Colonnes facultatives : les fiches existantes et les anciennes versions de l'appli ne changent pas.

alter table public.garments
  add column if not exists sleeves text check (sleeves in ('none', 'short', 'mid', 'long', 'unknown')),
  add column if not exists length text check (length in ('above_knee', 'knee', 'calf', 'ankle', 'unknown')),
  add column if not exists neckline text check (neckline in ('high', 'crew', 'light', 'deep', 'unknown')),
  add column if not exists sheer text check (sheer in ('no', 'yes', 'unknown'));
