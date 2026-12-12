// Seção 9 da spec, item 3 ("Prazos e propostas", o painel). CA-42, CA-45 e CA-38.
// Função pura: recebe o que a tela já carregou e devolve os itens do painel, na ordem certa.
//
// Itens que entram:
//  - documentos vencidos ou que vencem em até 30 dias;
//  - inscrições das oportunidades ACOMPANHADAS ou com proposta ativa, nos próximos 30 dias;
//  - prestações de contas (proposta em execução, ainda sem entrega) em até 30 dias, ou já atrasadas;
//  - propostas ainda não submetidas sem oportunidade ou sem responsável ("definir oportunidade / responsável").
// Ordem: 🔴 atrasado → 🟠 até 7 dias → 🟡 até 30 dias → avisos sem data. Dentro de cada faixa, a data mais próxima primeiro.
// Se nada exigir atenção: "Tudo em dia por aqui."

import { CONFIG } from './config.ts'
import { itensFaltando, type ItemEvidencia } from './evidencias.ts'
import type { Documento, Prazo } from './tipos.ts'
import { diasEntre, formatarDiaMes } from './utils.ts'

export const JANELA_DO_PAINEL_DIAS = 30
export const LIMITE_LARANJA_DIAS = 7
export const MENSAGEM_TUDO_EM_DIA = 'Tudo em dia por aqui.'

export type FaixaPainel = 'atrasado' | 'ate_7_dias' | 'ate_30_dias' | 'aviso'
export type TipoItemPainel = 'documento' | 'prestacao' | 'inscricao' | 'proposta'
export type AcaoPainel = 'atualizar_documento' | 'ver_evidencias' | 'abrir_oportunidade' | 'definir_proposta'

export const SELO_DA_FAIXA: Record<FaixaPainel, string> = {
  atrasado: '🔴',
  ate_7_dias: '🟠',
  ate_30_dias: '🟡',
  aviso: '📌',
}
const ORDEM_DA_FAIXA: FaixaPainel[] = ['atrasado', 'ate_7_dias', 'ate_30_dias', 'aviso']
const ORDEM_DO_TIPO: TipoItemPainel[] = ['documento', 'prestacao', 'inscricao', 'proposta']

// Status em que a proposta ainda não foi enviada (só estas entram no aviso "definir ...").
const NAO_SUBMETIDAS = ['Ideia', 'Em preparação', 'Pronta para envio']
const FINAIS = ['Reprovada', 'Concluída', 'Arquivada']
const INSCRICAO_FEITA = ['Submetida', 'Aprovada - em execução', 'Concluída']
const DOCUMENTO_VENCIDO = ['vencida', 'vencido']

export interface OportunidadePainel {
  id: string
  nome: string
  prazo: Prazo
  acompanhando: boolean
}

export interface PropostaPainel {
  codigo: string
  titulo: string
  status: string
  oportunidadeId: string | null // o mesmo id usado em OportunidadePainel.id
  responsavel: string | null
  prazoPrestacaoContas: string | null // AAAA-MM-DD
  dataEntregaPrestacao: string | null
}

export interface EntradaPainel {
  documentos: Documento[]
  oportunidades: OportunidadePainel[]
  propostas: PropostaPainel[]
  evidencias?: Record<string, ItemEvidencia[]> // roteiro de evidências por código da proposta
}

export interface ItemPainel {
  tipo: TipoItemPainel
  id: string // chave do documento, id da oportunidade ou código da proposta
  faixa: FaixaPainel
  selo: string
  titulo: string
  data: string | null
  dias: number | null // negativo = atrasado
  acao: { tipo: AcaoPainel; rotulo: string } // "um botão de ação" por item
  roteiro: ItemEvidencia[] | null // só na prestação de contas
  evidenciasFaltando: number | null
  telegram: string[] // linhas do "Enviar no Telegram" (a função acrescenta o link do item como última linha)
}

export interface Painel {
  itens: ItemPainel[]
  tudoEmDia: boolean
  mensagemVazia: string | null
}

// ---------- Textos ----------

const NOME_DO_DOCUMENTO: Record<string, { nome: string; feminino: boolean }> = {
  federal: { nome: 'Certidão Federal', feminino: true },
  fgts: { nome: 'Certidão do FGTS', feminino: true },
  estadual: { nome: 'Certidão Estadual', feminino: true },
  municipal: { nome: 'Certidão Municipal', feminino: true },
  cmdca: { nome: 'Registro no CMDCA', feminino: false },
  balanco: { nome: `Balanço patrimonial ${CONFIG.anoRelatorios}`, feminino: false },
  relatorio: { nome: `Relatório de atividades ${CONFIG.anoRelatorios}`, feminino: false },
}

const unidade = (n: number) => `${n} ${n === 1 ? 'dia' : 'dias'}`

function quando(dias: number, data: string): string {
  if (dias === 0) return `vence hoje (${formatarDiaMes(data)})`
  return `vence em ${unidade(dias)} (${formatarDiaMes(data)})`
}

function faixaDe(dias: number): FaixaPainel {
  if (dias < 0) return 'atrasado'
  return dias <= LIMITE_LARANJA_DIAS ? 'ate_7_dias' : 'ate_30_dias'
}

function item(base: Omit<ItemPainel, 'selo' | 'telegram' | 'roteiro' | 'evidenciasFaltando'> & Partial<Pick<ItemPainel, 'roteiro' | 'evidenciasFaltando'>>): ItemPainel {
  const selo = SELO_DA_FAIXA[base.faixa]
  const roteiro = base.roteiro ?? null
  const faltando = base.evidenciasFaltando ?? null
  const linhas = [`${selo} ${base.titulo}`]
  if (faltando !== null && faltando > 0) linhas.push(`Faltam ${faltando} ${faltando === 1 ? 'evidência' : 'evidências'} no roteiro.`)
  return { ...base, selo, roteiro, evidenciasFaltando: faltando, telegram: linhas }
}

