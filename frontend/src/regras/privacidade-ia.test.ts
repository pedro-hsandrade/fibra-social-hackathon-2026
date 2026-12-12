// CA-57 e RNF-09: o pacote enviado à IA não leva dado sensível da OSC, e os marcadores voltam no texto final.

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { lerCsv } from './carga.ts'
import { DATA_REFERENCIA } from './config.ts'
import { normalizarHistorico, normalizarIndicadores, normalizarOportunidade, normalizarPerfil } from './normalizacao.ts'
import { gerarRascunho, nomeDaOsc, type DadosRascunho } from './rascunho.ts'
import { aplicarSecaoDaIA, montarPromptIA } from './rascunho-ia.ts'
import { dadosSemValores, limparTexto, pseudonimizar, recolocarMarcadores } from './privacidade-ia.ts'

const csv = (nome: string) => lerCsv(readFileSync(fileURLToPath(new URL(`../../../data/${nome}`, import.meta.url)), 'utf-8'))
const perfil = normalizarPerfil(csv('perfil_osc.csv'))
const oportunidades = csv('oportunidades_financiamento.csv').map(normalizarOportunidade)
const indicadores = normalizarIndicadores(csv('indicadores_atendimento.csv'))
const historico = normalizarHistorico(csv('historico_projetos.csv'))

const CNPJ = '12.345.678/0001-90'
const EMAIL = 'coordenacao@casadacrianca.org.br'
const TELEFONE = '(81) 99999-1234'

const dados: DadosRascunho = {
  perfil: { ...perfil, orcamentoAnual: 873_456 },
  oportunidade: oportunidades.find((o) => o.id === 'OP01')!,
  atividades: [
    { nome: 'Reforço escolar', descricao: `A ${nomeDaOsc(perfil.nome)} em ${perfil.cidade} custa R$ 5.000,00 por mês. Contato ${EMAIL}, ${TELEFONE}, CNPJ ${CNPJ}.`, valor: 61_234 },
    { nome: 'Oficinas de música', descricao: 'Oficinas semanais', valor: 38_766 },
  ],
  indicadores,
  historico,
  hoje: DATA_REFERENCIA,
}

// Tudo que vai para a IA, menos o edital (informação pública, que pode citar a cidade e valores do próprio edital).
const pacoteSemEdital = (d: DadosRascunho) => JSON.stringify({ ...pseudonimizar(d), oportunidade: null })
const tudoQueVai = (d: DadosRascunho) => {
  const p = montarPromptIA('justificativa', d)
  return `${p.sistema}\n${p.usuario}`
}

