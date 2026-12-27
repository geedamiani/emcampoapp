'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { createRecoveryClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { authErrorMessage } from '@/lib/auth-errors'

export default function EsqueciSenhaPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)
    try {
      const { error } = await createRecoveryClient().auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/nova-senha`,
      })
      if (error) throw error
      setSent(true)
    } catch (error: unknown) {
      setError(authErrorMessage(error))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex min-h-svh w-full items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            {sent ? 'Veja seu e-mail' : 'Esqueci minha senha'}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground" role={sent ? 'status' : undefined}>
            {sent
              ? `Se ${email.trim()} tiver conta, o link para criar uma nova senha chega em alguns minutos. Olhe também o spam.`
              : 'Enviamos um link para você criar uma nova senha.'}
          </p>
        </div>
        {sent ? (
          <Button variant="outline" className="h-11 w-full" onClick={() => setSent(false)}>
            Enviar de novo
          </Button>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="grid gap-2">
              <Label htmlFor="email" className="text-muted-foreground">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="seu@email.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 bg-secondary border-border"
              />
            </div>
            {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
            <Button type="submit" className="h-11 w-full bg-primary text-primary-foreground hover:bg-primary/90" disabled={isLoading}>
              {isLoading ? 'Enviando...' : 'Enviar link'}
            </Button>
          </form>
        )}
        <p className="mt-4 text-center text-sm">
          <Link href="/auth/login" className="text-primary underline-offset-4 hover:underline">
            Voltar para o login
          </Link>
        </p>
      </div>
    </div>
  )
}
