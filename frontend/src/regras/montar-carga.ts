// Monta, a partir dos CSVs do desafio, as linhas que a carga grava no banco. Função pura: não acessa
// banco nem arquivo, então dá para testar tudo sem Supabase. Só dados sintéticos.

import { gerarChecklist } from './evidencias.ts'
import {
  agruparDuplicatas,
  normalizarDocumentos,
  normalizarOportunidade,
  normalizarPerfil,
  type LinhaBruta,
} from './normalizacao.ts'
import { STATUS_PROPOSTA, type StatusProposta } from './status.ts'
import { normalizar } from './utils.ts'

export interface EntradaCarga {
  perfil: LinhaBruta[]
  documentos: LinhaBruta[]
  oportunidades: LinhaBruta[]
  propostas: LinhaBruta[]
  historico: LinhaBruta[]
  indicadores: LinhaBruta[]
}

export interface OpcoesCarga {
  organizacaoId: string
  usuarioId: string
  novoId?: () => string
}

type Linha = Record<string, unknown>

export interface Carga {
  organizacoes: Linha[]
  membros: Linha[]
  perfil_osc: Linha[]
  documentos: Linha[]
  oportunidades: Linha[] // principais primeiro, duplicatas por último
  propostas: Linha[]
  evidencias: Linha[]
  historico_projetos: Linha[]
  indicadores_atendimento: Linha[]
  avisos_config: Linha[]
  avisos: string[] // o que foi ignorado ou ajustado, para o script mostrar
}

const STATUS_CONHECIDOS: Record<string, StatusProposta> = {
  ideia: 'Ideia',
  'em preparacao': 'Em preparação',
  'pronta para envio': 'Pronta para envio',
  submetida: 'Submetida',
  enviada: 'Submetida',
  'aprovada - em execucao': 'Aprovada - em execução',
  aprovada: 'Aprovada - em execução',
  reprovada: 'Reprovada',
  recusada: 'Reprovada',
  concluida: 'Concluída',
  arquivada: 'Arquivada',
}
const STATUS_FINAIS: StatusProposta[] = ['Reprovada', 'Concluída', 'Arquivada']

const vazioParaNulo = (v: string | undefined): string | null => {
  const t = (v ?? '').trim()
  return t === '' ? null : t
}
const numeroOuNulo = (v: string | undefined): number | null => {
  const t = vazioParaNulo(v)
  if (t === null) return null
  const n = Number(t)
  return Number.isFinite(n) ? n : null
}
const dataOuNulo = (v: string | undefined): string | null => {
  const t = vazioParaNulo(v)
  return t !== null && /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : null
}

