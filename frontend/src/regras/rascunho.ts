// RN-07: rascunho da proposta por modelo de texto (o plano B sem IA, e a base de comparação da IA).
//
// Regras que este módulo cumpre sempre:
// - Usa só dados do perfil, do edital, dos indicadores, do histórico e do orçamento. Nunca inventa.
// - O que falta aparece como [PREENCHER: o que falta].
// - Todo número traz a fonte entre parênteses.
// - Nunca soma programas para dar "total de crianças": o total é a capacidade do perfil.
// - Nunca afirma que a OSC cumpre um requisito do edital.

import type { Atividade } from './orcamento.ts'
import { gerarChecklist } from './evidencias.ts'
import type { IndicadorAtendimento, ProjetoAnterior } from './normalizacao.ts'
import type { Analise, Oportunidade, PerfilOsc } from './tipos.ts'
import { anoDe, formatarData, formatarReais } from './utils.ts'
import { somarOrcamento } from './orcamento.ts'

export type SecaoId =
  | 'carta'
  | 'objetivos'
  | 'publico'
  | 'justificativa'
  | 'atividades'
  | 'indicadores'
  | 'orcamento'
  | 'cronograma'
  | 'evidencias'

export const SECOES: { id: SecaoId; titulo: string }[] = [
  { id: 'carta', titulo: 'Carta de apresentação' },
  { id: 'objetivos', titulo: 'Objetivo geral e específicos' },
  { id: 'publico', titulo: 'Público' },
  { id: 'justificativa', titulo: 'Justificativa' },
  { id: 'atividades', titulo: 'Atividades e entregas' },
  { id: 'indicadores', titulo: 'Indicadores (ODS/ECA)' },
  { id: 'orcamento', titulo: 'Orçamento por atividade' },
  { id: 'cronograma', titulo: 'Cronograma' },
  { id: 'evidencias', titulo: 'Roteiro de evidências' },
]

export const AVISO_SEM_IA = 'Rascunho gerado sem IA'

// Números que o próprio modelo escreve e que não vêm dos dados: as definições legais do ECA
// (crianças até 11 anos, adolescentes de 12 a 17) e a Lei nº 8.069/1990. Não são dados da OSC.
export const NUMEROS_FIXOS_DO_MODELO = [11, 12, 17, 8069, 1990]

export interface DadosRascunho {
  perfil: PerfilOsc
  oportunidade: Oportunidade
  atividades: Atividade[]
  indicadores: IndicadorAtendimento[]
  historico: ProjetoAnterior[]
  hoje: string // AAAA-MM-DD
}

export interface Rascunho {
  secoes: Record<SecaoId, string>
  semIA: boolean
  aviso: string | null
}

// ---------- Pequenos ajudantes ----------

export const preencher = (oQue: string) => `[PREENCHER: ${oQue}]`

const FONTE = {
  perfil: '(perfil_osc)',
  indicadores: '(indicadores_atendimento)',
  historico: '(historico_projetos)',
  edital: '(oportunidades_financiamento)',
  orcamento: '(orçamento da proposta)',
}

const vazio = (v: unknown) => v === null || v === undefined || String(v).trim() === ''
const ou = (v: string | null | undefined, oQue: string) => (vazio(v) ? preencher(oQue) : (v as string).trim())
const juntar = (itens: string[]) =>
  itens.length <= 1 ? (itens[0] ?? '') : `${itens.slice(0, -1).join(', ')} e ${itens[itens.length - 1]}`
export const nomeDaOsc = (n: string) => n.replace(/\s*\(perfil sint[eé]tico\)\s*$/i, '').trim()

function faixaDeIdade(min: number | null, max: number | null): string | null {
  if (min === null || max === null) return null
  return `de ${min} a ${max} anos`
}

// Para cada programa, o registro do ano mais recente.
function ultimoPorPrograma(indicadores: IndicadorAtendimento[]): IndicadorAtendimento[] {
  const mapa = new Map<string, IndicadorAtendimento>()
  for (const i of indicadores) {
    const atual = mapa.get(i.programa)
    if (!atual || i.ano > atual.ano) mapa.set(i.programa, i)
  }
  return [...mapa.values()].sort((a, b) => a.programa.localeCompare(b.programa))
}