describe('CA-57: o que a IA recebe', () => {
  it('não leva nome, cidade, orçamento nem valores da OSC', () => {
    const pacote = pacoteSemEdital(dados)
    expect(pacote).not.toContain(nomeDaOsc(perfil.nome))
    expect(pacote).not.toContain(perfil.cidade)
    for (const proibido of ['873456', '873.456', '61234', '61.234', '38766', '38.766', 'R$']) expect(pacote).not.toContain(proibido)
  })

  it('limpa o texto livre: CNPJ, e-mail, telefone, nome da OSC, cidade e valor em R$', () => {
    const pacote = pacoteSemEdital(dados)
    for (const proibido of [CNPJ, '12.345.678', EMAIL, '@casadacrianca', TELEFONE, '99999-1234', '5.000']) expect(pacote).not.toContain(proibido)
    expect(pacote).toContain('[NOME_OSC]')
    expect(pacote).toContain('[CIDADE]')
    expect(pacote).toContain('[VALOR]')
    expect(pacote).toContain('[CONTATO]')
  })

  it('não leva o financiador nem o valor dos projetos anteriores, só ano, projeto, resultado e crianças', () => {
    const pacote = JSON.stringify(pseudonimizar(dados).historico)
    for (const h of historico) {
      if (h.financiador) expect(pacote).not.toContain(h.financiador)
      if (h.valorBrl) for (const v of [String(h.valorBrl), h.valorBrl.toLocaleString('pt-BR')]) expect(pacote).not.toContain(v)
    }
    expect(Object.keys(pseudonimizar(dados).historico[0]).sort()).toEqual(['ano', 'criancasAtendidas', 'projeto', 'resultado'])
  })

  it('leva o que a IA precisa: áreas, faixa etária, ODS, números agregados e o edital', () => {
    const p = pseudonimizar(dados)
    expect(p.perfil.areas).toEqual(perfil.areas)
    expect([p.perfil.idadeMin, p.perfil.idadeMax]).toEqual([perfil.idadeMin, perfil.idadeMax])
    expect(p.perfil.ods).toEqual(perfil.ods)
    expect(p.perfil.anosDeAtuacao).toBe(Number(DATA_REFERENCIA.slice(0, 4)) - perfil.anoFundacao)
    expect(p.indicadores).toHaveLength(indicadores.length)
    expect(p.indicadores.map((i) => i.criancasAtendidas)).toEqual(indicadores.map((i) => i.criancasAtendidas))
    expect(p.oportunidade).toEqual(dados.oportunidade)
    expect(p.atividades.map((a) => a.nome)).toEqual(['Reforço escolar', 'Oficinas de música'])
    expect(Object.keys(p.atividades[0]).sort()).toEqual(['descricao', 'nome'])
  })

  it('o prompt inteiro (instruções e dados) também fica limpo', () => {
    const t = tudoQueVai(dados)
    expect(t).not.toContain(CNPJ)
    expect(t).not.toContain(EMAIL)
    expect(t).not.toContain('873456')
    expect(t).not.toContain(nomeDaOsc(perfil.nome))
  })

  it('não troca anos nem intervalos de anos por telefone', () => {
    expect(limparTexto('Projeto de 2025-2026 com 1.234 crianças em 2024.', perfil)).toBe('Projeto de 2025-2026 com 1.234 crianças em 2024.')
  })
})

describe('marcadores de volta no texto final', () => {
  it('recoloca nome, cidade e UF', () => {
    const t = recolocarMarcadores('A [NOME_OSC], em [CIDADE]/[UF], atua há 22 anos. [NOME_OSC] é...', perfil)
    expect(t).toBe(`A ${nomeDaOsc(perfil.nome)}, em ${perfil.cidade}/${perfil.uf}, atua há 22 anos. ${nomeDaOsc(perfil.nome)} é...`)
  })

  it('texto da IA com marcadores passa na verificação e sai com o nome verdadeiro', () => {
    const base = gerarRascunho(dados)
    const r = aplicarSecaoDaIA(base, 'carta', `A [NOME_OSC], de [CIDADE], atua há ${Number(DATA_REFERENCIA.slice(0, 4)) - perfil.anoFundacao} anos (perfil_osc).`, dados)
    expect(r.usouIA).toBe(true)
    expect(r.rascunho.secoes.carta).toContain(nomeDaOsc(perfil.nome))
    expect(r.rascunho.secoes.carta).toContain(perfil.cidade)
    expect(r.rascunho.secoes.carta).not.toContain('[NOME_OSC]')
  })

  it('a IA não recebeu o orçamento: se citar um valor da OSC, a seção volta para o modelo de texto', () => {
    const base = gerarRascunho(dados)
    for (const inventado of ['O orçamento anual é de 873456 reais.', 'A atividade custa R$ 61.234,00.', 'Pedimos 100.000 reais.']) {
      const r = aplicarSecaoDaIA(base, 'justificativa', inventado, dados)
      expect(r.usouIA).toBe(false)
    }
  })

  it('dadosSemValores zera o que a IA não viu e mantém o resto', () => {
    const d = dadosSemValores(dados)
    expect(d.perfil.orcamentoAnual).toBeNull()
    expect(d.atividades.every((a) => a.valor === 0)).toBe(true)
    expect(d.historico.every((h) => h.valorBrl === null)).toBe(true)
    expect(d.perfil.nome).toBe(dados.perfil.nome)
  })
})
