// Painel "Prazos e propostas" (seção 9 da spec). CA-42, CA-45 e CA-38.

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { lerCsv } from './carga.ts'
import { DATA_REFERENCIA } from './config.ts'
import { gerarChecklist } from './evidencias.ts'
import { normalizarDocumentos, normalizarOportunidade } from './normalizacao.ts'
import {
  MENSAGEM_TUDO_EM_DIA,
  montarPainel,
  type EntradaPainel,
  type OportunidadePainel,
  type PropostaPainel,
} from './painel.ts'
import type { Documento } from './tipos.ts'

const HOJE = DATA_REFERENCIA // 2026-12-12
const csv = (nome: string) => lerCsv(readFileSync(fileURLToPath(new URL(`../../../data/${nome}`, import.meta.url)), 'utf-8'))

const documentos = normalizarDocumentos(csv('certidoes_documentos.csv'))
const oportunidades: OportunidadePainel[] = csv('oportunidades_financiamento.csv')
  .map(normalizarOportunidade)
  .map((o) => ({ id: o.id, nome: o.nome, prazo: o.prazo, acompanhando: false }))
const propostas: PropostaPainel[] = csv('propostas_acompanhamento.csv').map((l) => ({
  codigo: l.id,
  titulo: l.titulo_proposta,
  status: l.status,
  oportunidadeId: /^OP\d+$/.test(l.oportunidade_id ?? '') ? l.oportunidade_id : null, // "(projeto 2025)" não é oportunidade
  responsavel: (l.responsavel ?? '').trim() || null,
  prazoPrestacaoContas: (l.prazo_prestacao_contas ?? '').trim() || null,
  dataEntregaPrestacao: null,
}))
const roteiroP03 = gerarChecklist(['Reforço escolar', 'Oficinas de música'])

const entrada = (extra: Partial<EntradaPainel> = {}): EntradaPainel => ({ documentos, oportunidades, propostas, evidencias: { P03: roteiroP03 }, ...extra })
const titulos = (e: EntradaPainel, hoje = HOJE) => montarPainel(e, hoje).itens.map((i) => `${i.selo} ${i.titulo}`)

describe('CA-42: painel de 12/12/2026 com os dados do desafio', () => {
  it('mostra, nesta ordem, a Estadual vencida, o FGTS, a prestação da P03 e o aviso da P02', () => {
    expect(titulos(entrada())).toEqual([
      '🔴 Certidão Estadual vencida desde 30/11',
      '🟡 Certidão do FGTS vence em 8 dias (20/12)',
      '🟡 Prestação de contas P03 vence em 19 dias (31/12)',
      '📌 P02: definir oportunidade / responsável',
    ])
  })

  it('a inscrição da OP01 (20/01/2027, faltam 39 dias) não aparece, mesmo com a P01 ativa', () => {
    const painel = montarPainel(entrada(), HOJE)
    expect(painel.itens.some((i) => i.tipo === 'inscricao')).toBe(false)
  })

  it('a prestação da P03 traz o roteiro de evidências e um botão para vê-lo', () => {
    const p03 = montarPainel(entrada(), HOJE).itens.find((i) => i.id === 'P03')!
    expect(p03.roteiro).toEqual(roteiroP03)
    expect(p03.evidenciasFaltando).toBeGreaterThan(0)
    expect(p03.acao).toMatchObject({ tipo: 'ver_evidencias' })
    expect(p03.telegram[0]).toBe('🟡 Prestação de contas P03 vence em 19 dias (31/12)')
  })

  it('cada item tem um botão de ação', () => {
    const acoes = montarPainel(entrada(), HOJE).itens.map((i) => i.acao.tipo)
    expect(acoes).toEqual(['atualizar_documento', 'atualizar_documento', 'ver_evidencias', 'definir_proposta'])
  })

  it('P03 e P04 (projetos antigos, sem oportunidade) não viram aviso de "definir"', () => {
    const avisos = montarPainel(entrada(), HOJE).itens.filter((i) => i.tipo === 'proposta')
    expect(avisos.map((i) => i.id)).toEqual(['P02'])
  })

  it('o Balanço pendente e os documentos longe do vencimento ficam de fora', () => {
    const t = titulos(entrada()).join('\n')
    expect(t).not.toContain('Balanço')
    expect(t).not.toContain('Federal')
    expect(t).not.toContain('Municipal')
  })
})

