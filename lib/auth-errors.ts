/** Supabase Auth answers in English. These are the messages people actually hit. */
export function authErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message.toLowerCase() : ''
  if (message.includes('invalid login credentials')) return 'E-mail ou senha incorretos.'
  if (message.includes('email not confirmed')) return 'Confirme seu e-mail pelo link que enviamos e tente de novo.'
  if (message.includes('already registered')) return 'Este e-mail já tem conta. Toque em Entrar.'
  if (message.includes('should be different')) return 'A nova senha precisa ser diferente da atual.'
  if (message.includes('password should be')) return 'Use uma senha mais forte, com pelo menos 6 caracteres.'
  if (message.includes('not authorized')) return 'Não conseguimos enviar o e-mail agora. Tente mais tarde.'
  if (message.includes('session missing')) return 'O link expirou. Peça outro em "Esqueci minha senha".'
  if (message.includes('rate limit') || message.includes('for security purposes')) return 'Muitas tentativas. Aguarde alguns minutos e tente de novo.'
  if (message.includes('fetch')) return 'Sem conexão. Verifique a internet e tente de novo.'
  return 'Não foi possível concluir. Tente de novo.'
}
