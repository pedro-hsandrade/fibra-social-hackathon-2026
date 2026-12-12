// Validação de entrada das Edge Functions. Tudo que chega do cliente é tratado como não confiável:
// só passam os campos esperados, com tipo, formato e tamanho conferidos. Campo desconhecido é recusado.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const DATA = /^(\d{4})-(\d{2})-(\d{2})$/

export const ehObjeto = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

export const ehUuid = (v: unknown): v is string => typeof v === 'string' && UUID.test(v)

// AAAA-MM-DD que existe no calendário (recusa 2026-02-31).
export function ehDataIso(v: unknown): v is string {
  if (typeof v !== 'string') return false
  const m = DATA.exec(v)
  if (!m) return false
  const [ano, mes, dia] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const d = new Date(Date.UTC(ano, mes - 1, dia))
  return d.getUTCFullYear() === ano && d.getUTCMonth() === mes - 1 && d.getUTCDate() === dia
}

// Recusa campos que a função não conhece (ex.: organizacao_id mandado pelo cliente).
export function camposDesconhecidos(corpo: Record<string, unknown>, permitidos: readonly string[]): string[] {
  return Object.keys(corpo).filter((k) => !permitidos.includes(k))
}

// Tira caracteres de controle e quebras de linha; usado em assunto de e-mail e logs.
export function linhaUnica(texto: string, max = 200): string {
  // \p{Cc} = caracteres de controle (inclui \r e \n); \p{Zl}/\p{Zp} = separadores de linha e de parágrafo.
  return texto.replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, max)
}

export function escaparHtml(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}