describe('CA-45 e a regra de "acompanhar"', () => {
  const op14 = oportunidades.find((o) => o.id === 'OP14')!

  it('a OP14 (faltam 3 dias) sem "Acompanhar" e sem proposta não entra no painel', () => {
    expect(titulos(entrada()).join('\n')).not.toContain(op14.nome)
  })

  it('CA-56: acompanhando a OP14, a inscrição entra como 🟠 (até 7 dias)', () => {
    const e = entrada({ oportunidades: oportunidades.map((o) => (o.id === 'OP14' ? { ...o, acompanhando: true } : o)) })
    const item = montarPainel(e, HOJE).itens.find((i) => i.id === 'OP14')!
    expect(item.faixa).toBe('ate_7_dias')
    expect(item.titulo).toBe(`Inscrição no edital "${op14.nome}" vence em 3 dias (15/12)`)
    expect(montarPainel(e, HOJE).itens[0].id).toBe('estadual') // 🔴 continua na frente
  })

  it('uma proposta ativa para a oportunidade também a coloca no painel, sem precisar de "Acompanhar"', () => {
    const comProposta: PropostaPainel = { codigo: 'P09', titulo: 'x', status: 'Em preparação', oportunidadeId: 'OP14', responsavel: 'Coordenação', prazoPrestacaoContas: null, dataEntregaPrestacao: null }
    const item = montarPainel(entrada({ propostas: [...propostas, comProposta] }), HOJE).itens.find((i) => i.id === 'OP14')
    expect(item?.faixa).toBe('ate_7_dias')
  })

  it('inscrição já feita (proposta Submetida) não gera aviso de prazo', () => {
    const feita: PropostaPainel = { codigo: 'P09', titulo: 'x', status: 'Submetida', oportunidadeId: 'OP14', responsavel: 'Coordenação', prazoPrestacaoContas: null, dataEntregaPrestacao: null }
    const e = entrada({ propostas: [...propostas, feita], oportunidades: oportunidades.map((o) => (o.id === 'OP14' ? { ...o, acompanhando: true } : o)) })
    expect(montarPainel(e, HOJE).itens.some((i) => i.id === 'OP14')).toBe(false)
  })

  it('prazo já passado não vira item de inscrição', () => {
    const e = entrada({ oportunidades: oportunidades.map((o) => (o.id === 'OP03' ? { ...o, acompanhando: true } : o)) })
    expect(montarPainel(e, HOJE).itens.some((i) => i.id === 'OP03')).toBe(false)
  })

  it('"sempre aberta" e prazo não informado nunca entram', () => {
    const e = entrada({ oportunidades: oportunidades.map((o) => ({ ...o, acompanhando: true })) })
    const ids = montarPainel(e, HOJE).itens.filter((i) => i.tipo === 'inscricao').map((i) => i.id)
    expect(ids).not.toContain('OP18')
    expect(ids).not.toContain('OP10')
  })
})

describe('CA-38: proposta sem oportunidade ou responsável', () => {
  const nova = (extra: Partial<PropostaPainel>): PropostaPainel => ({ codigo: 'P10', titulo: 'x', status: 'Ideia', oportunidadeId: 'OP01', responsavel: 'Coordenação', prazoPrestacaoContas: null, dataEntregaPrestacao: null, ...extra })
  const soAvisos = (p: PropostaPainel) => titulos({ documentos: [], oportunidades: [], propostas: [p] })

  it('só a oportunidade, só o responsável, ou os dois', () => {
    expect(soAvisos(nova({ oportunidadeId: null }))).toEqual(['📌 P10: definir oportunidade'])
    expect(soAvisos(nova({ responsavel: '  ' }))).toEqual(['📌 P10: definir responsável'])
    expect(soAvisos(nova({ oportunidadeId: null, responsavel: null }))).toEqual(['📌 P10: definir oportunidade / responsável'])
  })

  it('proposta já enviada, aprovada, concluída ou arquivada não gera esse aviso', () => {
    for (const status of ['Submetida', 'Aprovada - em execução', 'Reprovada', 'Concluída', 'Arquivada']) {
      expect(soAvisos(nova({ status, oportunidadeId: null, responsavel: null }))).toEqual([])
    }
  })
})

