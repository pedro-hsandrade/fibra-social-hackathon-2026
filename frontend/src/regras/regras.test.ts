// Testes das regras, derivados da seção 12 (gabarito) e da seção 13 (critérios de aceite) da spec.
// Hoje = 12/12/2026 e os dados são os CSVs sintéticos da pasta data/.

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { lerCsv } from './carga.ts'
import { DATA_REFERENCIA } from './config.ts'
import { analisarOportunidade, extrairExigencias } from './elegibilidade.ts'
import {
  agruparDuplicatas,
  normalizarDocumentos,
  normalizarOportunidade,
  normalizarPerfil,
  parsePrazo,
  parsePublico,
} from './normalizacao.ts'
import { acoesParaDestravar, ordenarRecomendadas, resumoDoDia } from './relatorio.ts'
import { areaDaProposta, sugerirOportunidades } from './sugestoes.ts'
import type { Analise, Oportunidade } from './tipos.ts'

const HOJE = DATA_REFERENCIA

function csv(nome: string) {
  return lerCsv(readFileSync(fileURLToPath(new URL(`../../../data/${nome}`, import.meta.url)), 'utf-8'))
}

const perfil = normalizarPerfil(csv('perfil_osc.csv'))
const documentos = normalizarDocumentos(csv('certidoes_documentos.csv'))
const todas = csv('oportunidades_financiamento.csv').map(normalizarOportunidade)
const { principais, duplicatas } = agruparDuplicatas(todas)
const editais = principais.filter((o) => !o.campanhaPropria)

const op = (id: string) => todas.find((o) => o.id === id) as Oportunidade
const analisesTodas = editais.map((o) => analisarOportunidade(o, perfil, documentos, HOJE))
const analise = (id: string) => analisesTodas.find((a) => a.oportunidadeId === id) as Analise
const textos = (a: Analise) => a.regras.map((r) => r.motivo).join(' | ')

describe('perfil e dados (seção 11)', () => {
  it('lê o perfil da OSC', () => {
    expect(perfil).toMatchObject({ cidade: 'Recife', uf: 'PE', regiao: 'Nordeste', anoFundacao: 2004, idadeMin: 6, idadeMax: 17, registroCmdca: true })
    expect(perfil.areas).toEqual(['Educação', 'Esporte', 'Cultura', 'Assistência'])
  })
})