// ---------- Regra ----------

export function montarPainel(entrada: EntradaPainel, hoje: string): Painel {
  const itens: ItemPainel[] = []

  // 1. Documentos vencidos ou que vencem em até 30 dias. "Pendente" (ainda sem documento) não é prazo: fica nas ações para destravar.
  for (const d of entrada.documentos) {
    const dias = d.validoAte ? diasEntre(hoje, d.validoAte) : null
    const vencido = DOCUMENTO_VENCIDO.includes(d.situacao) || (dias !== null && dias < 0)
    if (!vencido && (dias === null || dias > JANELA_DO_PAINEL_DIAS)) continue
    if (!vencido && d.situacao === 'pendente') continue

    const nomeDoc = (d.chave ? NOME_DO_DOCUMENTO[d.chave] : undefined) ?? { nome: d.nome, feminino: false }
    const palavra = nomeDoc.feminino ? 'vencida' : 'vencido'
    const titulo = vencido
      ? `${nomeDoc.nome} ${palavra}${d.validoAte ? ` desde ${formatarDiaMes(d.validoAte)}` : ''}`
      : `${nomeDoc.nome} ${quando(dias as number, d.validoAte as string)}`
    itens.push(
      item({
        tipo: 'documento',
        id: d.chave ?? d.nome,
        faixa: vencido ? 'atrasado' : faixaDe(dias as number),
        titulo,
        data: d.validoAte,
        dias,
        acao: { tipo: 'atualizar_documento', rotulo: vencido ? 'Renovar documento' : 'Atualizar documento' },
      }),
    )
  }

  // 2. Inscrições: oportunidade acompanhada ou com proposta ativa, e só enquanto a proposta não foi submetida.
  for (const o of entrada.oportunidades) {
    if (o.prazo.tipo !== 'data') continue
    const dias = diasEntre(hoje, o.prazo.data)
    if (dias < 0 || dias > JANELA_DO_PAINEL_DIAS) continue
    const doEdital = entrada.propostas.filter((p) => p.oportunidadeId === o.id)
    if (doEdital.some((p) => INSCRICAO_FEITA.includes(p.status))) continue
    const comPropostaAtiva = doEdital.some((p) => !FINAIS.includes(p.status))
    if (!o.acompanhando && !comPropostaAtiva) continue
    itens.push(
      item({
        tipo: 'inscricao',
        id: o.id,
        faixa: faixaDe(dias),
        titulo: `Inscrição no edital "${o.nome}" ${quando(dias, o.prazo.data)}`,
        data: o.prazo.data,
        dias,
        acao: { tipo: 'abrir_oportunidade', rotulo: 'Abrir oportunidade' },
      }),
    )
  }

  // 3. Prestações de contas: proposta em execução, ainda sem entrega, em até 30 dias (ou já atrasada).
  for (const p of entrada.propostas) {
    if (p.status !== 'Aprovada - em execução' || !p.prazoPrestacaoContas || p.dataEntregaPrestacao) continue
    const dias = diasEntre(hoje, p.prazoPrestacaoContas)
    if (dias > JANELA_DO_PAINEL_DIAS) continue
    const roteiro = entrada.evidencias?.[p.codigo] ?? null
    const titulo =
      dias < 0
        ? `Prestação de contas ${p.codigo} está atrasada há ${unidade(-dias)} (${formatarDiaMes(p.prazoPrestacaoContas)})`
        : `Prestação de contas ${p.codigo} ${quando(dias, p.prazoPrestacaoContas)}`
    itens.push(
      item({
        tipo: 'prestacao',
        id: p.codigo,
        faixa: faixaDe(dias),
        titulo,
        data: p.prazoPrestacaoContas,
        dias,
        acao: { tipo: 'ver_evidencias', rotulo: 'Ver roteiro de evidências' },
        roteiro,
        evidenciasFaltando: roteiro ? itensFaltando(roteiro).length : null,
      }),
    )
  }

  // 4. Propostas ainda não enviadas sem oportunidade ou sem responsável (CA-38). Não tem data: entra como aviso.
  for (const p of entrada.propostas) {
    if (!NAO_SUBMETIDAS.includes(p.status)) continue
    const semOportunidade = !p.oportunidadeId
    const semResponsavel = !(p.responsavel ?? '').trim()
    if (!semOportunidade && !semResponsavel) continue
    const falta = semOportunidade && semResponsavel ? 'oportunidade / responsável' : semOportunidade ? 'oportunidade' : 'responsável'
    itens.push(
      item({
        tipo: 'proposta',
        id: p.codigo,
        faixa: 'aviso',
        titulo: `${p.codigo}: definir ${falta}`,
        data: null,
        dias: null,
        acao: { tipo: 'definir_proposta', rotulo: `Definir ${falta}` },
      }),
    )
  }

  itens.sort(
    (a, b) =>
      ORDEM_DA_FAIXA.indexOf(a.faixa) - ORDEM_DA_FAIXA.indexOf(b.faixa) ||
      (a.data ?? '9999-12-31').localeCompare(b.data ?? '9999-12-31') ||
      ORDEM_DO_TIPO.indexOf(a.tipo) - ORDEM_DO_TIPO.indexOf(b.tipo) ||
      a.id.localeCompare(b.id),
  )

  return { itens, tudoEmDia: itens.length === 0, mensagemVazia: itens.length === 0 ? MENSAGEM_TUDO_EM_DIA : null }
}
