/**
 * PUBLIC AGENDA PAGE (/<slug>/agenda)
 *
 * The link a manager sends to someone who wants a match: how the team is
 * playing first, then the free dates.
 */
import type { Metadata } from 'next'
import Link from 'next/link'
import { AgendaMonths } from '@/components/agenda-months'
import { AgendaYearTabs } from '@/components/agenda-year-tabs'
import { RecentMatches } from '@/components/recent-matches'
import { agendaSummary, playsOnLabel, publicAgenda } from '@/lib/agenda'
import { loadAgenda } from '@/lib/agenda-data'
import { todayISO } from '@/lib/match-status'
import { getPublicTeamName, getShareBySlug, loadPublicOverview, requireShareBySlug, type PublicSearchParams } from '@/lib/public-team'

export const dynamic = 'force-dynamic'

type Props = {
  params: Promise<{ slug: string }>
  searchParams: Promise<PublicSearchParams>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const share = await getShareBySlug((await params).slug)
  if (!share) return {}
  const title = `Agenda do ${await getPublicTeamName(share.ownerId)}`
  const description = 'Veja as datas livres e os números do time para marcar um jogo.'
  return { title, description, openGraph: { title, description, siteName: 'Em Campo', locale: 'pt_BR', type: 'website' } }
}

export default async function PublicAgendaPage({ params, searchParams }: Props) {
  const share = await requireShareBySlug((await params).slug)
  const query = await searchParams
  const [data, { stats }] = await Promise.all([
    loadAgenda(share.ownerId, typeof query.ano === 'string' ? query.ano : undefined),
    loadPublicOverview(share.ownerId, query),
  ])
  const agenda = publicAgenda(data.agenda)
  const scorers = stats.topGoalScorers.slice(0, 3)

  return (
    <div className="mx-auto flex max-w-lg flex-col gap-4 px-4 py-5">
      <div>
        <h1 className="text-xl font-semibold text-foreground">Vamos marcar um jogo?</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {agenda.weekday === null ? 'Veja como o time está jogando.' : `O ${stats.teamName} joga ${playsOnLabel(agenda.weekday)}.`}
        </p>
      </div>

      {stats.totalMatches > 0 && (
        <>
          <dl className="grid grid-cols-3 gap-2 rounded-xl border border-border bg-card p-3 text-center">
            {[
              ['Vitórias', stats.wins],
              ['Empates', stats.draws],
              ['Derrotas', stats.losses],
            ].map(([label, value]) => (
              <div key={label} className="flex flex-col-reverse">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="text-2xl font-bold tabular-nums text-foreground">{value}</dd>
              </div>
            ))}
          </dl>
          <RecentMatches matches={stats.recentMatches} />
          {scorers.length > 0 && (
            <div className="rounded-xl border border-border bg-card p-4">
              <h2 className="mb-3 text-sm font-semibold text-foreground">Artilheiros</h2>
              <ol className="flex flex-col gap-2">
                {scorers.map(player => (
                  <li key={player.id ?? player.name} className="flex items-center justify-between gap-3 text-sm">
                    <span className="truncate font-medium text-foreground">{player.name}</span>
                    <span className="shrink-0 tabular-nums text-muted-foreground">{player.value} {player.value === 1 ? 'gol' : 'gols'}</span>
                  </li>
                ))}
              </ol>
              <Link href={`/${share.slug}`} className="mt-2 flex h-11 items-center text-sm font-medium text-primary">
                Ver todos os números
              </Link>
            </div>
          )}
        </>
      )}

      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-foreground">Datas livres</h2>
          <p className="text-sm text-muted-foreground">{agendaSummary(agenda)}</p>
        </div>
        <AgendaYearTabs basePath={`/${share.slug}/agenda`} thisYear={Number(todayISO().slice(0, 4))} selected={agenda.year} />
      </div>
      {agenda.months.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-12 text-center text-sm text-muted-foreground">
          Nenhuma data livre em {agenda.year}.
        </p>
      ) : (
        <AgendaMonths months={agenda.months} />
      )}
    </div>
  )
}
