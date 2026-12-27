import Link from 'next/link'
import { Button } from '@/components/ui/button'

/** Closes every public page: visitors usually run or play for another team. */
export function CreateTeamCard() {
  return (
    <aside className="mx-auto max-w-lg px-4 pb-6">
      <div className="rounded-xl border border-primary/40 bg-primary/10 p-4">
        <h2 className="text-base font-semibold text-foreground">Seu time também merece isso</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Organize a agenda do ano, mande as datas livres pelo WhatsApp e acompanhe gols, assistências e jogos de cada jogador.
        </p>
        <Button asChild className="mt-3 h-11 w-full">
          <Link href="/auth/sign-up">Criar conta do meu time</Link>
        </Button>
      </div>
    </aside>
  )
}
