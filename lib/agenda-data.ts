/**
 * Reads one team's agenda with the service role. Callers must already have
 * resolved whose agenda it is: the effective owner in the panel, the slug on the public page.
 */
import { createAdminClient } from '@/lib/supabase/admin'
import { buildAgenda, resolveAgendaYear, usualWeekday, type Agenda, type AgendaMatchSource } from '@/lib/agenda'
import { todayISO } from '@/lib/match-status'

export type AgendaData = {
  agenda: Agenda
  /** Saved by the manager, or null when the weekday comes from the match history. */
  savedWeekday: number | null
  /** False until scripts/012_team_agenda.sql runs. The agenda still opens, with the usual weekday. */
  settingsReady: boolean
  slug: string | null
}

export async function loadAgenda(ownerId: string, yearParam?: string): Promise<AgendaData> {
  const admin = createAdminClient()
  const today = todayISO()

  const [{ data: matches }, settings] = await Promise.all([
    admin
      .from('matches')
      .select('id, match_date, status, goals_for, goals_against, opponent_id, opponent_teams(name)')
      .eq('user_id', ownerId)
      .order('match_date'),
    admin
      .from('team_share')
      .select('slug, agenda_weekday, agenda_blocked_dates')
      .eq('owner_id', ownerId)
      .maybeSingle(),
  ])

  let slug: string | null = settings.data?.slug ?? null
  if (settings.error) {
    const { data } = await admin.from('team_share').select('slug').eq('owner_id', ownerId).maybeSingle()
    slug = data?.slug ?? null
  }

  const rows = (matches || []) as unknown as AgendaMatchSource[]
  const savedWeekday: number | null = settings.data?.agenda_weekday ?? null

  return {
    agenda: buildAgenda({
      year: resolveAgendaYear(yearParam, today),
      today,
      weekday: savedWeekday ?? usualWeekday(rows.map(row => row.match_date)),
      blockedDates: settings.data?.agenda_blocked_dates ?? [],
      matches: rows,
    }),
    savedWeekday,
    settingsReady: !settings.error,
    slug,
  }
}
