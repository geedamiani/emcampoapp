/**
 * MATCHES LIST COMPONENT
 *
 * Renders the list of matches on the Partidas page.
 * Each match shows: opponent, score, date, lineup count, and goals with assists.
 * Expandable cards. Buttons: new match, edit match, lineup, delete.
 */
'use client'

import { useState, useEffect, useRef, useTransition } from 'react'
import { createClient } from '@/lib/supabase/client'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { MatchForm } from '@/components/match-form'
import { MatchLineup } from '@/components/match-lineup'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import {
  formatDayMonth,
  isMatchDayOrPast,
  isOverdueMatch,
  isScheduledMatch,
  todayISO,
} from '@/lib/match-status'
import { LoadingOverlay } from '@/components/loading-overlay'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

interface OpponentTeam {
  id: string
  name: string
}

interface Player {
  id: string
  name: string
  position?: string | null
  appearances?: number
}

interface MatchPlayer {
  player_id: string
  was_starter?: boolean
  starter?: boolean
}

interface MatchEvent {
  id: string
  event_type: string
  player_id: string
  assistant_id?: string | null
  players: { name: string } | null
}

interface Match {
  id: string
  opponent_id?: string
  opponent_team_id?: string
  match_date: string
  goals_for: number
  goals_against: number
  status?: string | null
  opponent_teams: { name: string } | null
  match_events: MatchEvent[]
  match_players: MatchPlayer[]
}

function getResultInfo(gf: number, ga: number) {
  if (gf > ga) return { label: 'V', color: 'bg-primary text-primary-foreground' }
  if (gf < ga) return { label: 'D', color: 'bg-destructive text-destructive-foreground' }
  return { label: 'E', color: 'bg-muted text-muted-foreground' }
}

function formatDate(dateStr: string) {
  const date = new Date(dateStr + 'T12:00:00')
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })
}

interface GoalAssistEntry {
  id: string
  scorerName: string
  assistantName: string | null
}

function getGoalAssistEntries(events: MatchEvent[], players: Player[]): GoalAssistEntry[] {
  const nameById = Object.fromEntries(players.map(p => [p.id, p.name]))
  return events
    .filter(ev => ev.event_type === 'goal')
    .map(e => ({
      id: e.id,
      scorerName: e.players?.name || nameById[e.player_id] || 'Desconhecido',
      assistantName: e.assistant_id ? nameById[e.assistant_id] || 'Desconhecido' : null,
    }))
}

function getStandaloneAssistEntries(events: MatchEvent[], players: Player[]): { name: string; count: number }[] {
  const nameById = Object.fromEntries(players.map(p => [p.id, p.name]))
  const map: Record<string, { name: string; count: number }> = {}
  for (const e of events.filter(ev => ev.event_type === 'assist')) {
    const name = e.players?.name || nameById[e.player_id] || 'Desconhecido'
    if (!map[e.player_id]) map[e.player_id] = { name, count: 0 }
    map[e.player_id].count++
  }
  return Object.values(map)
}

function getPositionRank(position?: string | null): number {
  const normalized = (position || '').trim().toLowerCase()
  if (normalized === 'goleiro') return 0
  if (normalized === 'lateral direito') return 1
  if (normalized === 'zagueiro' || normalized === 'zagueiros') return 2
  if (normalized === 'lateral esquerdo' || normalized === 'laterais esquerdo' || normalized === 'laterais esquerdos') return 3
  if (normalized === 'volante' || normalized === 'volantes') return 4
  if (normalized === 'meia' || normalized === 'meias') return 5
  if (normalized === 'atacante' || normalized === 'atacantes') return 6
  return 99
}

function getLineupEntries(matchPlayers: MatchPlayer[], players: Player[], starters: boolean): { name: string; count: number }[] {
  const playerById = Object.fromEntries(players.map(p => [p.id, p]))
  return matchPlayers
    .filter(mp => ((mp.was_starter ?? mp.starter ?? false) === starters))
    .map(mp => {
      const player = playerById[mp.player_id]
      return {
        name: player?.name || 'Desconhecido',
        count: 1,
        rank: getPositionRank(player?.position),
      }
    })
    .sort((a, b) => (a.rank - b.rank) || a.name.localeCompare(b.name))
    .map(({ name, count }) => ({ name, count }))
}

function listSummary(matches: Match[]) {
  const scheduled = matches.filter(isScheduledMatch).length
  const played = matches.length - scheduled
  const playedLabel = `${played} ${played === 1 ? 'partida registrada' : 'partidas registradas'}`
  if (scheduled === 0) return playedLabel
  const scheduledLabel = `${scheduled} ${scheduled === 1 ? 'agendada' : 'agendadas'}`
  return `${playedLabel} · ${scheduledLabel}`
}

