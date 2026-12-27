import assert from 'node:assert/strict'
import { parseRecoveryHash } from './recovery-link'

assert.deepEqual(
  parseRecoveryHash('#access_token=abc&expires_in=3600&refresh_token=def&token_type=bearer&type=recovery'),
  { kind: 'tokens', accessToken: 'abc', refreshToken: 'def' },
)
assert.deepEqual(
  parseRecoveryHash('#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid'),
  { kind: 'error' },
)
// Tokens from another kind of e-mail must not open the new password form.
assert.deepEqual(parseRecoveryHash('#access_token=abc&refresh_token=def&type=signup'), { kind: 'none' })
assert.deepEqual(parseRecoveryHash('#access_token=abc&type=recovery'), { kind: 'none' })
assert.deepEqual(parseRecoveryHash(''), { kind: 'none' })

console.log('recovery-link: ok')