describe('1. Entrada e normalização (RN-01)', () => {
  it('CA-01: "fluxo contínuo" vira sempre aberta e é aceita', () => {
    expect(parsePrazo('fluxo contínuo')).toEqual({ tipo: 'sempre_aberta' })
    const a = analise('OP18')
    expect(a.selos).toContain('Sempre aberta')
    expect(a.regras.find((r) => r.regra === 'R-01')?.resultado).toBe('atende')
  })

  it('CA-02: prazo vazio dá "não sei" e não quebra', () => {
    const a = analise('OP10')
    expect(a.veredito).toBe('nao_sei')
    expect(textos(a)).toContain('Prazo não informado: confirme na fonte')
  })

  it('CA-03: faixas etárias legais', () => {
    expect(parsePublico('Crianças e adolescentes')).toMatchObject({ min: 0, max: 17 })
    expect(parsePublico('Crianças')).toMatchObject({ min: 0, max: 11 })
    expect(parsePublico('Crianças, adolescentes e jovens')).toMatchObject({ min: 0, max: 29 })
    expect(parsePublico('Pessoas idosas')).toMatchObject({ min: 60 })
    expect(parsePublico('Criancas e adolescentes')).toMatchObject({ min: 0, max: 17 })
  })

  it('CA-04: números explícitos têm prioridade', () => {
    expect(parsePublico('Crianças de 7 a 14 anos')).toMatchObject({ min: 7, max: 14 })
    expect(parsePublico('Jovens de 16 a 24 anos')).toMatchObject({ min: 16, max: 24 })
  })

  it('CA-05: OP01 e OP11 são duplicatas; fica a OP01 e a OP11 é agrupada, não apagada', () => {
    expect(principais.some((o) => o.id === 'OP11')).toBe(false)
    expect(duplicatas.OP01.map((o) => o.id)).toEqual(['OP11'])
    expect(todas.some((o) => o.id === 'OP11')).toBe(true)
  })

  it('CA-06: OP13 é campanha própria, sem veredito e sem Score', () => {
    expect(op('OP13').campanhaPropria).toBe(true)
    expect(editais.some((o) => o.id === 'OP13')).toBe(false)
  })

  it('CA-07: edital novo compatível dá "Atende" e Score 100', () => {
    const novo = normalizarOportunidade({
      id: 'N1', nome: 'Edital novo', financiador: 'X', tipo: 'Edital público', area_tematica: 'Educação',
      publico_alvo: '6 a 14 anos', abrangencia: 'Recife', valor_min_brl: '10000', valor_max_brl: '20000',
      prazo_inscricao: '2027-01-30', requisitos: '', documentos_exigidos: '', contrapartida: 'não', link_fonte: '',
    })
    const a = analisarOportunidade(novo, perfil, documentos, HOJE)
    expect(a.veredito).toBe('atende')
    expect(a.score?.total).toBe(100)
  })

  it('CA-08: edital novo sem público nunca é "Atende"', () => {
    const novo = normalizarOportunidade({
      id: 'N2', nome: 'Sem público', financiador: 'X', tipo: 'Edital público', area_tematica: 'Educação',
      publico_alvo: '', abrangencia: 'Recife', prazo_inscricao: '2027-01-30', contrapartida: 'não',
    })
    const a = analisarOportunidade(novo, perfil, documentos, HOJE)
    expect(a.regras.find((r) => r.regra === 'R-02')?.resultado).toBe('nao_sei')
    expect(a.veredito).not.toBe('atende')
  })
})

describe('2. Elegibilidade (RN-03)', () => {
  it('CA-09: prazo vencido = Não atende, sem Score', () => {
    const a = analise('OP03')
    expect(a.veredito).toBe('nao_atende')
    expect(a.score).toBeNull()
    expect(textos(a)).toContain('Prazo encerrado em 05/12/2026')
  })

  it('CA-10: público e sede incompatíveis = Não atende', () => {
    expect(analise('OP05').veredito).toBe('nao_atende')
    expect(textos(analise('OP05'))).toContain('sem idade em comum com 6 a 17 anos')
    expect(analise('OP07').veredito).toBe('nao_atende')
    expect(textos(analise('OP07'))).toContain('Exige sede em Região Sul')
  })

  it('CA-11: "certidões negativas válidas" viram as 4 certidões + CMDCA', () => {
    const e = extrairExigencias(op('OP01'))
    const docs = e.filter((x) => x.tipo === 'documento').map((x) => (x as { chave: string }).chave)
    expect(docs.sort()).toEqual(['estadual', 'federal', 'fgts', 'municipal'])
    expect(e.some((x) => x.tipo === 'cmdca')).toBe(true)
  })

  it('CA-12: certidão estadual vencida = Depende de ação, com o nome do documento', () => {
    const a = analise('OP16')
    expect(a.veredito).toBe('depende_de_acao')
    expect(textos(a)).toContain('Certidão Estadual: vencida desde 30/11. Renove antes de se inscrever.')
  })

  it('CA-13: FGTS que vence antes do prazo é risco', () => {
    expect(textos(analise('OP01'))).toContain('FGTS: vence em 20/12, antes do prazo. Renove antes de enviar.')
    expect(analise('OP01').veredito).toBe('depende_de_acao')
  })

  it('CA-14: FGTS não afeta a OP02 (fecha em 18/12 e não exige certidões)', () => {
    const a = analise('OP02')
    expect(a.pendencias).toEqual([])
    expect(a.veredito).toBe('atende')
  })

  it('CA-15: balanço pendente + contrapartida de 20%', () => {
    const a = analise('OP15')
    expect(a.veredito).toBe('depende_de_acao')
    expect(textos(a)).toContain('Balanço patrimonial 2025: pendente. Providencie antes de enviar.')
    expect(a.alertas.join(' ')).toContain('Exige contrapartida de 20%')
  })

  it('CA-16: requisito formal que não consta nos dados = "Não sei", nunca "atende"', () => {
    const a = analise('OP14')
    expect(a.veredito).toBe('nao_sei')
    expect(textos(a)).toContain('Requisito formal não comprovado: Registro de agente cultural')
    expect(textos(a)).toContain('Confirme se a OSC tem registro de agente cultural')
    expect(textos(a).toLowerCase()).not.toMatch(/osc (atende|tem o registro)/)
  })

  it('CA-17: "projeto aprovado previamente" = "Não sei"', () => {
    const a = analise('OP04')
    expect(a.veredito).toBe('nao_sei')
    expect(textos(a)).toContain('Projeto aprovado previamente no órgão competente')
    expect(textos(a)).toContain('É preciso ter um projeto aprovado no órgão antes de captar. Confirme se a OSC já tem.')
  })

  it('CA-18: tempo de atuação atendido e requisito descritivo vira "Confirme"', () => {
    const a = analise('OP02')
    expect(textos(a)).toContain('atua há 22 anos e o edital pede 3')
    expect(a.confirme).toContain('projeto de esporte educacional')
    expect(a.veredito).toBe('atende')
  })

  it('CA-19: renovar as certidões destrava a OP01 e a OP16, mas não a OP08 (balanço)', () => {
    const renovados = documentos.map((d) =>
      d.chave === 'estadual' || d.chave === 'fgts' ? { ...d, situacao: 'valida', validoAte: '2027-03-31' } : d,
    )
    expect(analisarOportunidade(op('OP01'), perfil, renovados, HOJE).veredito).toBe('atende')
    expect(analisarOportunidade(op('OP16'), perfil, renovados, HOJE).veredito).toBe('atende')
    expect(analisarOportunidade(op('OP08'), perfil, renovados, HOJE).veredito).toBe('depende_de_acao')
  })

  it('OP06: sede no Recife atende', () => {
    expect(analise('OP06').veredito).toBe('atende')
  })
})