describe('ordem e faixas', () => {
  const doc = (chave: Documento['chave'], nome: string, validoAte: string | null, situacao = 'valida'): Documento => ({ chave, nome, situacao, validoAte })
  const so = (docs: Documento[], props: PropostaPainel[] = []) => titulos({ documentos: docs, oportunidades: [], propostas: props })

  it('🔴 atrasado → 🟠 até 7 dias → 🟡 até 30 dias → avisos, cada faixa pela data mais próxima', () => {
    const t = so([
      doc('municipal', 'Municipal', '2027-01-05'), // 24 dias: 🟡
      doc('federal', 'Federal', '2026-12-15'), // 3 dias: 🟠
      doc('estadual', 'Estadual', '2026-12-01', 'vencida'), // 🔴
      doc('fgts', 'FGTS', '2026-12-10', 'vencida'), // 🔴, mais recente
      doc('cmdca', 'CMDCA', '2026-12-19'), // 7 dias: 🟠
    ])
    expect(t).toEqual([
      '🔴 Certidão Estadual vencida desde 01/12',
      '🔴 Certidão do FGTS vencida desde 10/12',
      '🟠 Certidão Federal vence em 3 dias (15/12)',
      '🟠 Registro no CMDCA vence em 7 dias (19/12)',
      '🟡 Certidão Municipal vence em 24 dias (05/01)',
    ])
  })

  it('limites: hoje, amanhã, 30 dias (entra) e 31 dias (não entra)', () => {
    const t = so([doc('federal', 'F', '2026-12-12'), doc('fgts', 'G', '2026-12-13'), doc('municipal', 'M', '2027-01-11'), doc('estadual', 'E', '2027-01-12')])
    expect(t).toEqual([
      '🟠 Certidão Federal vence hoje (12/12)',
      '🟠 Certidão do FGTS vence em 1 dia (13/12)',
      '🟡 Certidão Municipal vence em 30 dias (11/01)',
    ])
  })

  it('documento vencido pela data, mesmo com situação "válida" no cadastro, entra como atrasado', () => {
    expect(so([doc('estadual', 'E', '2026-11-30', 'valida')])).toEqual(['🔴 Certidão Estadual vencida desde 30/11'])
  })

  it('documento vencido sem data aparece como atrasado, sem inventar data', () => {
    expect(so([doc('estadual', 'E', null, 'vencida')])).toEqual(['🔴 Certidão Estadual vencida'])
  })

  it('documento sem chave usa o nome cadastrado, no masculino', () => {
    expect(so([doc(null, 'Estatuto social', '2026-12-01', 'vencido')])).toEqual(['🔴 Estatuto social vencido desde 01/12'])
  })

  it('prestação de contas atrasada entra em 🔴, na frente das demais', () => {
    const p: PropostaPainel = { codigo: 'P07', titulo: 'x', status: 'Aprovada - em execução', oportunidadeId: null, responsavel: 'Coordenação', prazoPrestacaoContas: '2026-12-10', dataEntregaPrestacao: null }
    expect(so([doc('fgts', 'G', '2026-12-20')], [p])).toEqual(['🔴 Prestação de contas P07 está atrasada há 2 dias (10/12)', '🟡 Certidão do FGTS vence em 8 dias (20/12)'])
  })

  it('prestação já entregue, ou ainda longe, não entra', () => {
    const base: PropostaPainel = { codigo: 'P07', titulo: 'x', status: 'Aprovada - em execução', oportunidadeId: null, responsavel: 'Coordenação', prazoPrestacaoContas: '2026-12-20', dataEntregaPrestacao: null }
    expect(so([], [{ ...base, dataEntregaPrestacao: '2026-12-11' }])).toEqual([])
    expect(so([], [{ ...base, prazoPrestacaoContas: '2027-02-01' }])).toEqual([])
  })

  it('prestação sem roteiro carregado não quebra', () => {
    const p: PropostaPainel = { codigo: 'P07', titulo: 'x', status: 'Aprovada - em execução', oportunidadeId: null, responsavel: 'Coordenação', prazoPrestacaoContas: '2026-12-20', dataEntregaPrestacao: null }
    const item = montarPainel({ documentos: [], oportunidades: [], propostas: [p] }, HOJE).itens[0]
    expect(item.roteiro).toBeNull()
    expect(item.evidenciasFaltando).toBeNull()
    expect(item.telegram).toHaveLength(1)
  })

  it('"Tudo em dia por aqui." quando nada exige atenção', () => {
    const painel = montarPainel({ documentos: [doc('federal', 'F', '2027-06-01')], oportunidades: [], propostas: [] }, HOJE)
    expect(painel).toEqual({ itens: [], tudoEmDia: true, mensagemVazia: MENSAGEM_TUDO_EM_DIA })
    expect(montarPainel(entrada(), HOJE).tudoEmDia).toBe(false)
  })

  it('o Telegram leva até 2 linhas, para a função acrescentar o link do item (CA-46: até 3 linhas)', () => {
    for (const i of montarPainel(entrada(), HOJE).itens) expect(i.telegram.length).toBeLessThanOrEqual(2)
  })

  it('não altera os dados recebidos', () => {
    const e = entrada()
    const antes = JSON.stringify(e)
    montarPainel(e, HOJE)
    expect(JSON.stringify(e)).toBe(antes)
  })
})
