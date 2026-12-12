// Chamadas do agendador (pg_cron) não têm login de usuário: usam um segredo compartilhado.
// A comparação é em tempo constante para não vazar o segredo por diferença de tempo.

const SEGREDO_MINIMO = 32

export function segredoConfere(recebido: string | null, esperado: string | undefined): boolean {
  if (!esperado || esperado.length < SEGREDO_MINIMO || !recebido) return false
  const a = new TextEncoder().encode(recebido)
  const b = new TextEncoder().encode(esperado)
  let diferenca = a.length ^ b.length
  const n = Math.max(a.length, b.length)
  for (let i = 0; i < n; i++) diferenca |= (a[i] ?? 0) ^ (b[i] ?? 0)
  return diferenca === 0
}