function ScheduledMatchCard({
  match,
  today,
  onRegister,
  onEdit,
  onDelete,
  readOnly = false,
}: {
  match: Match
  today: string
  onRegister: () => void
  onEdit: () => void
  onDelete: () => void
  readOnly?: boolean
}) {
  const canRegister = isMatchDayOrPast(match.match_date, today)
  const overdue = isOverdueMatch(match.match_date, today)
  return (
    <div className="rounded-xl border border-[hsl(var(--warning))]/70 bg-card p-3">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[hsl(var(--warning))]/20 text-sm font-bold text-[hsl(var(--warning))]">
          ?
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-foreground">
            vs {match.opponent_teams?.name || 'Desconhecido'}
          </p>
          <p className="text-xs text-muted-foreground">
            {formatDayMonth(match.match_date)} · {overdue ? 'atrasada' : 'aguardando placar'}
          </p>
        </div>
      </div>
      {!readOnly && (
      <div className="mt-3 flex flex-col gap-2">
        {canRegister ? (
          <Button
            type="button"
            className="h-11 w-full bg-primary text-primary-foreground hover:bg-primary/90"
            onClick={onRegister}
          >
            Registrar placar
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full border-border bg-transparent text-muted-foreground"
            onClick={onEdit}
          >
            Editar
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          className="h-11 w-full border-border bg-transparent text-muted-foreground hover:text-destructive"
          onClick={onDelete}
        >
          Excluir
        </Button>
      </div>
      )}
    </div>
  )
}

function EventLine({ label, entries, color }: { label: string; entries: { name: string; count: number }[]; color: string }) {
  if (entries.length === 0) return null
  return (
    <div className="flex items-start gap-2 text-xs">
      <span className={cn('shrink-0 font-semibold mt-px', color)}>{label}:</span>
      <span className="text-foreground">
        {entries.map((e, i) => (
          <span key={e.name}>
            {i > 0 && ', '}
            <span className="font-medium">{e.name}</span>
            {e.count > 1 && <span className="text-muted-foreground"> ({e.count})</span>}
          </span>
        ))}
      </span>
    </div>
  )
}

function GoalAssistList({ entries }: { entries: GoalAssistEntry[] }) {
  if (entries.length === 0) return null
  return (
    <div className="rounded-lg border border-primary/15 bg-primary/5 px-2.5 py-2">
      <p className="mb-1.5 text-xs font-semibold text-primary">Gols</p>
      <ul className="flex flex-col gap-1">
        {entries.map((entry, idx) => (
          <li key={entry.id} className="flex items-baseline gap-1.5 text-xs">
            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[10px] font-semibold text-primary tabular-nums">
              {idx + 1}
            </span>
            <span className="font-medium text-foreground">{entry.scorerName}</span>
            {entry.assistantName ? (
              <>
                <span className="shrink-0 text-muted-foreground" aria-hidden="true">←</span>
                <span className="text-muted-foreground">
                  <span className="sr-only">assistência de </span>
                  {entry.assistantName}
                </span>
              </>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  )
}

export function MatchesList({
  matches,
  opponents,
  players,
  ownerId,
  autoOpen = false,
  readOnly = false,
  registrarMatchId = null,
}: {
  matches: Match[]
  opponents: OpponentTeam[]
  players: Player[]
  ownerId: string
  autoOpen?: boolean
  readOnly?: boolean
  registrarMatchId?: string | null
}) {
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editingMatch, setEditingMatch] = useState<Match | undefined>(undefined)
  const [formMode, setFormMode] = useState<'create' | 'edit' | 'score'>('create')
  const [lineupSheetOpen, setLineupSheetOpen] = useState(false)
  const [lineupMatch, setLineupMatch] = useState<Match | null>(null)
  const [lineupDirty, setLineupDirty] = useState(false)
  const [discardOpen, setDiscardOpen] = useState(false)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [currentOpponents, setCurrentOpponents] = useState(opponents)
  const [currentPlayers, setCurrentPlayers] = useState(players)
  const [isPending, startTransition] = useTransition()
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const today = todayISO()
  const openedRegistrar = useRef<string | null>(null)

  const openForm = (match: Match | undefined, mode: 'create' | 'edit' | 'score') => {
    setEditingMatch(match)
    setFormMode(mode)
    setSheetOpen(true)
  }

  useEffect(() => {
    if (autoOpen) {
      setEditingMatch(undefined)
      setFormMode('create')
      setSheetOpen(true)
    }
  }, [autoOpen])

  useEffect(() => {
    if (!registrarMatchId || openedRegistrar.current === registrarMatchId) return
    const target = matches.find(match => match.id === registrarMatchId && isScheduledMatch(match))
    if (!target) return
    openedRegistrar.current = registrarMatchId
    setEditingMatch(target)
    setFormMode('score')
    setSheetOpen(true)
  }, [registrarMatchId, matches])

  useEffect(() => {
    setCurrentPlayers(prev => {
      const byId = new Map(players.map(player => [player.id, player]))
      for (const player of prev) {
        if (!byId.has(player.id)) byId.set(player.id, player)
      }
      return Array.from(byId.values())
    })
  }, [players])

  const refreshData = () => {
    startTransition(() => {
      router.refresh()
    })
  }

  /** A match saved outside the selected year would vanish from the list, so follow it. */
  const showYearOf = (matchDate: string) => {
    const year = matchDate.slice(0, 4)
    const current = searchParams.get('semester')
    if (current === 'all' || current === year) return
    const params = new URLSearchParams(searchParams.toString())
    params.set('semester', year)
    params.delete('registrar')
    params.delete('action')
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
  }

  const closeLineup = () => {
    setLineupSheetOpen(false)
    setLineupDirty(false)
    setDiscardOpen(false)
  }

  const requestCloseLineup = () => {
    if (lineupDirty) setDiscardOpen(true)
    else closeLineup()
  }

  const handleDelete = async () => {
    if (!deleteId) return
    const supabase = createClient()
    const { error } = await supabase.from('matches').delete().eq('id', deleteId)
    if (error) {
      toast.error('Erro ao excluir partida')
    } else {
      toast.success('Partida excluída')
      refreshData()
    }
    setDeleteId(null)
  }

  return (
    <>
      {isPending && <LoadingOverlay />}

      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-lg font-semibold text-foreground">Partidas</h1>
          <p className="text-sm text-muted-foreground">{listSummary(matches)}</p>
        </div>
        {!readOnly && (
        <Button onClick={() => openForm(undefined, 'create')} size="sm" className="shrink-0 bg-primary text-primary-foreground hover:bg-primary/90">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="mr-1.5">
            <path d="M12 5v14M5 12h14" />
          </svg>
          Nova partida
        </Button>
        )}
      </div>

      {matches.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-12">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" className="mb-3 text-muted-foreground/50">
            <rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" />
            <path d="M16 2v4M8 2v4M3 10h18" stroke="currentColor" strokeWidth="1.5" />
          </svg>
          <p className="text-sm text-muted-foreground">Nenhuma partida registrada</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {matches.map((match) => {
            if (isScheduledMatch(match)) {
              return (
                <ScheduledMatchCard
                  key={match.id}
                  match={match}
                  today={today}
                  onRegister={() => openForm(match, 'score')}
                  onEdit={() => openForm(match, 'edit')}
                  onDelete={() => setDeleteId(match.id)}
                  readOnly={readOnly}
                />
              )
            }

            const result = getResultInfo(match.goals_for, match.goals_against)
            const isExpanded = expandedId === match.id
            const playerCount = match.match_players?.length || 0
            const starterEntries = getLineupEntries(match.match_players || [], currentPlayers, true)
            const reserveEntries = getLineupEntries(match.match_players || [], currentPlayers, false)

            const goalAssistEntries = getGoalAssistEntries(match.match_events, currentPlayers)
            const standaloneAssistEntries = getStandaloneAssistEntries(match.match_events, currentPlayers)

            return (
              <div key={match.id} className="rounded-xl border border-border bg-card overflow-hidden">
                <div
                  role="button"
                  tabIndex={0}
                  className="flex w-full items-center gap-3 p-3 text-left cursor-pointer active:bg-secondary/50 transition-colors"
                  onClick={() => setExpandedId(isExpanded ? null : match.id)}
                  onKeyDown={(e) => e.key === 'Enter' && setExpandedId(isExpanded ? null : match.id)}
                >
                  <div className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold', result.color)}>
                    {result.label}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      vs {match.opponent_teams?.name || 'Desconhecido'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(match.match_date)}
                      {playerCount > 0 && ` \u00B7 ${playerCount} escalados`}
                    </p>
                  </div>
                  <span className="text-lg font-bold text-foreground tabular-nums">
                    {match.goals_for} - {match.goals_against}
                  </span>
                  <svg
                    width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                    className={cn('shrink-0 text-muted-foreground transition-transform', isExpanded && 'rotate-180')}
                  >
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </div>

                {isExpanded && (
                  <div className="border-t border-border px-3 pb-3 pt-2">
                    {playerCount > 0 ? (
                      <div className="mb-3 flex flex-col gap-2">
                        <EventLine label="Titulares" entries={starterEntries} color="text-foreground" />
                        <EventLine label="Reservas" entries={reserveEntries} color="text-muted-foreground" />
                        <GoalAssistList entries={goalAssistEntries} />
                        <EventLine label="Assist. avulsas" entries={standaloneAssistEntries} color="text-primary" />
                        {starterEntries.length === 0 && reserveEntries.length === 0 && goalAssistEntries.length === 0 && standaloneAssistEntries.length === 0 && (
                          <p className="text-xs text-muted-foreground">Nenhum evento registrado.</p>
                        )}
                      </div>
                    ) : (
                      <p className="mb-3 text-xs text-muted-foreground">Nenhum jogador escalado.</p>
                    )}

                    {!readOnly && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 h-8 text-xs border-border text-muted-foreground bg-transparent"
                        onClick={(e) => { e.stopPropagation(); setLineupMatch(match); setLineupSheetOpen(true) }}
                      >
                        {playerCount > 0 ? 'Editar escalação' : 'Escalar jogadores'}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                        onClick={(e) => { e.stopPropagation(); openForm(match, 'edit') }}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                          <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                        </svg>
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        onClick={(e) => { e.stopPropagation(); setDeleteId(match.id) }}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="3 6 5 6 21 6" />
                          <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                        </svg>
                      </Button>
                    </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* New/Edit Match Sheet */}
      {!readOnly && (
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="bottom" className="bg-background border-border rounded-t-2xl max-h-[85svh] overflow-y-auto">
          <SheetHeader className="mb-4">
            <SheetTitle className="text-foreground">
              {formMode === 'score' ? 'Registrar placar' : editingMatch ? 'Editar partida' : 'Nova partida'}
            </SheetTitle>
          </SheetHeader>
          <MatchForm
            opponents={currentOpponents}
            match={editingMatch}
            mode={formMode === 'score' ? 'score' : 'edit'}
            ownerId={ownerId}
            onClose={() => setSheetOpen(false)}
            onOpponentsChange={setCurrentOpponents}
            onRefresh={refreshData}
            onSaved={(result) => {
              if (result.status !== 'played') return
              showYearOf(result.matchDate)
              if (formMode === 'edit' || !result.id) return
              const opponentName = currentOpponents.find(o => o.id === result.opponentId)?.name
              setLineupMatch({
                match_events: [],
                match_players: [],
                ...editingMatch,
                id: result.id,
                match_date: result.matchDate,
                opponent_teams: opponentName ? { name: opponentName } : editingMatch?.opponent_teams ?? null,
                status: 'played',
                goals_for: result.goalsFor,
                goals_against: result.goalsAgainst,
              })
              setLineupSheetOpen(true)
            }}
          />
        </SheetContent>
      </Sheet>
      )}

      {/* Lineup Sheet */}
      {!readOnly && (
      <Sheet open={lineupSheetOpen} onOpenChange={(open) => { if (!open) requestCloseLineup() }}>
        <SheetContent side="bottom" className="bg-background border-border rounded-t-2xl max-h-[90svh] overflow-y-auto">
          <SheetHeader className="mb-4">
            <SheetTitle className="text-foreground">
              Escalação{lineupMatch?.opponent_teams?.name ? ` - vs ${lineupMatch.opponent_teams.name}` : ''}
            </SheetTitle>
          </SheetHeader>
          {lineupMatch && (
            <MatchLineup
              matchId={lineupMatch.id}
              goalsFor={lineupMatch.goals_for}
              players={currentPlayers}
              ownerId={ownerId}
              existingMatchPlayers={(lineupMatch.match_players || []).map(mp => ({
                player_id: mp.player_id,
                starter: mp.was_starter ?? mp.starter ?? false,
              }))}
              existingEvents={lineupMatch.match_events || []}
              onClose={requestCloseLineup}
              onSaved={closeLineup}
              onDirtyChange={setLineupDirty}
              onPlayersChange={setCurrentPlayers}
              onRefresh={refreshData}
            />
          )}
        </SheetContent>
      </Sheet>
      )}

      {!readOnly && (
      <AlertDialog open={discardOpen} onOpenChange={setDiscardOpen}>
        <AlertDialogContent className="bg-card border-border max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-foreground">Sair sem salvar?</AlertDialogTitle>
            <AlertDialogDescription>
              A escalação e os gols que você mudou serão perdidos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-border text-foreground">Continuar editando</AlertDialogCancel>
            <AlertDialogAction onClick={closeLineup} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Sair sem salvar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      )}

      {/* Delete Match Dialog */}
      {!readOnly && (
      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent className="bg-card border-border max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-foreground">Excluir partida?</AlertDialogTitle>
            <AlertDialogDescription>
              Essa ação não pode ser desfeita. Todos os jogadores escalados e eventos desta partida também serão excluídos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-border text-muted-foreground">Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      )}
    </>
  )
}
