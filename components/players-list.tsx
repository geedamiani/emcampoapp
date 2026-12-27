/**
 * PLAYERS LIST COMPONENT
 *
 * Renders the list of players on the Jogadores page as a sortable table.
 * Columns: Jogador (name + position), Jogos, Gols, Assist.
 * Includes search, position filter chips, and sortable column headers.
 */
'use client'

import { useState, useEffect, useTransition, useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { PlayerForm } from '@/components/player-form'
import { toast } from 'sonner'
import { LoadingOverlay } from '@/components/loading-overlay'
import { cn } from '@/lib/utils'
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

interface PlayerStats {
  id: string
  name: string
  position: string | null
  matches_played: number
  matches_starter: number
  total_matches: number
  goals: number
  assists: number
}

type SortKey = 'name' | 'matches_played' | 'goals' | 'assists'
type SortDir = 'asc' | 'desc'

function SortIcon({ active, dir }: { active: boolean; dir: SortDir }) {
  return (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
      className={cn('ml-0.5 inline-block transition-opacity', active ? 'opacity-100' : 'opacity-30')}>
      {active && dir === 'asc'
        ? <path d="M12 19V5M5 12l7-7 7 7" />
        : <path d="M12 5v14M5 12l7 7 7-7" />}
    </svg>
  )
}

function getStarterRate(matchesPlayed: number, matchesStarter: number): number {
  if (matchesPlayed <= 0) return 0
  return Math.round((matchesStarter / matchesPlayed) * 100)
}

export function PlayersList({ players, ownerId, autoOpen = false, readOnly = false }: { players: PlayerStats[]; ownerId: string; autoOpen?: boolean; readOnly?: boolean }) {
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editingPlayer, setEditingPlayer] = useState<PlayerStats | undefined>(undefined)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const [search, setSearch] = useState('')
  const [positionFilter, setPositionFilter] = useState<string | null>(null)
  const [sortKey, setSortKey] = useState<SortKey>('name')
  const [sortDir, setSortDir] = useState<SortDir>('asc')
  const router = useRouter()

  const positions = useMemo(() => {
    const set = new Set<string>()
    for (const p of players) {
      if (p.position) set.add(p.position)
    }
    return Array.from(set).sort()
  }, [players])

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    } else {
      setSortKey(key)
      setSortDir(key === 'name' ? 'asc' : 'desc')
    }
  }

  const displayedPlayers = useMemo(() => {
    let list = players

    if (search.trim()) {
      const q = search.trim().toLowerCase()
      list = list.filter(p => p.name.toLowerCase().includes(q))
    }

    if (positionFilter) {
      list = list.filter(p => p.position === positionFilter)
    }

    return [...list].sort((a, b) => {
      let cmp = 0
      if (sortKey === 'name') cmp = a.name.localeCompare(b.name)
      else if (sortKey === 'matches_played') cmp = a.matches_played - b.matches_played
      else if (sortKey === 'goals') cmp = a.goals - b.goals
      else if (sortKey === 'assists') cmp = a.assists - b.assists
      return sortDir === 'asc' ? cmp : -cmp
    })
  }, [players, search, positionFilter, sortKey, sortDir])

  const refreshData = () => {
    startTransition(() => {
      router.refresh()
    })
  }

  useEffect(() => {
    if (autoOpen) {
      setEditingPlayer(undefined)
      setSheetOpen(true)
    }
  }, [autoOpen])

  const handleDelete = async () => {
    if (!deleteId) return
    const supabase = createClient()
    const { error } = await supabase.from('players').delete().eq('id', deleteId)
    if (error) {
      toast.error('Erro ao excluir jogador. Verifique se não há eventos vinculados.')
    } else {
      toast.success('Jogador excluído')
      refreshData()
    }
    setDeleteId(null)
  }

  return (
    <>
      {isPending && <LoadingOverlay />}
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-foreground">Jogadores</h1>
          <p className="text-sm text-muted-foreground">{players.length} {players.length === 1 ? 'jogador' : 'jogadores'}</p>
        </div>
        {!readOnly && (
          <Button onClick={() => { setEditingPlayer(undefined); setSheetOpen(true) }} size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="mr-1.5">
              <path d="M12 5v14M5 12h14" />
            </svg>
            Adicionar
          </Button>
        )}
      </div>

      {players.length > 0 && (
        <>
          {/* Search bar */}
          <div className="relative mb-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="text"
              placeholder="Buscar jogador..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 w-full rounded-lg border border-border bg-secondary pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>

          {/* Position filter chips */}
          {positions.length > 0 && (
            <div className="mb-3 flex flex-wrap gap-1.5">
              <button
                onClick={() => setPositionFilter(null)}
                className={cn(
                  'rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors',
                  positionFilter === null
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground hover:text-foreground'
                )}
              >
                Todos
              </button>
              {positions.map(pos => (
                <button
                  key={pos}
                  onClick={() => setPositionFilter(positionFilter === pos ? null : pos)}
                  className={cn(
                    'rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors',
                    positionFilter === pos
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground hover:text-foreground'
                  )}
                >
                  {pos}
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {players.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-12">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" className="mb-3 text-muted-foreground/50">
            <path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="9" cy="7" r="4" stroke="currentColor" strokeWidth="1.5" />
            <path d="M22 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" stroke="currentColor" strokeWidth="1.5" />
          </svg>
          <p className="text-sm text-muted-foreground">Nenhum jogador cadastrado</p>
        </div>
      ) : displayedPlayers.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-12">
          <p className="text-sm text-muted-foreground">Nenhum jogador encontrado</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border">
          <table className="w-full table-fixed text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="px-3 py-2 text-left text-xs font-medium text-muted-foreground">
                  <button onClick={() => handleSort('name')} className="flex items-center hover:text-foreground transition-colors">
                    Jogador <SortIcon active={sortKey === 'name'} dir={sortDir} />
                  </button>
                </th>
                <th className="w-[60px] px-1 py-2 text-center text-xs font-medium text-muted-foreground">
                  <button onClick={() => handleSort('matches_played')} className="inline-flex items-center hover:text-foreground transition-colors">
                    Jogos <SortIcon active={sortKey === 'matches_played'} dir={sortDir} />
                  </button>
                </th>
                <th className="w-[52px] px-1 py-2 text-center text-xs font-medium text-muted-foreground">
                  Tit.
                </th>
                <th className="w-[52px] px-1 py-2 text-center text-xs font-medium text-muted-foreground">
                  <button onClick={() => handleSort('goals')} className="inline-flex items-center hover:text-foreground transition-colors">
                    Gols <SortIcon active={sortKey === 'goals'} dir={sortDir} />
                  </button>
                </th>
                <th className="w-[66px] px-1 py-2 text-center text-xs font-medium text-muted-foreground">
                  <button onClick={() => handleSort('assists')} className="inline-flex items-center hover:text-foreground transition-colors">
                    Assist. <SortIcon active={sortKey === 'assists'} dir={sortDir} />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {displayedPlayers.map((player) => (
                <tr
                  key={player.id}
                  className={cn('border-b border-border last:border-0', !readOnly && 'cursor-pointer transition-colors active:bg-secondary/50')}
                  onClick={readOnly ? undefined : () => { setEditingPlayer(player); setSheetOpen(true) }}
                >
                  <td className="px-3 py-2.5">
                    {readOnly ? (
                      <p className="truncate text-sm font-medium leading-tight text-foreground">{player.name}</p>
                    ) : (
                      // The click bubbles to the row. The button keeps it reachable by keyboard and VoiceOver.
                      <button type="button" aria-label={`Editar ${player.name}`} className="block w-full truncate text-left text-sm font-medium leading-tight text-foreground">
                        {player.name}
                      </button>
                    )}
                    <p className="truncate text-xs text-muted-foreground">{player.position || 'Sem posição'}</p>
                  </td>
                  <td className="px-1 py-2.5 text-center text-sm font-bold text-foreground">{player.matches_played}</td>
                  <td className="px-1 py-2.5 text-center text-sm font-bold text-foreground">
                    {getStarterRate(player.matches_played, player.matches_starter)}%
                  </td>
                  <td className="px-1 py-2.5 text-center text-sm font-bold text-primary">{player.goals}</td>
                  <td className="px-1 py-2.5 text-center text-sm font-bold text-foreground">{player.assists}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!readOnly && (
        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
          <SheetContent side="bottom" className="bg-background border-border rounded-t-2xl max-h-[85svh] overflow-y-auto">
            <SheetHeader className="mb-4">
              <SheetTitle className="text-foreground">{editingPlayer ? 'Editar jogador' : 'Novo jogador'}</SheetTitle>
            </SheetHeader>
            <PlayerForm
              player={editingPlayer ? { id: editingPlayer.id, name: editingPlayer.name, position: editingPlayer.position } : undefined}
              ownerId={ownerId}
              onClose={() => setSheetOpen(false)}
              onRefresh={refreshData}
              onDelete={editingPlayer ? () => { setSheetOpen(false); setDeleteId(editingPlayer.id) } : undefined}
            />
          </SheetContent>
        </Sheet>
      )}

      {!readOnly && (
        <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
          <AlertDialogContent className="bg-card border-border max-w-sm">
            <AlertDialogHeader>
              <AlertDialogTitle className="text-foreground">Excluir {players.find(p => p.id === deleteId)?.name ?? 'jogador'}?</AlertDialogTitle>
              <AlertDialogDescription>
                Essa ação não pode ser desfeita. Os gols, assistências e escalações desse jogador, de todos os anos, também serão excluídos.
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
