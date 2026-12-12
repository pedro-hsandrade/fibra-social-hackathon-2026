// RN-11: quais lembretes saem hoje. Função pura: quem envia (Telegram, e-mail) é a Edge Function.
// O mesmo item + limiar + canal nunca recebe dois envios: a chave de deduplicação é calculada aqui.

import { diasEntre, formatarDiaMes } from './utils.ts'

export type TipoLembrete = 'inscricao' | 'documento' | 'prestacao'
export type Canal = 'telegram' | 'email'

// Dias antes do vencimento em que o aviso sai.
export const LIMIARES: Record<TipoLembrete, number[]> = {
  inscricao: [15, 7, 3, 1],
  documento: [30, 7, 0],
  prestacao: [30, 15, 7, 1],
}

export interface ItemComPrazo {
  tipo: TipoLembrete
  id: string // por exemplo "P03", "OP01", "fgts"
  descricao: string // "Prestação de contas P03"
  vencimento: string // AAAA-MM-DD
  ativo: boolean // inscrição: só se a oportunidade é acompanhada ou tem proposta ativa
}

export interface Lembrete {
  tipo: TipoLembrete
  itemId: string
  limiar: number | 'atrasado'
  dias: number
  chaveEnvio: string // sem o canal: tipo:item:limiar
  assunto: string
  mensagem: string
  critico: boolean
}

function textoPrazo(dias: number): string {
  if (dias < 0) return `está atrasado há ${-dias} ${-dias === 1 ? 'dia' : 'dias'}`
  if (dias === 0) return 'vence hoje'
  return `vence em ${dias} ${dias === 1 ? 'dia' : 'dias'}`
}

// jaEnviados: chaves "tipo:item:limiar:canal" que já saíram.
// Para cada item sai no máximo UM aviso por execução: o do limiar mais recente que já foi atingido.
// Assim, quem entra no sistema já dentro de um limiar recebe um aviso na hora e depois segue os próximos.
export function lembretesDevidos(
  itens: ItemComPrazo[],
  hoje: string,
  jaEnviados: Set<string>,
  canais: Canal[] = ['telegram'],
): Lembrete[] {
  const devidos: Lembrete[] = []
  for (const item of itens) {
    if (!item.ativo) continue
    const dias = diasEntre(hoje, item.vencimento)
    const limiar: number | 'atrasado' | undefined =
      dias < 0 ? 'atrasado' : [...LIMIARES[item.tipo]].sort((a, b) => a - b).find((l) => l >= dias)
    if (limiar === undefined) continue // ainda não chegou no primeiro limiar

    const chaveEnvio = `${item.tipo}:${item.id}:${limiar}`
    if (canais.every((c) => jaEnviados.has(`${chaveEnvio}:${c}`))) continue

    const assunto = `${item.descricao} ${textoPrazo(dias)}`
    devidos.push({
      tipo: item.tipo,
      itemId: item.id,
      limiar,
      dias,
      chaveEnvio,
      assunto: `[Capta Certo] ${assunto}`,
      mensagem: `${assunto} (${formatarDiaMes(item.vencimento)}).`,
      critico: dias <= 1,
    })
  }
  return devidos
}

// Reserva: sem Telegram conectado (ou com o tipo desligado), só os críticos
// (documento vencido, item atrasado, prazo em até 1 dia) saem por e-mail.
export function canaisDoLembrete(
  lembrete: Pick<Lembrete, 'critico'>,
  telegramConectado: boolean,
  tipoLigado: boolean,
): Canal[] {
  if (telegramConectado && tipoLigado) return ['telegram']
  return lembrete.critico ? ['email'] : []
}
