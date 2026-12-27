/** AGENDA PAGE: the team's year, with free dates, for the owner and admins. */
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { AgendaManager } from '@/components/agenda-manager'
import { loadAgenda } from '@/lib/agenda-data'
import { getEffectiveOwnerId } from '@/lib/get-effective-owner'
import { todayISO } from '@/lib/match-status'
import { getPublicTeamName } from '@/lib/public-team'
import { createClient } from '@/lib/supabase/server'

export default async function AgendaPage({ searchParams }: { searchParams: Promise<{ ano?: string }> }) {
  const { ano } = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')
  const ownerId = await getEffectiveOwnerId(supabase, user.id)

  const [data, teamName, { data: opponents }, headersList] = await Promise.all([
    loadAgenda(ownerId, ano),
    getPublicTeamName(ownerId),
    supabase.from('opponent_teams').select('id, name').eq('user_id', ownerId).order('name'),
    headers(),
  ])

  const host = headersList.get('x-forwarded-host') || headersList.get('host') || ''
  const protocol = host.startsWith('localhost') || host.startsWith('127.0.0.1') ? 'http' : 'https'
  const origin = process.env.NEXT_PUBLIC_APP_URL || `${protocol}://${host}`

  return (
    <div className="mx-auto max-w-lg px-4 py-5">
      <AgendaManager
        agenda={data.agenda}
        settingsReady={data.settingsReady}
        shareLink={data.slug ? `${origin}/${data.slug}/agenda` : null}
        teamName={teamName}
        thisYear={Number(todayISO().slice(0, 4))}
        opponents={opponents || []}
        ownerId={ownerId}
      />
    </div>
  )
}
