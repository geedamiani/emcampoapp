import Link from 'next/link'
import { cn } from '@/lib/utils'

export function AgendaYearTabs({ basePath, thisYear, selected }: { basePath: string; thisYear: number; selected: number }) {
  return (
    <nav aria-label="Ano da agenda" className="flex shrink-0 rounded-lg bg-secondary p-0.5">
      {[thisYear, thisYear + 1].map(year => (
        <Link
          key={year}
          href={`${basePath}?ano=${year}`}
          scroll={false}
          aria-current={year === selected ? 'page' : undefined}
          className={cn(
            'flex h-10 items-center rounded-md px-3 text-sm font-medium tabular-nums',
            year === selected ? 'bg-primary text-primary-foreground' : 'text-muted-foreground',
          )}
        >
          {year}
        </Link>
      ))}
    </nav>
  )
}
