/**
 * The password reset e-mail ends in /auth/nova-senha#access_token=...&type=recovery,
 * or in #error_code=... when the link is old or was already used.
 */
export type RecoveryLink =
  | { kind: 'tokens'; accessToken: string; refreshToken: string }
  | { kind: 'error' }
  | { kind: 'none' }

export function parseRecoveryHash(hash: string): RecoveryLink {
  const params = new URLSearchParams(hash.replace(/^#/, ''))
  if (params.has('error') || params.has('error_code')) return { kind: 'error' }
  const accessToken = params.get('access_token')
  const refreshToken = params.get('refresh_token')
  if (params.get('type') !== 'recovery' || !accessToken || !refreshToken) return { kind: 'none' }
  return { kind: 'tokens', accessToken, refreshToken }
}
