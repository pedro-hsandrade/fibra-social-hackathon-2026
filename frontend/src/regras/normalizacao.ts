// RN-01: transforma o texto dos CSVs (ou do formulário) em campos estruturados.

import { AREAS, AREAS_APELIDOS, FAIXAS_LEGAIS, NOMES_DOCUMENTOS, REGIOES } from './config.ts'
import type { Abrangencia, Documento, Oportunidade, PerfilOsc, Prazo } from './tipos.ts'
import { normalizar } from './utils.ts'

export type LinhaBruta = Record<string, string>

export function parsePrazo(texto: string): Prazo {
  const t = (texto ?? '').trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return { tipo: 'data', data: t }
  if (normalizar(t).includes('fluxo continuo')) return { tipo: 'sempre_aberta' }
  return { tipo: 'nao_informado' }
}

export interface FaixaEtaria {
  geral: boolean
  min: number | null
  max: number | null
}

export function parsePublico(texto: string): FaixaEtaria {
  const n = normalizar(texto ?? '')
  if (!n) return { geral: false, min: null, max: null }
  if (n === 'geral') return { geral: true, min: null, max: null }

  // Números explícitos têm prioridade ("de 7 a 14 anos").
  const intervalo = n.match(/(\d+)\s*a\s*(\d+)/)
  if (intervalo) return { geral: false, min: Number(intervalo[1]), max: Number(intervalo[2]) }
  const apartir = n.match(/a partir de (\d+)/)
  if (apartir) return { geral: false, min: Number(apartir[1]), max: 120 }

  // Sem números: valem as definições legais; combinações viram a união das faixas.
  const achadas = FAIXAS_LEGAIS.filter((f) => n.includes(f.palavra))
  if (achadas.length === 0) return { geral: false, min: null, max: null }
  return {
    geral: false,
    min: Math.min(...achadas.map((f) => f.min)),
    max: Math.max(...achadas.map((f) => f.max)),
  }
}

export function parseAreas(texto: string): string[] {
  const resultado: string[] = []
  for (const parte of (texto ?? '').split(';')) {
    const n = normalizar(parte)
    if (!n) continue
    const area = AREAS_APELIDOS[n] ?? AREAS.find((a) => normalizar(a) === n)
    if (area && !resultado.includes(area)) resultado.push(area)
  }
  return resultado
}

export function parseAbrangencia(texto: string): Abrangencia {
  const n = normalizar(texto ?? '')
  if (!n) return { nivel: 'nao_informada' }
  if (n === 'nacional') return { nivel: 'nacional' }
  if (n === 'online') return { nivel: 'online' }
  const resto = (prefixo: string) => normalizar(n.slice(prefixo.length).replace(/^\s*-\s*/, ''))
  if (n.startsWith('municipal')) return { nivel: 'municipio', valor: resto('municipal') }
  if (n.startsWith('estadual')) return { nivel: 'estado', valor: resto('estadual') }
  const semRegiao = n.replace(/^regiao\s+/, '')
  if (REGIOES.includes(semRegiao)) return { nivel: 'regiao', valor: semRegiao }
  return { nivel: 'municipio', valor: n }
}

export function parseContrapartida(texto: string): number | null {
  const n = normalizar(texto ?? '')
  const pct = n.match(/(\d+)\s*%/)
  if (pct) return Number(pct[1])
  if (n.startsWith('nao')) return 0
  return null
}

function parseNumero(texto: string): number | null {
  const t = (texto ?? '').trim()
  if (t === '') return null
  const n = Number(t)
  return Number.isFinite(n) ? n : null
}

export function normalizarOportunidade(linha: LinhaBruta): Oportunidade {
  const publico = parsePublico(linha.publico_alvo)
  return {
    id: (linha.id ?? '').trim(),
    nome: (linha.nome ?? '').trim(),
    financiador: (linha.financiador ?? '').trim(),
    tipo: (linha.tipo ?? '').trim(),
    campanhaPropria: normalizar(linha.tipo ?? '') === 'pessoa fisica',
    areas: parseAreas(linha.area_tematica),
    publicoGeral: publico.geral,
    idadeMin: publico.min,
    idadeMax: publico.max,
    abrangencia: parseAbrangencia(linha.abrangencia),
    valorMin: parseNumero(linha.valor_min_brl),
    valorMax: parseNumero(linha.valor_max_brl),
    prazo: parsePrazo(linha.prazo_inscricao),
    requisitos: (linha.requisitos ?? '').trim(),
    documentosExigidos: (linha.documentos_exigidos ?? '').trim(),
    contrapartidaPct: parseContrapartida(linha.contrapartida),
    linkFonte: (linha.link_fonte ?? '').trim(),
    camposPreenchidos: Object.values(linha).filter((v) => (v ?? '').trim() !== '').length,
  }
}