export function montarCarga(entrada: EntradaCarga, opcoes: OpcoesCarga): Carga {
  const novoId = opcoes.novoId ?? (() => crypto.randomUUID())
  const org = opcoes.organizacaoId
  const avisos: string[] = []

  // ----- Perfil -----
  const perfil = normalizarPerfil(entrada.perfil)
  const campos: Record<string, string> = {}
  for (const l of entrada.perfil) campos[(l.campo ?? '').trim()] = (l.valor ?? '').trim()
  const capacidade = (campos.capacidade_atendimento ?? '').match(/\d+/)
  const perfilLinha = {
    organizacao_id: org,
    nome: perfil.nome,
    natureza_juridica: vazioParaNulo(campos.natureza_juridica),
    publico_descricao: vazioParaNulo(campos.publico),
    cidade: perfil.cidade,
    uf: perfil.uf,
    regiao: perfil.regiao,
    ano_fundacao: perfil.anoFundacao,
    idade_min: perfil.idadeMin,
    idade_max: perfil.idadeMax,
    areas: perfil.areas,
    ods: (campos.ods_relacionados ?? '').split(';').map((o) => o.trim()).filter(Boolean),
    registro_cmdca: perfil.registroCmdca,
    orcamento_anual: perfil.orcamentoAnual,
    capacidade_atendimento: capacidade ? Number(capacidade[0]) : null,
    equipe: vazioParaNulo(campos.equipe),
    tempo_captacao: vazioParaNulo(campos.tempo_disponivel_para_captacao),
  }

  // ----- Documentos (a situação fica como veio; as regras normalizam ao ler) -----
  const documentosNormalizados = normalizarDocumentos(entrada.documentos)
  const documentos = entrada.documentos.map((l, i) => ({
    id: novoId(),
    organizacao_id: org,
    chave: documentosNormalizados[i].chave,
    nome: documentosNormalizados[i].nome,
    emissor: vazioParaNulo(l.emissor),
    situacao: (l.situacao ?? '').trim(),
    valido_ate: dataOuNulo(l.valido_ate),
  }))

  // ----- Oportunidades -----
  const todas = entrada.oportunidades.map(normalizarOportunidade)
  const { duplicatas } = agruparDuplicatas(todas)
  const principalDe = new Map<string, string>() // código da duplicata -> código do principal
  for (const [principal, lista] of Object.entries(duplicatas)) for (const d of lista) principalDe.set(d.id, principal)
  const idPorCodigo = new Map(todas.map((o) => [o.id, novoId()]))

  // Propostas e status.
  const propostasBrutas = entrada.propostas.map((l) => {
    const bruto = (l.status ?? '').trim()
    const status = STATUS_CONHECIDOS[normalizar(bruto)]
    if (!status) avisos.push(`Proposta ${l.id}: status "${bruto}" não é conhecido; ficou como "Ideia".`)
    return { l, status: status ?? ('Ideia' as StatusProposta) }
  })
  const comPropostaAtiva = new Set(
    propostasBrutas.filter((p) => !STATUS_FINAIS.includes(p.status)).map((p) => (p.l.oportunidade_id ?? '').trim()),
  )

  const linhasOportunidades = todas.map((o) => {
    const link = o.linkFonte
    if (link && !/^https?:\/\//i.test(link)) avisos.push(`${o.id}: link da fonte ignorado (precisa começar com http:// ou https://).`)
    const a = o.abrangencia
    const principal = principalDe.get(o.id)
    return {
      id: idPorCodigo.get(o.id),
      organizacao_id: org,
      codigo: o.id,
      nome: o.nome,
      financiador: o.financiador || null,
      tipo: o.tipo || null,
      campanha_propria: o.campanhaPropria,
      areas: o.areas,
      publico_geral: o.publicoGeral,
      idade_min: o.idadeMin,
      idade_max: o.idadeMax,
      abrangencia_nivel: a.nivel,
      abrangencia_valor: 'valor' in a ? a.valor : null,
      valor_min: o.valorMin,
      valor_max: o.valorMax,
      prazo_tipo: o.prazo.tipo,
      prazo_data: o.prazo.tipo === 'data' ? o.prazo.data : null,
      requisitos: o.requisitos,
      documentos_exigidos: o.documentosExigidos,
      contrapartida_pct: o.contrapartidaPct,
      link_fonte: link && /^https?:\/\//i.test(link) ? link : null,
      campos_preenchidos: o.camposPreenchidos,
      duplicata_de: principal ? idPorCodigo.get(principal) : null,
      acompanhando: comPropostaAtiva.has(o.id),
    }
  })
  // Principais primeiro: a duplicata referencia o principal.
  linhasOportunidades.sort((x, y) => Number(x.duplicata_de !== null) - Number(y.duplicata_de !== null))

  // ----- Propostas -----
  const propostas = propostasBrutas.map(({ l, status }) => {
    const codigoOp = (l.oportunidade_id ?? '').trim()
    return {
      id: novoId(),
      organizacao_id: org,
      codigo: (l.id ?? '').trim(),
      oportunidade_id: idPorCodigo.get(codigoOp) ?? null, // "(projeto 2025)" e vazio não são oportunidades
      titulo: (l.titulo_proposta ?? '').trim(),
      status,
      responsavel: vazioParaNulo(l.responsavel),
      observacao: vazioParaNulo(l.observacao),
      data_submissao: dataOuNulo(l.data_submissao),
      resultado_previsto_em: dataOuNulo(l.resultado_previsto_em),
      prazo_prestacao_contas: dataOuNulo(l.prazo_prestacao_contas),
    }
  })

  // ----- Evidências: em execução = checklist por fazer; concluída = tudo coletado -----
  const evidencias = propostas
    .filter((p) => p.status === 'Aprovada - em execução' || p.status === 'Concluída')
    .flatMap((p) =>
      gerarChecklist([]).map((item) => ({
        id: novoId(),
        organizacao_id: org,
        proposta_id: p.id,
        chave: item.id,
        escopo: item.escopo,
        atividade: item.atividade,
        descricao: item.descricao,
        obrigatorio: item.obrigatorio,
        coletado: p.status === 'Concluída',
        observacao: '',
      })),
    )

  // ----- Histórico e indicadores (vazio = "sem dado", nunca zero) -----
  const historico_projetos = entrada.historico.map((l) => ({
    id: novoId(),
    organizacao_id: org,
    ano: Number(l.ano),
    projeto: (l.projeto ?? '').trim(),
    financiador: vazioParaNulo(l.financiador),
    valor_brl: numeroOuNulo(l.valor_brl),
    resultado: vazioParaNulo(l.resultado),
    criancas_atendidas: numeroOuNulo(l.criancas_atendidas),
    observacao: vazioParaNulo(l.observacao),
  }))
  const indicadores_atendimento = entrada.indicadores.map((l) => ({
    id: novoId(),
    organizacao_id: org,
    ano: Number(l.ano),
    programa: (l.programa ?? '').trim(),
    criancas_atendidas: numeroOuNulo(l.criancas_atendidas),
    frequencia_media_pct: numeroOuNulo(l.frequencia_media_pct),
    melhora_desempenho_escolar_pct: numeroOuNulo(l.melhora_desempenho_escolar_pct),
  }))

  // Garante que nenhum status gerado fugiu da lista da RN-09.
  for (const p of propostas) if (!STATUS_PROPOSTA.includes(p.status)) throw new Error(`Status inválido: ${p.status}`)

  return {
    organizacoes: [{ id: org, nome: perfil.nome }],
    membros: [{ usuario_id: opcoes.usuarioId, organizacao_id: org, papel: 'coordenacao' }],
    perfil_osc: [perfilLinha],
    documentos,
    oportunidades: linhasOportunidades,
    propostas,
    evidencias,
    historico_projetos,
    indicadores_atendimento,
    avisos_config: [{ usuario_id: opcoes.usuarioId, organizacao_id: org }],
    avisos,
  }
}

// Ordem de gravação (respeita as chaves estrangeiras) e ordem inversa de limpeza.
export const ORDEM_DE_CARGA: (keyof Omit<Carga, 'avisos'>)[] = [
  'organizacoes',
  'membros',
  'perfil_osc',
  'documentos',
  'oportunidades',
  'propostas',
  'evidencias',
  'historico_projetos',
  'indicadores_atendimento',
  'avisos_config',
]
