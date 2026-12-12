// conectar-telegram: a tela Avisos pede o link de conexão (código único, 15 min) ou desconecta.
// A organização e o usuário vêm do login verificado, nunca do corpo.

import { camposDesconhecidos, ehObjeto } from './entrada.ts'
import { registrarConsentimento, type BancoTelegram, type DepsTelegram } from './telegram-webhook.ts'

export type EntradaConectar = { acao: 'conectar' | 'desconectar' }

export function lerEntradaConectar(corpo: unknown): { ok: true; entrada: EntradaConectar } | { ok: false; erro: string } {
  if (!ehObjeto(corpo) || camposDesconhecidos(corpo, ['acao']).length > 0) return { ok: false, erro: 'Corpo inválido.' }
  if (corpo.acao !== 'conectar' && corpo.acao !== 'desconectar') return { ok: false, erro: 'acao deve ser "conectar" ou "desconectar".' }
  return { ok: true, entrada: { acao: corpo.acao } }
}

// 24 bytes aleatórios do gerador criptográfico, em base64url (32 caracteres, só letras, números, _ e -).
export function gerarCodigoTelegram(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(24))
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export interface DepsConectar extends Pick<DepsTelegram, 'enviarEmail' | 'agora'> {
  banco: BancoTelegram
  botUsuario: string // público, sem @
  gerarCodigo?: () => string
}

export async function conectarTelegram(
  sessao: { usuarioId: string; organizacaoId: string },
  entrada: EntradaConectar,
  deps: DepsConectar,
): Promise<{ status: 200; corpo: Record<string, unknown> }> {
  if (entrada.acao === 'desconectar') {
    const desfeitos = await deps.banco.desconectar(sessao.usuarioId, null)
    for (const v of desfeitos) await registrarConsentimento('desconectado', v, deps)
    return { status: 200, corpo: { ok: true, estava_conectado: desfeitos.length > 0 } }
  }
  const codigo = (deps.gerarCodigo ?? gerarCodigoTelegram)()
  const expiraEm = await deps.banco.criarCodigo(sessao.organizacaoId, sessao.usuarioId, codigo)
  return { status: 200, corpo: { ok: true, link: `https://t.me/${deps.botUsuario}?start=${codigo}`, expira_em: expiraEm } }
}