describe('3. Score (RN-04)', () => {
  it('CA-20: OP01 = 100 (Alta)', () => {
    expect(analise('OP01').score).toMatchObject({ total: 100, faixa: 'Alta' })
  })

  it('CA-21: OP12 = 61 (Média) com selo de público parcial', () => {
    expect(analise('OP12').score).toMatchObject({ total: 61, faixa: 'Média' })
    expect(analise('OP12').selos).toContain('Atende parte do público: 6 anos')
  })

  it('CA-22: OP17 = 34 (Baixa), alerta de área e veredito segue "Atende"', () => {
    const a = analise('OP17')
    expect(a.score).toMatchObject({ total: 34, faixa: 'Baixa' })
    expect(a.alertas.join(' ')).toContain('Área diferente da atuação da OSC')
    expect(a.veredito).toBe('atende')
  })

  it('CA-23: contrapartida de 10% e 20% dá 95 e 85', () => {
    expect(analise('OP08').score?.total).toBe(95)
    expect(analise('OP15').score?.total).toBe(85)
  })

  it('CA-24: "Por que esta nota?" tem 4 critérios com frase', () => {
    const s = analise('OP01').score!
    expect(s.criterios.map((c) => c.nome)).toEqual(['Público', 'Área', 'Abrangência', 'Contrapartida'])
    expect(s.criterios.every((c) => c.frase.length > 0)).toBe(true)
    expect(s.criterios.reduce((t, c) => t + c.pontos, 0)).toBe(100)
  })
})

