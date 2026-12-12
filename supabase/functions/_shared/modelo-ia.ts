// Escolha do modelo do Claude para o rascunho. Sem dependência do Deno, para poder ser testada.
// O nome vem do segredo MODELO_IA; só aceitamos nomes desta lista (erro de digitação não derruba nada: vale o padrão).

// Preço por milhão de tokens (entrada / saída), conferido na tabela de modelos em 12/12/2026:
//  - Haiku 5.5:  US$ 0,10 / 0,50 (prompt até 100 mil tokens), 1M de contexto
//  - Sonnet 5.5: US$ 2 / 10, 1M de contexto
//  - Opus 5.5:   US$ 4 / 20, 1M de contexto
// Cada chamada nossa tem cerca de 2,4 mil tokens: o tamanho do contexto não pesa, o preço por token pesa.
export const MODELOS_IA = {
  'claude-haiku-5-5': { fallbackNoServidor: false }, // sem "fallbacks" do servidor: se recusar, a seção sai pelo modelo de texto
  'claude-sonnet-5-5': { fallbackNoServidor: true },
  'claude-opus-5-5': { fallbackNoServidor: true },
} as const

export type ModeloIA = keyof typeof MODELOS_IA

export const MODELO_PADRAO: ModeloIA = 'claude-haiku-5-5'

export function escolherModelo(valor: string | undefined | null): ModeloIA {
  const nome = (valor ?? '').trim()
  return Object.hasOwn(MODELOS_IA, nome) ? (nome as ModeloIA) : MODELO_PADRAO
}
