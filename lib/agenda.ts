/**
 * TEAM AGENDA
 *
 * Teams play once a week, on a fixed weekday. A date is free when it falls on
 * that weekday, is not in the past, was not blocked by the manager, and the
 * team has no other match in the same Monday to Sunday week.
 */
import { isScheduledMatch, opponentIdOf } from '@/lib/match-status'

export const WEEKDAY_NAMES = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'] as const
const WEEKDAY_PLURALS = ['aos domingos', 'às segundas', 'às terças', 'às quartas', 'às quintas', 'às sextas', 'aos sábados'] as const
const MONTH_NAMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
] as const

export type AgendaMatchSource = {
  id: string
  match_date: string
  status?: string | null
  goals_for?: number | null
  goals_against?: number | null
  opponent_id?: string | null
  opponent_team_id?: string | null
  opponent_teams?: { name: string } | null
}

export type AgendaMatch = {
  id: string
  opponentId: string
  opponentName: string
  goalsFor: number
  goalsAgainst: number
}

export type AgendaEntry =
  | { kind: 'free' | 'blocked'; date: string }
  | { kind: 'scheduled' | 'overdue' | 'played'; date: string; match: AgendaMatch }

export type AgendaMonth = { key: string; label: string; entries: AgendaEntry[] }

export type Agenda = {
  year: number
  weekday: number | null
  freeCount: number
  scheduledCount: number
  months: AgendaMonth[]
}

const DAY_MS = 86_400_000
const toUTC = (date: string) => Date.parse(`${date}T00:00:00Z`)
const toISO = (time: number) => new Date(time).toISOString().slice(0, 10)

export function weekdayOf(date: string): number {
  return new Date(toUTC(date)).getUTCDay()
}

/** The Monday that starts this date's week. */
export function weekKey(date: string): string {
  return toISO(toUTC(date) - ((weekdayOf(date) + 6) % 7) * DAY_MS)
}

export function playsOnLabel(weekday: number): string {
  return WEEKDAY_PLURALS[weekday] ?? ''
}

/** Weekday the team plays most, or null when it has no matches yet. */
export function usualWeekday(dates: string[]): number | null {
  const counts = new Array<number>(7).fill(0)
  for (const date of dates) counts[weekdayOf(date)] += 1
  const max = Math.max(...counts)
  return max > 0 ? counts.indexOf(max) : null
}

/** In December people are already booking the next year. */
export function defaultAgendaYear(today: string): number {
  const [year, month] = today.split('-').map(Number)
  return month === 12 ? year + 1 : year
}

/** Only this year and the next one can be opened. */
export function resolveAgendaYear(param: string | undefined, today: string): number {
  const year = Number(today.slice(0, 4))
  const asked = Number(param)
  return asked === year || asked === year + 1 ? asked : defaultAgendaYear(today)
}

export function buildAgenda({
  year,
  today,
  weekday,
  blockedDates,
  matches,
}: {
  year: number
  today: string
  weekday: number | null
  blockedDates: string[]
  matches: AgendaMatchSource[]
}): Agenda {
  const entries: AgendaEntry[] = []
  const busyWeeks = new Set(matches.map(match => weekKey(match.match_date)))

  for (const match of matches) {
    if (!match.match_date.startsWith(`${year}-`)) continue
    const kind = !isScheduledMatch(match) ? 'played' : match.match_date < today ? 'overdue' : 'scheduled'
    entries.push({
      kind,
      date: match.match_date,
      match: {
        id: match.id,
        opponentId: opponentIdOf(match),
        opponentName: match.opponent_teams?.name || 'Adversário a definir',
        goalsFor: match.goals_for ?? 0,
        goalsAgainst: match.goals_against ?? 0,
      },
    })
  }

  if (weekday !== null) {
    const blocked = new Set(blockedDates)
    const start = Math.max(toUTC(`${year}-01-01`), toUTC(today))
    const end = toUTC(`${year}-12-31`)
    for (let time = start; time <= end; time += DAY_MS) {
      const date = toISO(time)
      if (weekdayOf(date) !== weekday || busyWeeks.has(weekKey(date))) continue
      entries.push({ kind: blocked.has(date) ? 'blocked' : 'free', date })
    }
  }

  entries.sort((a, b) => a.date.localeCompare(b.date))

  const months: AgendaMonth[] = []
  for (const entry of entries) {
    const key = entry.date.slice(0, 7)
    let month = months[months.length - 1]
    if (month?.key !== key) {
      month = { key, label: MONTH_NAMES[Number(key.slice(5)) - 1], entries: [] }
      months.push(month)
    }
    month.entries.push(entry)
  }

  return {
    year,
    weekday,
    freeCount: entries.filter(entry => entry.kind === 'free').length,
    scheduledCount: entries.filter(entry => entry.kind === 'scheduled').length,
    months,
  }
}

/** What visitors see: only what is still ahead, without the dates the team ruled out. */
export function publicAgenda(agenda: Agenda): Agenda {
  return {
    ...agenda,
    months: agenda.months
      .map(month => ({
        ...month,
        entries: month.entries.filter(entry => entry.kind === 'free' || entry.kind === 'scheduled'),
      }))
      .filter(month => month.entries.length > 0),
  }
}

export function agendaSummary(agenda: Agenda): string {
  const free = `${agenda.freeCount} ${agenda.freeCount === 1 ? 'data livre' : 'datas livres'}`
  if (agenda.scheduledCount === 0) return free
  return `${free} · ${agenda.scheduledCount} ${agenda.scheduledCount === 1 ? 'jogo marcado' : 'jogos marcados'}`
}

export function whatsAppShareUrl(teamName: string, link: string): string {
  const text = `Vamos marcar um jogo? Veja as datas livres do ${teamName} e os nossos números: ${link}`
  return `https://wa.me/?text=${encodeURIComponent(text)}`
}
