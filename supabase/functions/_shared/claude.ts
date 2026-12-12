// Chamada ao Claude (API da Anthropic) para redigir uma seção. Só roda no Deno (importa "npm:").
// A chave vem só dos segredos da função (ANTHROPIC_API_KEY) e nunca é registrada nem devolvida.
// O modelo não recebe ferramentas: só devolve texto, e o texto ainda passa por validarSaidaIA antes de valer.

import Anthropic from 'npm:@anthropic-ai/sdk@1.20.0'
import type { GeradorDeTexto } from './gerar-rascunho.ts'

import { MODELO_PADRAO, MODELOS_IA, type ModeloIA } from './modelo-ia.ts'

export function criarGeradorClaude(chaveApi: string, modelo: ModeloIA = MODELO_PADRAO): GeradorDeTexto {
  const cliente = new Anthropic({ apiKey: chaveApi, maxRetries: 1 })
  const comFallback = MODELOS_IA[modelo].fallbackNoServidor
  return async (prompt, sinal) => {
    const resposta = await cliente.beta.messages.create(
      {
        model: modelo,
        max_tokens: 8000, // o raciocínio do modelo também conta; a seção em si é curta
        system: prompt.sistema,
        messages: [{ role: 'user', content: prompt.usuario }],
        output_config: { effort: 'low' }, // redigir uma seção a partir de dados prontos não pede raciocínio profundo
        // Se um classificador de segurança recusar, a própria API tenta outro modelo. O Haiku 5.5 não tem esse recurso:
        // a recusa vira erro abaixo e a seção sai pelo modelo de texto.
        ...(comFallback ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {}),
      },
      { signal: sinal },
    )
    if (resposta.stop_reason === 'refusal') throw new Error('o modelo recusou o pedido')
    if (resposta.stop_reason === 'max_tokens') throw new Error('a resposta foi cortada')
    return resposta.content
      .filter((bloco) => bloco.type === 'text')
      .map((bloco) => bloco.text)
      .join('')
  }
}
