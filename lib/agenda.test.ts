import assert from 'node:assert/strict'
import {
  agendaSummary,
  buildAgenda,
  defaultAgendaYear,
  publicAgenda,
  resolveAgendaYear,
  usualWeekday,
  weekKey,
  type AgendaMatchSource,
} from './agenda'

const match = (id: string, match_date: string, status = 'scheduled'): AgendaMatchSource => ({
  id, match_date, status, goals_for: 0, goals_against: 0, opponent_id: 'o', opponent_teams: { name: 'Rival' },
})
const kinds = (agenda: ReturnType<typeof buildAgenda>) =>
  Object.fromEntries(agenda.months.flatMap(month => month.entries.map(entry => [entry.date, entry.kind])))

// Weekday
assert.equal(usualWeekday(['2026-11-18', '2026-11-11', '2026-11-14']), 3)
assert.equal(usualWeekday([]), null)
assert.equal(weekKey('2027-03-10'), '2027-03-08')
assert.equal(weekKey('2027-03-14'), '2027-03-08') // Sunday closes the week
assert.equal(weekKey('2027-03-15'), '2027-03-15')

// Year
assert.equal(defaultAgendaYear('2026-11-30'), 2026)
assert.equal(defaultAgendaYear('2026-12-01'), 2027)
assert.equal(resolveAgendaYear('2026', '2026-12-27'), 2026)
assert.equal(resolveAgendaYear('1999', '2026-12-27'), 2027)
assert.equal(resolveAgendaYear(undefined, '2027-01-02'), 2027)

// 2027 has 52 Wednesdays
const empty = buildAgenda({ year: 2027, today: '2026-12-27', weekday: 3, blockedDates: [], matches: [] })
assert.equal(empty.freeCount, 52)
assert.equal(empty.months.length, 12)
assert.equal(empty.months[2].label, 'Março')

const agenda = buildAgenda({
  year: 2027,
  today: '2027-03-10',
  weekday: 3,
  blockedDates: ['2027-03-24'],
  matches: [
    match('played', '2027-02-03', 'played'),
    match('late', '2027-03-03'),
    match('saturday', '2027-03-20'), // takes the Wednesday of the same week
    match('next', '2027-04-07'),
    match('other-year', '2026-04-08', 'played'),
  ],
})
const byDate = kinds(agenda)
assert.equal(byDate['2027-02-03'], 'played')
assert.equal(byDate['2027-02-10'], undefined) // past dates are not offered
assert.equal(byDate['2027-03-03'], 'overdue')
assert.equal(byDate['2027-03-10'], 'free') // today still counts
assert.equal(byDate['2027-03-17'], undefined)
assert.equal(byDate['2027-03-20'], 'scheduled')
assert.equal(byDate['2027-03-24'], 'blocked')
assert.equal(byDate['2027-04-07'], 'scheduled')
assert.equal(byDate['2026-04-08'], undefined)
assert.equal(agenda.scheduledCount, 2)

// Visitors only see free dates and upcoming matches
assert.deepEqual(new Set(Object.values(kinds(publicAgenda(agenda)))), new Set(['free', 'scheduled']))
assert.match(agendaSummary(agenda), /datas livres · 2 jogos marcados$/)

// No weekday yet: only real matches
const noDay = buildAgenda({ year: 2027, today: '2027-01-01', weekday: null, blockedDates: [], matches: [match('a', '2027-05-01')] })
assert.equal(noDay.freeCount, 0)
assert.equal(noDay.months.length, 1)

console.log('agenda tests passed')