describe('4. Relatório da coordenação (RN-06)', () => {
  const recomendadas = ordenarRecomendadas([...analisesTodas])
  const acoes = acoesParaDestravar(recomendadas, documentos, HOJE)

  it('gabarito (seção 12): veredito e Score de cada oportunidade', () => {
    const esperado: Record<string, [string, number | null]> = {
      OP01: ['depende_de_acao', 100], OP02: ['atende', 95], OP03: ['nao_atende', null], OP04: ['nao_sei', 95],
      OP05: ['nao_atende', null], OP06: ['atende', 100], OP07: ['nao_atende', null], OP08: ['depende_de_acao', 95],
      OP09: ['atende', 75], OP10: ['nao_sei', 100], OP12: ['atende', 61], OP14: ['nao_sei', 100],
      OP15: ['depende_de_acao', 85], OP16: ['depende_de_acao', 100], OP17: ['atende', 34], OP18: ['atende', 80],
    }
    for (const [id, [veredito, score]] of Object.entries(esperado)) {
      const a = analise(id)
      expect([id, a.veredito, a.score?.total ?? null]).toEqual([id, veredito, score])
    }
  })

  it('urgentes: OP14 (3 dias) e OP02 (6 dias)', () => {
    expect(analise('OP14').selos).toContain('Urgente (3 dias)')
    expect(analise('OP02').selos).toContain('Urgente (6 dias)')
  })

  it('CA-25: ações para destravar, na ordem do gabarito', () => {
    expect(acoes.map((a) => [a.acao, a.dataLimite, a.oportunidades, a.vencido])).toEqual([
      ['Renovar a certidão do FGTS', '2026-12-20', ['OP01', 'OP16', 'OP08'], false],
      ['Renovar a Certidão Estadual', '2027-01-20', ['OP01', 'OP16', 'OP08'], true],
      ['Providenciar o Balanço 2025', '2027-02-10', ['OP08', 'OP15'], false],
    ])
  })

  it('CA-26: resumo do dia', () => {
    expect(resumoDoDia(analisesTodas, acoes)).toEqual({
      atendem: 6, dependemDeAcao: 4, naoSei: 3, urgentes: 2, documentosARegularizar: 3,
    })
  })

  it('ordem da aba Recomendadas (seção 12)', () => {
    expect(recomendadas.map((a) => a.oportunidadeId)).toEqual([
      'OP06', 'OP02', 'OP18', 'OP09', 'OP12', 'OP17', // Atende
      'OP01', 'OP16', 'OP08', 'OP15', // Depende de ação
      'OP14', 'OP10', 'OP04', // Não sei
    ])
  })
})

describe('5. Sugestões para a ideia sem oportunidade (CA-38)', () => {
  it('a área vem do título da proposta', () => {
    expect(areaDaProposta('Esporte e cidadania 2027')).toBe('Esporte')
    expect(areaDaProposta('Oficinas de música e Cultura')).toBe('Cultura')
    expect(areaDaProposta('Ideia sem tema')).toBeNull()
    expect(areaDaProposta('')).toBeNull()
  })

  it('P02 "Esporte e cidadania 2027": OP02, OP16, OP10 e OP04, nesta ordem, sem descartadas', () => {
    const r = sugerirOportunidades('Esporte e cidadania 2027', editais, analisesTodas)
    expect(r?.area).toBe('Esporte')
    expect(r?.sugestoes.map((x) => x.id)).toEqual(['OP02', 'OP16', 'OP10', 'OP04'])
    expect(r?.sugestoes.map((x) => x.veredito)).toEqual(['atende', 'depende_de_acao', 'nao_sei', 'nao_sei'])
    expect(r?.sugestoes.every((x) => x.nome.length > 0)).toBe(true)
  })

  it('oportunidade de Esporte descartada (Não atende) não é sugerida', () => {
    const editadas = analisesTodas.map((a) => (a.oportunidadeId === 'OP16' ? { ...a, veredito: 'nao_atende' as const } : a))
    expect(sugerirOportunidades('Esporte e cidadania 2027', editais, editadas)?.sugestoes.map((x) => x.id)).toEqual(['OP02', 'OP10', 'OP04'])
  })

  it('título sem área conhecida: não sugere nada', () => {
    expect(sugerirOportunidades('Projeto novo', editais, analisesTodas)).toBeNull()
  })
})