// Perfil vem do CSV "campo,valor".
export function normalizarPerfil(linhas: LinhaBruta[]): PerfilOsc {
  const campos: Record<string, string> = {}
  for (const l of linhas) campos[(l.campo ?? '').trim()] = (l.valor ?? '').trim()
  const [cidade = '', uf = ''] = (campos.cidade_uf ?? '').split('/')
  const publico = parsePublico(campos.publico)
  return {
    nome: campos.nome ?? '',
    cidade: cidade.trim(),
    uf: uf.trim(),
    regiao: campos.regiao ?? '',
    anoFundacao: Number(campos.ano_fundacao),
    idadeMin: publico.min ?? 6,
    idadeMax: publico.max ?? 17,
    areas: parseAreas(campos.areas_atuacao),
    registroCmdca: normalizar(campos.registro_cmdca ?? '') === 'sim',
    orcamentoAnual: parseNumero(campos.orcamento_anual_aprox_brl),
    naturezaJuridica: campos.natureza_juridica ?? '',
    publicoDescricao: campos.publico ?? '',
    ods: (campos.ods_relacionados ?? '').split(';').map((o) => o.trim()).filter(Boolean),
    capacidadeAtendimento: parseNumero((campos.capacidade_atendimento ?? '').match(/\d+/)?.[0] ?? ''),
  }
}

export function normalizarDocumentos(linhas: LinhaBruta[]): Documento[] {
  return linhas.map((l) => {
    const nome = (l.documento ?? '').trim()
    const n = normalizar(nome)
    const achado = NOMES_DOCUMENTOS.find((d) => n.includes(d.palavra))
    const validade = (l.valido_ate ?? '').trim()
    return {
      chave: achado ? achado.chave : null,
      nome,
      situacao: normalizar(l.situacao ?? ''),
      validoAte: validade === '' ? null : validade,
    }
  })
}

// Duplicatas: mesmo nome + financiador (normalizados). Fica como principal a que tem
// mais campos preenchidos (empate: menor ID). Nada é apagado.
export function agruparDuplicatas(oportunidades: Oportunidade[]): {
  principais: Oportunidade[]
  duplicatas: Record<string, Oportunidade[]>
} {
  const grupos = new Map<string, Oportunidade[]>()
  const principais: Oportunidade[] = []
  for (const op of oportunidades) {
    if (op.campanhaPropria) {
      principais.push(op)
      continue
    }
    const chave = `${normalizar(op.nome)}|${normalizar(op.financiador)}`
    grupos.set(chave, [...(grupos.get(chave) ?? []), op])
  }
  const duplicatas: Record<string, Oportunidade[]> = {}
  for (const grupo of grupos.values()) {
    const ordenado = [...grupo].sort(
      (a, b) => b.camposPreenchidos - a.camposPreenchidos || a.id.localeCompare(b.id),
    )
    const [principal, ...resto] = ordenado
    principais.push(principal)
    if (resto.length > 0) duplicatas[principal.id] = resto
  }
  principais.sort((a, b) => a.id.localeCompare(b.id))
  return { principais, duplicatas }
}

// Indicadores e histórico: vazio = "sem dado" (null), nunca zero.
export interface IndicadorAtendimento {
  ano: number
  programa: string
  criancasAtendidas: number | null
  frequenciaMediaPct: number | null
  melhoraDesempenhoEscolarPct: number | null
}

export interface ProjetoAnterior {
  ano: number
  projeto: string
  financiador: string | null
  valorBrl: number | null
  resultado: string | null
  criancasAtendidas: number | null
}

const textoOuNulo = (v: string | undefined) => ((v ?? '').trim() === '' ? null : (v as string).trim())

export function normalizarIndicadores(linhas: LinhaBruta[]): IndicadorAtendimento[] {
  return linhas.map((l) => ({
    ano: Number(l.ano),
    programa: (l.programa ?? '').trim(),
    criancasAtendidas: parseNumero(l.criancas_atendidas),
    frequenciaMediaPct: parseNumero(l.frequencia_media_pct),
    melhoraDesempenhoEscolarPct: parseNumero(l.melhora_desempenho_escolar_pct),
  }))
}

export function normalizarHistorico(linhas: LinhaBruta[]): ProjetoAnterior[] {
  return linhas.map((l) => ({
    ano: Number(l.ano),
    projeto: (l.projeto ?? '').trim(),
    financiador: textoOuNulo(l.financiador),
    valorBrl: parseNumero(l.valor_brl),
    resultado: textoOuNulo(l.resultado),
    criancasAtendidas: parseNumero(l.criancas_atendidas),
  }))
}
