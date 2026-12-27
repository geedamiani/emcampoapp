-- Fecha a leitura do banco para quem não tem conta.
-- Paste this whole script in the Supabase SQL Editor. Do not run it by file path.
--
-- Until now the public_read_* policies let anyone with the public key, which is
-- inside the site, read players (including WhatsApp), matches, line-ups, goals and
-- opponents of every team. teams_read_all did the same for the teams table.
--
-- Changes only permissions. Does not touch any row.
-- The public pages (/<slug>) keep working: they read on the server with the
-- service role. Owners and invited admins keep their own policies.
-- Independent of 012: the two can run in any order.

begin;

drop policy if exists public_read_players on public.players;
drop policy if exists public_read_matches on public.matches;
drop policy if exists public_read_match_events on public.match_events;
drop policy if exists public_read_match_players on public.match_players;
drop policy if exists public_read_opponent_teams on public.opponent_teams;

-- The app does not use this table. Each account can read only its own row.
drop policy if exists teams_read_all on public.teams;
drop policy if exists teams_select_own on public.teams;
create policy teams_select_own on public.teams
  for select using (auth.uid() = user_id);

-- Second lock: without a login there is no access to these tables at all, even
-- if a policy is opened by mistake later.
revoke all on table
  public.players,
  public.matches,
  public.match_events,
  public.match_players,
  public.opponent_teams,
  public.pending_invites,
  public.team_admins,
  public.team_share,
  public.teams
from anon;

commit;
