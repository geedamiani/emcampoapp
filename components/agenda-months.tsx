import type { ReactNode } from 'react'
import { formatWeekdayBadge } from '@/lib/match-status'
import type { AgendaEntry, AgendaMonth } from '@/lib/agenda'
import { cn } from '@/lib/utils'

const chipClass = 'flex h-11 items-center justify-center rounded-lg border px-2 text-sm font-medium tabular-nums'
const chipStyles = {
  free: 'border-primary/40 bg-primary/10 text-primary',
  blocked: 'border-border bg-transparent text-muted-foreground line-through',
}

/** "qua, 10": the month is already the heading. */
function chipLabel(date: string) {
  return formatWeekdayBadge(date).split(' ').slice(0, 2).join(' ')
}

function MatchRow({ entry }: { entry: Extract<AgendaEntry, { match: unknown }> }) {
  return (
    <>
      <span className="w-14 shrink-0 text-left text-sm font-medium tabular-nums text-muted-foreground">{chipLabel(entry.date)}</span>
      <span className="min-w-0 flex-1 truncate text-left text-sm font-medium text-foreground">vs {entry.match.opponentName}</span>
      {entry.kind === 'played' ? (
        <span className="shrink-0 text-sm font-bold tabular-nums text-foreground">{entry.match.goalsFor} - {entry.match.goalsAgainst}</span>
      ) : (
        <span className={cn('shrink-0 text-xs', entry.kind === 'overdue' ? 'text-[hsl(var(--warning))]' : 'text-muted-foreground')}>
          {entry.kind === 'overdue' ? 'Falta o placar' : 'Marcado'}
        </span>
      )}
    </>
  )
}

/** The year month by month. With onSelect, every date can be tapped; without it, this is the visitor's view. */
export function AgendaMonths({ months, onSelect }: { months: AgendaMonth[]; onSelect?: (entry: AgendaEntry) => void }) {
  return (
    <div className="flex flex-col gap-3">
      {months.map(month => {
        const matches = month.entries.filter((entry): entry is Extract<AgendaEntry, { match: unknown }> => 'match' in entry)
        const dates = month.entries.filter(entry => entry.kind === 'free' || entry.kind === 'blocked')
        const rowClass = 'flex min-h-11 w-full items-center gap-2 rounded-lg bg-secondary px-3'
        return (
          <section key={month.key} aria-label={month.label} className="rounded-xl border border-border bg-card p-3">
            <h2 className="mb-2 text-sm font-semibold text-foreground">{month.label}</h2>
            {matches.length > 0 && (
              <ul className="flex flex-col gap-2">
                {matches.map(entry => (
                  <li key={entry.match.id}>
                    {onSelect && entry.kind !== 'played' ? (
                      <button type="button" className={cn(rowClass, 'active:opacity-70')} onClick={() => onSelect(entry)}>
                        <MatchRow entry={entry} />
                      </button>
                    ) : (
                      <div className={rowClass}><MatchRow entry={entry} /></div>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {dates.length > 0 && (
              <ul className={cn('grid grid-cols-4 gap-2', matches.length > 0 && 'mt-2')}>
                {dates.map(entry => {
                  const kind = entry.kind as 'free' | 'blocked'
                  const state: ReactNode = <span className="sr-only">{kind === 'free' ? ', livre' : ', sem jogo'}</span>
                  return (
                    <li key={entry.date}>
                      {onSelect ? (
                        <button type="button" className={cn(chipClass, chipStyles[kind], 'w-full active:opacity-70')} onClick={() => onSelect(entry)}>
                          {chipLabel(entry.date)}{state}
                        </button>
                      ) : (
                        <div className={cn(chipClass, chipStyles[kind])}>{chipLabel(entry.date)}{state}</div>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        )
      })}
    </div>
  )
}