const anosDeAtuacao = (d: DadosRascunho): number | null =>
  Number.isFinite(d.perfil.anoFundacao) && d.perfil.anoFundacao > 0 ? anoDe(d.hoje) - d.perfil.anoFundacao : null

// ---------- Seções ----------

function carta(d: DadosRascunho): string {
  const { perfil: p, oportunidade: o } = d
  const nome = ou(nomeDaOsc(p.nome), 'nome da OSC')
  const total = somarOrcamento(d.atividades)
  const anos = anosDeAtuacao(d)
  const edital = ou(o.nome, 'nome do edital')
  const publico = vazio(p.publicoDescricao) ? preencher('público atendido') : p.publicoDescricao.trim()
  return [
    `Ao ${ou(o.financiador, 'nome do financiador')}:`,
    '',
    `A ${nome}, ${ou(p.naturezaJuridica, 'natureza jurídica')}, com sede em ${ou(p.cidade, 'município da OSC')}/${ou(p.uf, 'UF da OSC')} e fundada em ${vazio(p.anoFundacao) || !p.anoFundacao ? preencher('ano de fundação') : p.anoFundacao} ${FONTE.perfil}, apresenta esta proposta ao ${edital} ${FONTE.edital}.`,
    '',
    `A organização atua${anos === null ? ` há ${preencher('anos de atuação')}` : ` há ${anos} anos`} ${FONTE.perfil}, com ${publico} ${FONTE.perfil}, nas áreas de ${p.areas.length ? juntar(p.areas) : preencher('áreas de atuação')} ${FONTE.perfil}.`,
    '',
    total > 0
      ? `Solicitamos apoio no valor de ${formatarReais(total)} ${FONTE.orcamento}.`
      : `Solicitamos apoio no valor de ${preencher('valor solicitado (monte o orçamento por atividade)')}.`,
    '',
    'Atenciosamente,',
    preencher('nome e cargo de quem assina'),
  ].join('\n')
}

function objetivos(d: DadosRascunho): string {
  const { perfil: p, oportunidade: o } = d
  const idades = faixaDeIdade(p.idadeMin, p.idadeMax)
  const comuns = o.areas.filter((a) => a !== 'Geral' && p.areas.includes(a))
  const geral = `Oferecer ações de ${p.areas.length ? juntar(p.areas) : preencher('áreas de atuação')} ${FONTE.perfil} para crianças e adolescentes ${idades ?? preencher('faixa etária')} ${FONTE.perfil} em ${ou(p.cidade, 'município da OSC')}/${ou(p.uf, 'UF da OSC')} ${FONTE.perfil}.`
  const especificos = comuns.length
    ? comuns.map((a) => `- Desenvolver ações de ${a}, área prevista no edital ${FONTE.edital}.`)
    : [`- ${preencher('objetivos específicos ligados às áreas do edital')}`]
  return [
    `Objetivo geral: ${geral}`,
    '',
    'Objetivos específicos:',
    ...especificos,
    `- ${preencher('metas mensuráveis de cada objetivo específico')}`,
  ].join('\n')
}

function publico(d: DadosRascunho): string {
  const { perfil: p, oportunidade: o } = d
  const idades = faixaDeIdade(p.idadeMin, p.idadeMax)
  const edital = o.publicoGeral ? 'sem limite de idade' : faixaDeIdade(o.idadeMin, o.idadeMax)
  return [
    `Público atendido: ${vazio(p.publicoDescricao) ? preencher('descrição do público') : p.publicoDescricao.trim()} ${FONTE.perfil}.`,
    `Faixa etária: ${idades ?? preencher('faixa etária')} ${FONTE.perfil}.`,
    p.capacidadeAtendimento !== null
      ? `Capacidade de atendimento: ${p.capacidadeAtendimento} crianças e adolescentes por ano ${FONTE.perfil}.`
      : `Capacidade de atendimento: ${preencher('capacidade de atendimento por ano')}.`,
    `Público previsto no edital: ${edital ?? preencher('público do edital')} ${FONTE.edital}.`,
  ].join('\n')
}

