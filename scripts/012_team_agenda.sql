-- Agenda do time: dia fixo de jogo e datas em que o time não joga.
-- Paste this whole script in the Supabase SQL Editor. Do not run it by file path.
--
-- Additive only: two new columns on public.team_share. Does not UPDATE or DELETE
-- any row, and does not touch matches, players or stats.
--
-- agenda_weekday: 0 = domingo ... 6 = sábado. Null means "use the weekday the
-- team plays most", which the app works out from its matches.
--
-- RLS stays as it is. The app reads and writes these columns on the server with
-- the service role, after checking that the user is the owner or an admin.

alter table public.team_share
  add column if not exists agenda_weekday smallint check (agenda_weekday between 0 and 6);

alter table public.team_share
  add column if not exists agenda_blocked_dates date[] not null default '{}';
