// Linhas do banco (snake_case) -> tipos do módulo de regras. As funções usam as MESMAS regras da tela.

import type { Abrangencia, Documento, Oportunidade, PerfilOsc, Prazo } from '../../../frontend/src/regras/tipos.ts'
import type { IndicadorAtendimento, ProjetoAnterior } from '../../../frontend/src/regras/normalizacao.ts'
import type { ItemEvidencia } from '../../../frontend/src/regras/evidencias.ts'
import type { Atividade } from '../../../frontend/src/regras/orcamento.ts'
import { normalizar } from '../../../frontend/src/regras/utils.ts'

const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

export interface LinhaOportunidade {
  id: string
  nome: string
  financiador: string | null
  tipo: string | null
  campanha_propria: boolean
  areas: string[] | null
  publico_geral: boolean
  idade_min: number | string | null
  idade_max: number | string | null
  abrangencia_nivel: string
  abrangencia_valor: string | null
  valor_min: number | string | null
  valor_max: number | string | null
  prazo_tipo: string
  prazo_data: string | null
  requisitos: string
  documentos_exigidos: string
  contrapartida_pct: number | string | null
  link_fonte: string | null
  campos_preenchidos: number
}

export interface LinhaPerfil {
  nome: string
  natureza_juridica: string | null
  publico_descricao: string | null
  cidade: string
  uf: string
  regiao: string
  ano_fundacao: number
  idade_min: number
  idade_max: number
  areas: string[] | null
  ods: string[] | null
  registro_cmdca: boolean
  orcamento_anual: number | string | null
  capacidade_atendimento: number | null
  usar_ia?: boolean // interruptor "Usar IA" (RNF-09); só false desliga
}

export interface LinhaDocumento {
  chave: string | null
  nome: string
  situacao: string
  valido_ate: string | null
}

export interface LinhaAtividade {
  nome: string
  descricao: string
  valor: number | string
}

export interface LinhaEvidencia {
  chave: string
  escopo: string
  atividade: string | null
  descricao: string
  obrigatorio: boolean
  coletado: boolean
  observacao: string
}

export function prazoDe(l: Pick<LinhaOportunidade, 'prazo_tipo' | 'prazo_data'>): Prazo {
  if (l.prazo_tipo === 'data' && l.prazo_data) return { tipo: 'data', data: l.prazo_data }
  if (l.prazo_tipo === 'sempre_aberta') return { tipo: 'sempre_aberta' }
  return { tipo: 'nao_informado' }
}

function abrangenciaDe(l: LinhaOportunidade): Abrangencia {
  const valor = l.abrangencia_valor ?? ''
  switch (l.abrangencia_nivel) {
    case 'municipio':
    case 'estado':
    case 'regiao':
      return { nivel: l.abrangencia_nivel, valor }
    case 'nacional':
      return { nivel: 'nacional' }
    case 'online':
      return { nivel: 'online' }
    default:
      return { nivel: 'nao_informada' }
  }
}

export function oportunidadeDe(l: LinhaOportunidade): Oportunidade {
  return {
    id: l.id,
    nome: l.nome,
    financiador: l.financiador ?? '',
    tipo: l.tipo ?? '',
    campanhaPropria: l.campanha_propria,
    areas: l.areas ?? [],
    publicoGeral: l.publico_geral,
    idadeMin: num(l.idade_min),
    idadeMax: num(l.idade_max),
    abrangencia: abrangenciaDe(l),
    valorMin: num(l.valor_min),
    valorMax: num(l.valor_max),
    prazo: prazoDe(l),
    requisitos: l.requisitos,
    documentosExigidos: l.documentos_exigidos,
    contrapartidaPct: num(l.contrapartida_pct),
    linkFonte: l.link_fonte ?? '',
    camposPreenchidos: l.campos_preenchidos,
  }
}

export function perfilDe(l: LinhaPerfil): PerfilOsc {
  return {
    nome: l.nome,
    cidade: l.cidade,
    uf: l.uf,
    regiao: l.regiao,
    anoFundacao: l.ano_fundacao,
    idadeMin: l.idade_min,
    idadeMax: l.idade_max,
    areas: l.areas ?? [],
    registroCmdca: l.registro_cmdca,
    orcamentoAnual: num(l.orcamento_anual),
    naturezaJuridica: l.natureza_juridica ?? '',
    publicoDescricao: l.publico_descricao ?? '',
    ods: l.ods ?? [],
    capacidadeAtendimento: l.capacidade_atendimento,
  }
}

export function documentoDe(l: LinhaDocumento): Documento {
  return {
    chave: (l.chave as Documento['chave']) ?? null,
    nome: l.nome,
    situacao: normalizar(l.situacao), // as regras comparam a situação já normalizada
    validoAte: l.valido_ate,
  }
}

export const atividadeDe = (l: LinhaAtividade): Atividade => ({
  nome: l.nome,
  descricao: l.descricao,
  valor: Number(l.valor),
})

export const evidenciaDe = (l: LinhaEvidencia): ItemEvidencia => ({
  id: l.chave,
  escopo: l.escopo === 'atividade' ? 'atividade' : 'geral',
  atividade: l.atividade,
  descricao: l.descricao,
  obrigatorio: l.obrigatorio,
  coletado: l.coletado,
  observacao: l.observacao,
})

export interface LinhaIndicador {
  ano: number
  programa: string
  criancas_atendidas: number | null
  frequencia_media_pct: number | string | null
  melhora_desempenho_escolar_pct: number | string | null
}

export interface LinhaHistorico {
  ano: number
  projeto: string
  financiador: string | null
  valor_brl: number | string | null
  resultado: string | null
  criancas_atendidas: number | null
}

// Vazio no banco vira null ("sem dado"), nunca zero.
export const indicadorDe = (l: LinhaIndicador): IndicadorAtendimento => ({
  ano: l.ano,
  programa: l.programa,
  criancasAtendidas: num(l.criancas_atendidas),
  frequenciaMediaPct: num(l.frequencia_media_pct),
  melhoraDesempenhoEscolarPct: num(l.melhora_desempenho_escolar_pct),
})

export const projetoDe = (l: LinhaHistorico): ProjetoAnterior => ({
  ano: l.ano,
  projeto: l.projeto,
  financiador: l.financiador,
  valorBrl: num(l.valor_brl),
  resultado: l.resultado,
  criancasAtendidas: num(l.criancas_atendidas),
})
