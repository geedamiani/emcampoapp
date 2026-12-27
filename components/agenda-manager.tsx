/**
 * AGENDA (manager)
 *
 * Tapping a free date books a match on it or rules it out. The share button
 * opens WhatsApp with the public agenda link.
 */
'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { saveAgendaWeekday, setAgendaDateBlocked } from '@/app/dashboard/agenda/actions'
import { AgendaMonths } from '@/components/agenda-months'
import { AgendaYearTabs } from '@/components/agenda-year-tabs'
import { MatchForm } from '@/components/match-form'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { agendaSummary, WEEKDAY_NAMES, whatsAppShareUrl, type Agenda, type AgendaEntry } from '@/lib/agenda'
import { formatWeekdayBadge } from '@/lib/match-status'

interface AgendaManagerProps {
  agenda: Agenda
  settingsReady: boolean
  shareLink: string | null
  teamName: string
  thisYear: number
  opponents: { id: string; name: string }[]
  ownerId: string
}

export function AgendaManager({ agenda, settingsReady, shareLink, teamName, thisYear, opponents, ownerId }: AgendaManagerProps) {
  const router = useRouter()
  const [selected, setSelected] = useState<AgendaEntry | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [currentOpponents, setCurrentOpponents] = useState(opponents)
  const [isSaving, startSaving] = useTransition()

  const select = (entry: AgendaEntry) => {
    if (entry.kind === 'overdue') {
      router.push(`/dashboard/partidas?registrar=${entry.match.id}`)
      return
    }
    setSelected(entry)
    // Without the settings columns there is nothing to rule out, so go straight to the match.
    setFormOpen(entry.kind === 'scheduled' || (entry.kind === 'free' && !settingsReady))
    setSheetOpen(true)
  }

  const run = (action: () => Promise<{ error?: string }>, message: string) => {
    startSaving(async () => {
      try {
        const { error } = await action()
        if (error) {
          toast.error(error)
          return
        }
        toast.success(message)
        setSheetOpen(false)
        router.refresh()
      } catch {
        toast.error('Sem conexão. Tente de novo.')
      }
    })
  }

  const copyLink = async () => {
    if (!shareLink) return
    try {
      await navigator.clipboard.writeText(shareLink)
      toast.success('Link da agenda copiado')
    } catch {
      toast.error('Não foi possível copiar o link')
    }
  }

  const dateLabel = selected ? formatWeekdayBadge(selected.date) : ''

  return (
    <>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-lg font-semibold text-foreground">Agenda</h1>
          <p className="text-sm text-muted-foreground">{agendaSummary(agenda)}</p>
        </div>
        <AgendaYearTabs basePath="/dashboard/agenda" thisYear={thisYear} selected={agenda.year} />
      </div>

      {shareLink && agenda.weekday !== null && (
        <div className="mb-4 rounded-xl border border-primary/40 bg-card p-4">
          <p className="text-sm font-semibold text-foreground">Procurando adversário?</p>
          <p className="mt-1 text-sm text-muted-foreground">Mande sua agenda. Quem abrir vê as datas livres e os números do time.</p>
          <div className="mt-3 flex gap-2">
            <Button asChild className="h-11 flex-1">
              <a href={whatsAppShareUrl(teamName, shareLink)} target="_blank" rel="noopener noreferrer">Enviar no WhatsApp</a>
            </Button>
            <Button type="button" variant="outline" className="h-11 border-border bg-transparent" onClick={copyLink}>
              Copiar link
            </Button>
          </div>
        </div>
      )}

      {settingsReady && (
        <div className="mb-4 flex min-h-11 items-center justify-between gap-3">
          <Label htmlFor="agenda-weekday" className="text-sm text-foreground">
            {agenda.weekday === null ? 'Em que dia o time joga?' : 'Dia de jogo'}
          </Label>
          <Select
            value={agenda.weekday === null ? '' : String(agenda.weekday)}
            onValueChange={value => run(() => saveAgendaWeekday(Number(value)), 'Dia de jogo salvo')}
            disabled={isSaving}
          >
            <SelectTrigger id="agenda-weekday" className="h-11 w-36 border-border bg-secondary">
              <SelectValue placeholder="Escolher" />
            </SelectTrigger>
            <SelectContent>
              {WEEKDAY_NAMES.map((name, index) => (
                <SelectItem key={name} value={String(index)} className="min-h-11">{name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {agenda.months.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-12 text-center text-sm text-muted-foreground">
          {agenda.weekday === null
            ? 'Escolha o dia de jogo para ver as datas livres do ano.'
            : `Nenhuma data em ${agenda.year}.`}
        </p>
      ) : (
        <AgendaMonths months={agenda.months} onSelect={select} />
      )}

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="bottom" className="max-h-[85svh] overflow-y-auto rounded-t-2xl border-border bg-background">
          <SheetHeader className="mb-4">
            <SheetTitle className="text-foreground">
              {selected?.kind === 'scheduled' ? 'Editar partida' : formOpen ? 'Marcar partida' : dateLabel}
            </SheetTitle>
          </SheetHeader>
          {selected && formOpen ? (
            <MatchForm
              key={selected.date}
              opponents={currentOpponents}
              match={selected.kind === 'scheduled' ? {
                id: selected.match.id,
                opponent_id: selected.match.opponentId,
                match_date: selected.date,
                goals_for: 0,
                goals_against: 0,
                status: 'scheduled',
              } : undefined}
              scheduleOn={selected.date}
              ownerId={ownerId}
              onClose={() => setSheetOpen(false)}
              onOpponentsChange={setCurrentOpponents}
              onRefresh={() => router.refresh()}
            />
          ) : selected?.kind === 'free' ? (
            <div className="flex flex-col gap-2">
              <Button type="button" className="h-12" onClick={() => setFormOpen(true)}>Marcar partida</Button>
              <Button
                type="button"
                variant="outline"
                className="h-12 border-border bg-transparent"
                disabled={isSaving}
                onClick={() => run(() => setAgendaDateBlocked(selected.date, true), 'Data retirada da agenda')}
              >
                Não vamos jogar nesse dia
              </Button>
            </div>
          ) : selected?.kind === 'blocked' ? (
            <Button
              type="button"
              className="h-12 w-full"
              disabled={isSaving}
              onClick={() => run(() => setAgendaDateBlocked(selected.date, false), 'Data liberada')}
            >
              Liberar data
            </Button>
          ) : null}
        </SheetContent>
      </Sheet>
    </>
  )
}