function justificativa(d: DadosRascunho): string {
  const { perfil: p } = d
  const linhas: string[] = []
  const programas = ultimoPorPrograma(d.indicadores)

  if (programas.length === 0) {
    linhas.push(`Resultados de atendimento: ${preencher('números de atendimento por programa')}.`)
  } else {
    linhas.push('Resultados de atendimento por programa (o ano mais recente de cada programa):')
    for (const i of programas) {
      const partes: string[] = []
      partes.push(
        i.criancasAtendidas === null
          ? preencher(`número de crianças atendidas em ${i.programa} em ${i.ano}`)
          : `${i.criancasAtendidas} crianças e adolescentes`,
      )
      if (i.frequenciaMediaPct !== null) partes.push(`frequência média de ${i.frequenciaMediaPct}%`)
      if (i.melhoraDesempenhoEscolarPct !== null) partes.push(`melhora no desempenho escolar de ${i.melhoraDesempenhoEscolarPct}%`)
      linhas.push(`- ${i.programa} em ${i.ano}: ${partes.join(', ')} ${FONTE.indicadores}.`)
    }
    linhas.push(
      p.capacidadeAtendimento !== null
        ? `Os números por programa não se somam, porque a mesma criança pode participar de mais de um programa. A capacidade da organização é de ${p.capacidadeAtendimento} crianças e adolescentes por ano ${FONTE.perfil}.`
        : `Os números por programa não se somam. Capacidade de atendimento: ${preencher('capacidade de atendimento por ano')}.`,
    )
  }

  const aprovados = d.historico.filter((h) => (h.resultado ?? '').toLowerCase() === 'aprovado')
  if (aprovados.length > 0) {
    const anos = aprovados.map((h) => h.ano)
    linhas.push(
      `Histórico: ${aprovados.length} projetos aprovados entre ${Math.min(...anos)} e ${Math.max(...anos)} ${FONTE.historico}.`,
    )
  }

  const comuns = d.oportunidade.areas.filter((a) => a !== 'Geral' && p.areas.includes(a))
  if (comuns.length > 0) linhas.push(`Alinhamento com o edital: a organização atua em ${juntar(comuns)} ${FONTE.perfil}, áreas previstas no edital ${FONTE.edital}.`)
  linhas.push(`${preencher('necessidade que o projeto atende e a situação do território (dado de contexto)')}`)
  return linhas.join('\n')
}

function atividades(d: DadosRascunho): string {
  if (d.atividades.length === 0) {
    return [`Atividades: ${preencher('cadastre as atividades no orçamento')}`, `Entregas: ${preencher('entregas e metas de cada atividade')}`].join('\n')
  }
  return [
    'Atividades:',
    ...d.atividades.map(
      (a, i) =>
        `${i + 1}. ${ou(a.nome, `nome da atividade ${i + 1}`)}: ${vazio(a.descricao) ? preencher(`descrição da atividade ${i + 1}`) : a.descricao.trim()} ${FONTE.orcamento}.`,
    ),
    '',
    `Entregas: ${preencher('entregas e metas de cada atividade')}`,
  ].join('\n')
}

function indicadores(d: DadosRascunho): string {
  const { perfil: p } = d
  const linhas: string[] = []
  linhas.push(`ODS relacionados: ${p.ods.length ? `${juntar(p.ods)} ${FONTE.perfil}` : preencher('ODS relacionados')}.`)
  linhas.push('ECA: crianças são as pessoas de até 11 anos e adolescentes, as de 12 a 17 anos (Lei nº 8.069/1990).')
  const programas = ultimoPorPrograma(d.indicadores).filter((i) => i.frequenciaMediaPct !== null || i.melhoraDesempenhoEscolarPct !== null)
  if (programas.length) {
    linhas.push('Indicadores acompanhados:')
    for (const i of programas) {
      const partes: string[] = []
      if (i.frequenciaMediaPct !== null) partes.push(`frequência média de ${i.frequenciaMediaPct}%`)
      if (i.melhoraDesempenhoEscolarPct !== null) partes.push(`melhora no desempenho escolar de ${i.melhoraDesempenhoEscolarPct}%`)
      linhas.push(`- ${i.programa} em ${i.ano}: ${partes.join(', ')} ${FONTE.indicadores}.`)
    }
  }
  linhas.push(`- ${preencher('metas dos indicadores para este projeto')}`)
  return linhas.join('\n')
}

