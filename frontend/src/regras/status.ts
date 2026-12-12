// RN-09: status da proposta. Esta é a "palavra final": a Edge Function mudar-status chama
// validarTransicao antes de gravar, e a tela usa o mesmo código para explicar o que falta.

import type { ResultadoOrcamento } from './orcamento.ts'
import type { Resultado } from './tipos.ts'

export type StatusProposta =
  | 'Ideia'
  | 'Em preparação'
  | 'Pronta para envio'
  | 'Submetida'
  | 'Aprovada - em execução'
  | 'Reprovada'
  | 'Concluída'
  | 'Arquivada'

export const STATUS_PROPOSTA: StatusProposta[] = [
  'Ideia',
  'Em preparação',
  'Pronta para envio',
  'Submetida',
  'Aprovada - em execução',
  'Reprovada',
  'Concluída',
  'Arquivada',
]

// Caminho normal para a frente.
const PROXIMOS: Partial<Record<StatusProposta, StatusProposta[]>> = {
  Ideia: ['Em preparação'],
  'Em preparação': ['Pronta para envio'],
  'Pronta para envio': ['Submetida'],
  Submetida: ['Aprovada - em execução', 'Reprovada'],
  'Aprovada - em execução': ['Concluída'],
}

// "Voltar uma etapa" (exige confirmação).
const ANTERIOR: Partial<Record<StatusProposta, StatusProposta>> = {
  'Em preparação': 'Ideia',
  'Pronta para envio': 'Em preparação',
  Submetida: 'Pronta para envio',
  'Aprovada - em execução': 'Submetida',
}

// Estes status geram e-mail de formalização (RN-11A).
const COM_FORMALIZACAO: StatusProposta[] = [
  'Pronta para envio',
  'Submetida',
  'Aprovada - em execução',
  'Reprovada',
  'Concluída',
  'Arquivada',
]
export const geraEmailDeFormalizacao = (para: StatusProposta) => COM_FORMALIZACAO.includes(para)

export interface ContextoTransicao {
  de: StatusProposta
  para: StatusProposta
  hoje: string // AAAA-MM-DD
  oportunidadeId: string | null
  // CA-38: oportunidades da mesma área ainda não descartadas, já como códigos (OP02...), na ordem de "Recomendadas".
  sugestaoOportunidades?: { area: string; codigos: string[] }
  motivo?: string
  confirmouVoltar?: boolean
  // Em preparação -> Pronta para envio
  rascunhoTexto?: string // texto completo do rascunho (procura [PREENCHER])
  rascunhoRevisado?: boolean
  vereditoOportunidade?: Resultado
  orcamento?: ResultadoOrcamento
  // Pronta -> Submetida
  dataSubmissao?: string | null
  prazoInscricao?: string | null
  // Submetida -> Aprovada
  prazoPrestacaoContas?: string | null
  // Aprovada -> Concluída
  dataEntregaPrestacao?: string | null
  checklistCompleto?: boolean
}

export type ResultadoTransicao = { ok: true; avisos: string[] } | { ok: false; faltas: string[] }

function listaEmPortugues(itens: string[]): string {
  return itens.length <= 1 ? itens.join('') : `${itens.slice(0, -1).join(', ')} e ${itens[itens.length - 1]}`
}

export function validarTransicao(c: ContextoTransicao): ResultadoTransicao {
  const faltas: string[] = []
  const avisos: string[] = []
  const motivo = (c.motivo ?? '').trim()

  if (c.de === c.para) return { ok: false, faltas: ['A proposta já está nesse status.'] }

  // Arquivar: de qualquer status, menos Concluída. Pede motivo.
  if (c.para === 'Arquivada') {
    if (c.de === 'Concluída') return { ok: false, faltas: ['Uma proposta concluída não pode ser arquivada.'] }
    if (c.de === 'Arquivada') return { ok: false, faltas: ['A proposta já está arquivada.'] }
    if (!motivo) faltas.push('Informe o motivo para arquivar.')
    return faltas.length ? { ok: false, faltas } : { ok: true, avisos }
  }

  // Voltar uma etapa: confirmação na tela e motivo.
  if (ANTERIOR[c.de] === c.para) {
    if (!c.confirmouVoltar) faltas.push('Confirme que quer voltar a proposta uma etapa.')
    if (!motivo) faltas.push('Informe o motivo para voltar a etapa.')
    return faltas.length ? { ok: false, faltas } : { ok: true, avisos }
  }

  if (!(PROXIMOS[c.de] ?? []).includes(c.para)) {
    return { ok: false, faltas: [`Não é possível ir de "${c.de}" para "${c.para}".`] }
  }

  if (c.de === 'Ideia' && c.para === 'Em preparação') {
    if (!c.oportunidadeId) {
      faltas.push('Vincule uma oportunidade à proposta.')
      const s = c.sugestaoOportunidades
      if (s) {
        faltas.push(
          s.codigos.length > 0
            ? `Oportunidades de ${s.area} que ainda não foram descartadas: ${listaEmPortugues(s.codigos)}.`
            : `Nenhuma oportunidade de ${s.area} está disponível no momento (todas foram descartadas).`,
        )
      }
    }
  }

  if (c.para === 'Pronta para envio') {
    if ((c.rascunhoTexto ?? '').includes('[PREENCHER')) faltas.push('Preencha os trechos marcados com [PREENCHER] no rascunho.')
    if (c.vereditoOportunidade !== 'atende') {
      faltas.push(
        c.vereditoOportunidade === 'depende_de_acao'
          ? 'A oportunidade ainda depende de ação (por exemplo, documentos). Resolva as ações para destravar.'
          : c.vereditoOportunidade === 'nao_sei'
            ? 'Há requisitos da oportunidade que ainda não foram comprovados. Informe o dado que falta na tela da oportunidade ou do perfil.'
            : 'A oportunidade não atende aos requisitos.',
      )
    }
    if (!c.orcamento) faltas.push('Monte o orçamento por atividade.')
    else faltas.push(...c.orcamento.erros)
    if (!c.rascunhoRevisado) faltas.push('Marque "Revisei o rascunho".')
  }

  if (c.para === 'Submetida') {
    if (!c.dataSubmissao) faltas.push('Informe a data de submissão.')
    else {
      if (c.dataSubmissao > c.hoje) faltas.push('A data de submissão não pode ser depois de hoje.')
      if (c.prazoInscricao && c.dataSubmissao > c.prazoInscricao) {
        avisos.push('A submissão é depois do prazo da inscrição. Confirme se foi aceita.')
      }
    }
  }

  if (c.para === 'Aprovada - em execução' && !c.prazoPrestacaoContas) {
    faltas.push('Informe o prazo da prestação de contas.')
  }

  if (c.para === 'Reprovada' && !motivo) faltas.push('Informe o motivo da reprovação.')

  if (c.para === 'Concluída') {
    if (!c.dataEntregaPrestacao) faltas.push('Informe a data de entrega da prestação de contas.')
    if (!c.checklistCompleto) faltas.push('Marque todos os itens do roteiro de evidências.')
  }

  return faltas.length ? { ok: false, faltas } : { ok: true, avisos }
}
