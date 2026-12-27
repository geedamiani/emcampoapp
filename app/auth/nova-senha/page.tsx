'use client'

import React, { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { authErrorMessage } from '@/lib/auth-errors'
import { parseRecoveryHash } from '@/lib/recovery-link'

export default function NovaSenhaPage() {
  const [status, setStatus] = useState<'loading' | 'ready' | 'invalid'>('loading')
  const [password, setPassword] = useState('')
  const [repeatPassword, setRepeatPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const started = useRef(false)
  const router = useRouter()

  useEffect(() => {
    if (started.current) return
    started.current = true

    const openLink = async () => {
      const link = parseRecoveryHash(window.location.hash)
      // Clear the tokens before createClient(): it expects PKCE and rejects a URL that has them.
      window.history.replaceState(null, '', window.location.pathname)
      if (link.kind === 'error') return setStatus('invalid')

      const supabase = createClient()
      if (link.kind === 'tokens') {
        const { error } = await supabase.auth.setSession({
          access_token: link.accessToken,
          refresh_token: link.refreshToken,
        })
        return setStatus(error ? 'invalid' : 'ready')
      }
      // No link in the URL: a page reload, or someone already signed in.
      const { data: { user } } = await supabase.auth.getUser()
      setStatus(user ? 'ready' : 'invalid')
    }

    openLink().catch(() => setStatus('invalid'))
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (password !== repeatPassword) {
      setError('As senhas não coincidem')
      return
    }
    setIsLoading(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.updateUser({ password })
      if (error) throw error
      // Whoever was using the old password on another device has to sign in again.
      await supabase.auth.signOut({ scope: 'others' })
      router.push('/dashboard')
    } catch (error: unknown) {
      setError(authErrorMessage(error))
      setIsLoading(false)
    }
  }

  if (status === 'loading') {
    return (
      <div className="flex min-h-svh w-full items-center justify-center p-6">
        <div className="mx-auto h-12 w-12 animate-spin rounded-full border-2 border-muted-foreground border-t-primary" />
      </div>
    )
  }

  if (status === 'invalid') {
    return (
      <div className="flex min-h-svh w-full items-center justify-center p-6">
        <div className="w-full max-w-sm text-center">
          <h1 className="text-2xl font-semibold text-foreground">Este link não vale mais</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            O link expira e só funciona uma vez. Peça outro para criar sua nova senha.
          </p>
          <Button asChild className="mt-6 h-11 w-full bg-primary text-primary-foreground hover:bg-primary/90">
            <Link href="/auth/esqueci-senha">Pedir outro link</Link>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-svh w-full items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Nova senha</h1>
          <p className="mt-1 text-sm text-muted-foreground">Depois de salvar, você já entra no app.</p>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid gap-2">
            <Label htmlFor="password" className="text-muted-foreground">Nova senha</Label>
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              minLength={6}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-11 bg-secondary border-border"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="repeat-password" className="text-muted-foreground">Confirmar nova senha</Label>
            <Input
              id="repeat-password"
              type="password"
              autoComplete="new-password"
              minLength={6}
              required
              value={repeatPassword}
              onChange={(e) => setRepeatPassword(e.target.value)}
              className="h-11 bg-secondary border-border"
            />
          </div>
          {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
          <Button type="submit" className="h-11 w-full bg-primary text-primary-foreground hover:bg-primary/90" disabled={isLoading}>
            {isLoading ? 'Salvando...' : 'Salvar nova senha'}
          </Button>
        </form>
      </div>
    </div>
  )
}
