/**
 * BROWSER SUPABASE CLIENT
 *
 * Used in 'use client' components. Respects RLS (uses anon key).
 * For server components and actions, use lib/supabase/server.ts instead.
 */
import { createBrowserClient } from '@supabase/ssr'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )
}

/**
 * Only for asking for the password reset e-mail.
 *
 * createBrowserClient always uses PKCE, whose link opens only in the browser that
 * asked for it. On the iPhone the link usually opens inside the mail app, so this
 * client uses the implicit flow and the link works in any browser.
 */
export function createRecoveryClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { flowType: 'implicit', persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
  )
}