function orcamento(d: DadosRascunho): string {
  const { oportunidade: o } = d
  if (d.atividades.length === 0) return preencher('monte o orçamento por atividade (nome, descrição e valor)')
  const total = somarOrcamento(d.atividades)
  const linhas = d.atividades.map((a, i) => `- ${ou(a.nome, `nome da atividade ${i + 1}`)}: ${formatarReais(Number(a.valor) || 0)} ${FONTE.orcamento}`)
  linhas.push(`Total: ${formatarReais(total)} ${FONTE.orcamento}`)
  if (o.valorMin !== null || o.valorMax !== null) {
    const faixa =
      o.valorMin !== null && o.valorMax !== null
        ? `${formatarReais(o.valorMin)} a ${formatarReais(o.valorMax)}`
        : o.valorMax !== null
          ? `até ${formatarReais(o.valorMax)}`
          : `a partir de ${formatarReais(o.valorMin as number)}`
    linhas.push(`Faixa de valor do edital: ${faixa} ${FONTE.edital}.`)
  }
  if (o.contrapartidaPct !== null && o.contrapartidaPct > 0) {
    linhas.push(`Contrapartida exigida: ${o.contrapartidaPct}% = ${formatarReais((total * o.contrapartidaPct) / 100)} ${FONTE.edital}.`)
  }
  return linhas.join('\n')
}

function cronograma(d: DadosRascunho): string {
  const { oportunidade: o } = d
  const prazo =
    o.prazo.tipo === 'data'
      ? `Prazo de inscrição: ${formatarData(o.prazo.data)} ${FONTE.edital}.`
      : o.prazo.tipo === 'sempre_aberta'
        ? `Inscrições sempre abertas ${FONTE.edital}.`
        : `Prazo de inscrição: ${preencher('prazo informado na fonte do edital')}.`
  return [prazo, `Período de execução e etapas de cada atividade: ${preencher('datas de início e fim e etapas')}`].join('\n')
}

function evidencias(d: DadosRascunho): string {
  const itens = gerarChecklist(d.atividades.map((a) => a.nome.trim()).filter(Boolean))
  return ['Para a prestação de contas, guardar:', ...itens.map((i) => `- ${i.descricao}`)].join('\n')
}

const GERADORES: Record<SecaoId, (d: DadosRascunho) => string> = {
  carta,
  objetivos,
  publico,
  justificativa,
  atividades,
  indicadores,
  orcamento,
  cronograma,
  evidencias,
}

export function gerarSecao(id: SecaoId, dados: DadosRascunho): string {
  return GERADORES[id](dados)
}

export function gerarRascunho(dados: DadosRascunho): Rascunho {
  const secoes = {} as Record<SecaoId, string>
  for (const { id } of SECOES) secoes[id] = gerarSecao(id, dados)
  return { secoes, semIA: true, aviso: AVISO_SEM_IA }
}

// Gera de novo UMA seção, sem tocar nas outras (nem nas edições da usuária).
export function regerarSecao(rascunho: Rascunho, id: SecaoId, dados: DadosRascunho): Rascunho {
  return { ...rascunho, secoes: { ...rascunho.secoes, [id]: gerarSecao(id, dados) } }
}

// ---------- [PREENCHER] ----------

export function listarPreencher(texto: string): string[] {
  return [...texto.matchAll(/\[PREENCHER:?\s*([^\]]*)\]/g)].map((m) => m[1].trim())
}

export const temPreencher = (texto: string) => /\[PREENCHER/.test(texto)

export function textoCompleto(rascunho: Rascunho): string {
  return SECOES.map(({ id, titulo }) => `${titulo.toUpperCase()}\n${rascunho.secoes[id]}`).join('\n\n')
}

// ---------- Quando não dá para gerar ----------

export function bloqueioDoRascunho(analise: Analise): string | null {
  const prazo = analise.regras.find((r) => r.regra === 'R-01')
  return prazo?.resultado === 'nao_atende' ? 'O prazo desta oportunidade já encerrou, então não dá para gerar o rascunho.' : null
}
