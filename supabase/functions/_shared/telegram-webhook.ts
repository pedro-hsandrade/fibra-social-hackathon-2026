// telegram-webhook (RN-11): recebe do Telegram o "Iniciar" (com o código único) e o /parar.
// Núcleo sem rede nem banco direto. Quem chama já conferiu o cabeçalho secreto do Telegram.
// O chat só é ligado a um usuário por um código que o PRÓPRIO usuário gerou, logado, no app (uso único, 15 min).

import { ehObjeto, escaparHtml, linhaUnica } from './entrada.ts'
import type { EmailFormalizacao, RegistroEnvio } from './mudar-status.ts'

export interface Vinculo {
  usuarioId: string
  organizacaoId: string
}

export interface BancoTelegram {
  criarCodigo(org: string, usuario: string, codigo: string): Promise<string> // devolve quando expira (ISO)
  consumirCodigo(codigo: string, chatId: number): Promise<Vinculo | null>
  desconectar(usuario: string | null, chatId: number | null): Promise<Vinculo[]>
  emailDeAviso(org: string, usuario: string): Promise<string | null>
  emailDoUsuario(usuario: string): Promise<string | null>
  registrarEnvio(r: RegistroEnvio): Promise<void>
}

export interface DepsTelegram {
  banco: BancoTelegram
  responder: ((chatId: number, texto: string) => Promise<void>) | null
  enviarEmail: ((e: EmailFormalizacao) => Promise<void>) | null
  agora: Date
}

export const TEXTO_CONECTADO =
  'Pronto! Seu Telegram está conectado ao Capta Certo. Você vai receber os lembretes de prazo por aqui. Para parar, envie /parar.'
export const TEXTO_CODIGO_INVALIDO = 'Esse código não é válido ou já expirou. Gere um novo na tela Avisos do app e tente de novo.'
export const TEXTO_PARADO = 'Combinado: você não receberá mais lembretes por aqui. Para voltar, gere um novo código na tela Avisos do app.'
export const TEXTO_SEM_VINCULO = 'Este Telegram não está conectado a nenhuma conta do Capta Certo.'
export const TEXTO_AJUDA =
  'Olá! Para conectar, abra a tela Avisos do Capta Certo e toque em "Conectar Telegram". Para parar os lembretes, envie /parar.'

export type Mensagem = { chatId: number; texto: string }

// Só mensagens de texto em conversa privada. Grupos, canais, edições e o resto são ignorados.
export function lerUpdate(corpo: unknown): Mensagem | null {
  if (!ehObjeto(corpo) || !ehObjeto(corpo.message)) return null
  const { chat, text } = corpo.message
  if (!ehObjeto(chat) || chat.type !== 'private') return null
  if (typeof chat.id !== 'number' || !Number.isSafeInteger(chat.id) || chat.id <= 0) return null
  if (typeof text !== 'string' || text.length === 0 || text.length > 4096) return null
  return { chatId: chat.id, texto: text.trim() }
}

const START = /^\/start(?:@\w{1,64})?(?:\s+([A-Za-z0-9_-]{16,64}))?$/
const PARAR = /^\/(?:parar|stop)(?:@\w{1,64})?$/i

export async function tratarMensagem(m: Mensagem, deps: DepsTelegram): Promise<'conectado' | 'parado' | 'recusado' | 'ajuda'> {
  const dizer = async (texto: string) => {
    // Falha ao responder não desfaz o vínculo já gravado.
    try {
      await deps.responder?.(m.chatId, texto)
    } catch {
      /* ignorado */
    }
  }

  const start = START.exec(m.texto)
  if (start) {
    const codigo = start[1]
    if (!codigo) {
      await dizer(TEXTO_AJUDA)
      return 'ajuda'
    }
    const vinculo = await deps.banco.consumirCodigo(codigo, m.chatId)
    if (!vinculo) {
      await dizer(TEXTO_CODIGO_INVALIDO)
      return 'recusado'
    }
    await dizer(TEXTO_CONECTADO)
    await registrarConsentimento('conectado', vinculo, deps)
    return 'conectado'
  }

  if (PARAR.test(m.texto)) {
    const desfeitos = await deps.banco.desconectar(null, m.chatId)
    await dizer(desfeitos.length > 0 ? TEXTO_PARADO : TEXTO_SEM_VINCULO)
    for (const v of desfeitos) await registrarConsentimento('desconectado', v, deps)
    return 'parado'
  }

  await dizer(TEXTO_AJUDA)
  return 'ajuda'
}

// ---------- Registro formal do consentimento (RN-11A): e-mail com data e hora ----------

export function montarEmailConsentimento(para: string, evento: 'conectado' | 'desconectado', agora: Date): EmailFormalizacao {
  const quando = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Recife', dateStyle: 'short', timeStyle: 'short' }).format(agora)
  const acao = evento === 'conectado' ? 'conectou o Telegram' : 'desconectou o Telegram'
  const detalhe =
    evento === 'conectado'
      ? 'Consentimento registrado: a conta passa a receber os lembretes de prazo por esse canal.'
      : 'Retirada do consentimento registrada: a conta não recebe mais lembretes por esse canal.'
  return {
    para,
    assunto: linhaUnica(`[Capta Certo] Telegram ${evento}`, 200),
    texto: `A conta ${acao} em ${quando}.\n${detalhe}\n\nRegistro automático do Capta Certo (dados fictícios no ambiente de demonstração).`,
    html: `<p>A conta ${escaparHtml(acao)} em ${escaparHtml(quando)}.</p><p>${escaparHtml(detalhe)}</p><p style="color:#555">Registro automático do Capta Certo (dados fictícios no ambiente de demonstração).</p>`,
  }
}

export async function registrarConsentimento(evento: 'conectado' | 'desconectado', v: Vinculo, deps: Pick<DepsTelegram, 'banco' | 'enviarEmail' | 'agora'>) {
  if (!deps.enviarEmail) return
  try {
    const destino = (await deps.banco.emailDeAviso(v.organizacaoId, v.usuarioId)) ?? (await deps.banco.emailDoUsuario(v.usuarioId))
    if (!destino) return
    const chave = `telegram-${evento}:${v.usuarioId.slice(0, 8)}:${deps.agora.toISOString()}`
    let erro: string | null = null
    try {
      await deps.enviarEmail(montarEmailConsentimento(destino, evento, deps.agora))
    } catch (e) {
      erro = e instanceof Error ? linhaUnica(e.message, 500) : 'erro desconhecido'
    }
    await deps.banco.registrarEnvio({
      organizacaoId: v.organizacaoId,
      chave,
      canal: 'email',
      status: erro ? 'falhou' : 'enviado',
      tentativas: 1,
      erro,
    })
  } catch {
    // O e-mail de registro nunca desfaz o vínculo nem o /parar.
  }
}
