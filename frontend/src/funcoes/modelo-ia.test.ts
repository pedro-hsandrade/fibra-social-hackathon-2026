// Escolha do modelo do Claude para o rascunho (segredo MODELO_IA).

import { describe, expect, it } from 'vitest'
import { escolherModelo, MODELO_PADRAO, MODELOS_IA } from '../../../supabase/functions/_shared/modelo-ia.ts'

describe('escolherModelo', () => {
  it('o padrão é o Haiku 5.5, o mais barato', () => {
    expect(MODELO_PADRAO).toBe('claude-haiku-5-5')
    expect(escolherModelo(undefined)).toBe('claude-haiku-5-5')
    expect(escolherModelo('')).toBe('claude-haiku-5-5')
  })

  it('aceita Sonnet 5.5 e Opus 5.5 (com espaços ao redor)', () => {
    expect(escolherModelo('claude-sonnet-5-5')).toBe('claude-sonnet-5-5')
    expect(escolherModelo('  claude-opus-5-5\n')).toBe('claude-opus-5-5')
  })

  it('nome fora da lista ou com erro de digitação volta ao padrão, sem derrubar a função', () => {
    for (const ruim of ['gpt-4', 'claude-sonnet-5-5-20260101', 'CLAUDE-SONNET-5-5', 'toString', '__proto__', 'constructor'])
      expect(escolherModelo(ruim)).toBe('claude-haiku-5-5')
  })

  it('só os modelos com recurso de fallback no servidor o recebem (o Haiku não)', () => {
    expect(MODELOS_IA['claude-haiku-5-5'].fallbackNoServidor).toBe(false)
    expect(MODELOS_IA['claude-sonnet-5-5'].fallbackNoServidor).toBe(true)
    expect(MODELOS_IA['claude-opus-5-5'].fallbackNoServidor).toBe(true)
  })
})
