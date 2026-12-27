/** AGENDA - Server Actions. The owner or an admin sets the weekday and rules dates out. */
'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getEffectiveOwnerId } from '@/lib/get-effective-owner'

type Result = { error?: string }

const SAVE_ERROR = 'Não foi possível salvar. Tente de novo.'

/** The team whose agenda this user manages. RLS lets only the owner write team_share, so the service role does it. */
async function managedTeam() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  return { ownerId: await getEffectiveOwnerId(supabase, user.id), admin: createAdminClient() }
}

export async function saveAgendaWeekday(weekday: number): Promise<Result> {
  if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) return { error: 'Escolha um dia da semana.' }
  const team = await managedTeam()
  if (!team) return { error: 'Entre na sua conta para continuar.' }

  const { data, error } = await team.admin
    .from('team_share')
    .update({ agenda_weekday: weekday })
    .eq('owner_id', team.ownerId)
    .select('owner_id')
  if (error || !data?.length) return { error: SAVE_ERROR }
  revalidatePath('/dashboard/agenda')
  return {}
}

export async function setAgendaDateBlocked(date: string, blocked: boolean): Promise<Result> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) return { error: 'Data inválida.' }
  const team = await managedTeam()
  if (!team) return { error: 'Entre na sua conta para continuar.' }

  const { data: row, error: readError } = await team.admin
    .from('team_share')
    .select('agenda_blocked_dates')
    .eq('owner_id', team.ownerId)
    .maybeSingle()
  if (readError || !row) return { error: SAVE_ERROR }

  const dates = new Set<string>(row.agenda_blocked_dates ?? [])
  if (blocked) dates.add(date)
  else dates.delete(date)

  const { error } = await team.admin
    .from('team_share')
    .update({ agenda_blocked_dates: Array.from(dates).sort() })
    .eq('owner_id', team.ownerId)
  if (error) return { error: SAVE_ERROR }
  revalidatePath('/dashboard/agenda')
  return {}
}
