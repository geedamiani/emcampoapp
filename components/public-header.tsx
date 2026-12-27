import Link from 'next/link'

/** Top bar of the public pages, so whoever opens the link knows whose numbers these are. */
export function PublicHeader({ teamName }: { teamName: string }) {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-lg items-center gap-2.5 px-4">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold text-primary">
          {teamName.slice(0, 2).toUpperCase()}
        </div>
        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground">{teamName}</span>
        <Link href="/auth/sign-up" className="flex h-11 shrink-0 items-center text-sm font-medium text-primary">
          Criar conta
        </Link>
      </div>
    </header>
  )
}
