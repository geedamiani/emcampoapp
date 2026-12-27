import Link from 'next/link'
import { Check, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

/** Shown on the panel until the team has its first match. */
export function FirstSteps({ hasPlayers }: { hasPlayers: boolean }) {
  const steps = [
    { title: 'Cadastre os jogadores', text: 'Só o nome e a posição.', href: '/dashboard/jogadores?action=new', done: hasPlayers },
    { title: 'Monte a agenda', text: 'Escolha o dia de jogo e veja as datas livres.', href: '/dashboard/agenda', done: false },
    { title: 'Registre uma partida', text: 'Placar, escalação e quem fez os gols.', href: '/dashboard/partidas?action=new', done: false },
  ]
  return (
    <div className="mx-auto max-w-lg px-4 py-5">
      <h1 className="text-lg font-semibold text-foreground">Vamos começar</h1>
      <p className="mt-1 text-sm text-muted-foreground">Três passos para ter a agenda e os números do time.</p>
      <ol className="mt-4 flex flex-col gap-2">
        {steps.map((step, index) => (
          <li key={step.href}>
            <Link href={step.href} className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 active:bg-secondary/50">
              <span className={cn(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold',
                step.done ? 'bg-primary text-primary-foreground' : 'bg-primary/10 text-primary',
              )}>
                {step.done ? <Check className="h-4 w-4" aria-label="Feito" /> : index + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-foreground">{step.title}</span>
                <span className="block text-sm text-muted-foreground">{step.text}</span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ol>
    </div>
  )
}
