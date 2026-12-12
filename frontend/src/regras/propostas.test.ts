// Testes de orçamento, status, evidências e lembretes (seção 13.5 da spec: CA-34 a CA-49).

import { describe, expect, it } from 'vitest'
import { gerarChecklist, checklistCompleto } from './evidencias.ts'
import { canaisDoLembrete, lembretesDevidos, type ItemComPrazo } from './lembretes.ts'
import { validarOrcamento, type Atividade } from './orcamento.ts'
import { validarTransicao, geraEmailDeFormalizacao, type ContextoTransicao } from './status.ts'

const HOJE = '2026-12-12'
const atv = (nome: string, valor: number): Atividade => ({ nome, descricao: '', valor })
const OP01 = { valorMin: 20000, valorMax: 80000, contrapartidaPct: 0 }
const OP08 = { valorMin: 40000, valorMax: 120000, contrapartidaPct: 10 }

describe('Orçamento por atividade (RN-08)', () => {
  it('CA-34: total acima da faixa do edital bloqueia, com o texto da spec', () => {
    const r = validarOrcamento([atv('Reforço', 50000), atv('Oficinas', 35000)], OP01)
    expect(r.total).toBe(85000)
    expect(r.valido).toBe(false)
    expect(r.erros).toContain('O total (R$ 85.000,00) está fora da faixa do edital (R$ 20.000,00 a R$ 80.000,00).')
  })

  it('o total é a soma das atividades e, dentro da faixa, o orçamento vale', () => {
    const r = validarOrcamento([atv('Reforço', 30000), atv('Oficinas', 25000.5)], OP01)
    expect(r.total).toBe(55000.5)
    expect(r.valido).toBe(true)
  })

  it('total abaixo do mínimo também bloqueia', () => {
    expect(validarOrcamento([atv('A', 1000)], OP01).valido).toBe(false)
  })

  it('CA-37: contrapartida de 10% sobre R$ 100.000', () => {
    const r = validarOrcamento([atv('A', 60000), atv('B', 40000)], OP08)
    expect(r.valido).toBe(true)
    expect(r.avisos).toContain('Contrapartida exigida: 10% = R$ 10.000,00 (valor que a OSC precisa garantir).')
  })

  it('atividade sem nome ou valor zero é erro; sem atividades também', () => {
    expect(validarOrcamento([], OP01).valido).toBe(false)
    expect(validarOrcamento([atv('', 30000)], OP01).erros.join(' ')).toContain('informe o nome')
    expect(validarOrcamento([atv('A', 0), atv('B', 30000)], OP01).erros.join(' ')).toContain('maior que zero')
  })

  it('soma sem erro de ponto flutuante', () => {
    expect(validarOrcamento([atv('A', 0.1), atv('B', 0.2)], { valorMin: null, valorMax: null, contrapartidaPct: null }).total).toBe(0.3)
  })
})

describe('Status da proposta (RN-09)', () => {
  const orcOk = validarOrcamento([atv('A', 50000)], OP01)
  const pronta: ContextoTransicao = {
    de: 'Em preparação', para: 'Pronta para envio', hoje: HOJE, oportunidadeId: 'OP01',
    rascunhoTexto: 'Texto completo.', rascunhoRevisado: true, vereditoOportunidade: 'atende', orcamento: orcOk,
  }

  it('CA-36: com tudo em ordem, vai para "Pronta para envio"', () => {
    expect(validarTransicao(pronta).ok).toBe(true)
  })

  it('CA-35: oportunidade que depende de ação bloqueia', () => {
    const r = validarTransicao({ ...pronta, vereditoOportunidade: 'depende_de_acao' })
    expect(r.ok).toBe(false)
    expect(!r.ok && r.faltas.join(' ')).toContain('depende de ação')
  })

  it('"Não sei" também bloqueia, e diz o que fazer', () => {
    const r = validarTransicao({ ...pronta, vereditoOportunidade: 'nao_sei' })
    expect(!r.ok && r.faltas.join(' ')).toContain('Informe o dado que falta')
  })

  it('CA-34: orçamento fora da faixa bloqueia o "Pronta para envio"', () => {
    const fora = validarOrcamento([atv('A', 85000)], OP01)
    const r = validarTransicao({ ...pronta, orcamento: fora })
    expect(!r.ok && r.faltas.join(' ')).toContain('fora da faixa do edital')
  })

  it('[PREENCHER] no rascunho e falta de revisão bloqueiam', () => {
    const r = validarTransicao({ ...pronta, rascunhoTexto: 'A OSC atende [PREENCHER: número]', rascunhoRevisado: false })
    expect(!r.ok && r.faltas).toEqual(
      expect.arrayContaining(['Preencha os trechos marcados com [PREENCHER] no rascunho.', 'Marque "Revisei o rascunho".']),
    )
  })

  it('CA-38: Ideia sem oportunidade não vai para "Em preparação"', () => {
    const r = validarTransicao({ de: 'Ideia', para: 'Em preparação', hoje: HOJE, oportunidadeId: null })
    expect(!r.ok && r.faltas).toContain('Vincule uma oportunidade à proposta.')
    expect(validarTransicao({ de: 'Ideia', para: 'Em preparação', hoje: HOJE, oportunidadeId: 'OP02' }).ok).toBe(true)
  })

  it('CA-38: com sugestões, a falta lista as oportunidades da área (sem inventar nenhuma)', () => {
    const base = { de: 'Ideia', para: 'Em preparação', hoje: HOJE, oportunidadeId: null } as const
    const r = validarTransicao({ ...base, sugestaoOportunidades: { area: 'Esporte', codigos: ['OP02', 'OP16', 'OP10', 'OP04'] } })
    expect(!r.ok && r.faltas).toEqual([
      'Vincule uma oportunidade à proposta.',
      'Oportunidades de Esporte que ainda não foram descartadas: OP02, OP16, OP10 e OP04.',
    ])
    const uma = validarTransicao({ ...base, sugestaoOportunidades: { area: 'Esporte', codigos: ['OP02'] } })
    expect(!uma.ok && uma.faltas[1]).toBe('Oportunidades de Esporte que ainda não foram descartadas: OP02.')
    const nenhuma = validarTransicao({ ...base, sugestaoOportunidades: { area: 'Esporte', codigos: [] } })
    expect(!nenhuma.ok && nenhuma.faltas[1]).toContain('Nenhuma oportunidade de Esporte')
    // Com oportunidade vinculada, a sugestão não aparece.
    expect(validarTransicao({ ...base, oportunidadeId: 'OP02', sugestaoOportunidades: { area: 'Esporte', codigos: ['OP04'] } }).ok).toBe(true)
  })

  it('CA-39: reprovar exige o motivo', () => {
    const base = { de: 'Submetida', para: 'Reprovada', hoje: HOJE, oportunidadeId: 'OP01' } as const
    expect(validarTransicao(base).ok).toBe(false)
    expect(validarTransicao({ ...base, motivo: 'Faltou o balanço' }).ok).toBe(true)
  })

  it('submetida: data obrigatória, não pode ser futura e depois do prazo só avisa', () => {
    const base = { de: 'Pronta para envio', para: 'Submetida', hoje: HOJE, oportunidadeId: 'OP02', prazoInscricao: '2026-12-18' } as const
    expect(validarTransicao(base).ok).toBe(false)
    expect(validarTransicao({ ...base, dataSubmissao: '2026-12-20' }).ok).toBe(false)
    const tarde = validarTransicao({ ...base, prazoInscricao: '2026-12-01', dataSubmissao: '2026-12-10' })
    expect(tarde).toMatchObject({ ok: true })
    expect(tarde.ok && tarde.avisos.length).toBe(1)
  })

  it('aprovada exige o prazo da prestação de contas', () => {
    const base = { de: 'Submetida', para: 'Aprovada - em execução', hoje: HOJE, oportunidadeId: 'OP01' } as const
    expect(validarTransicao(base).ok).toBe(false)
    expect(validarTransicao({ ...base, prazoPrestacaoContas: '2027-06-30' }).ok).toBe(true)
  })

  it('CA-41: concluir exige entrega da prestação e checklist completo', () => {
    const base = { de: 'Aprovada - em execução', para: 'Concluída', hoje: HOJE, oportunidadeId: 'OP01' } as const
    const r = validarTransicao({ ...base, dataEntregaPrestacao: '2026-12-30', checklistCompleto: false })
    expect(!r.ok && r.faltas).toContain('Marque todos os itens do roteiro de evidências.')
    expect(validarTransicao({ ...base, dataEntregaPrestacao: '2026-12-30', checklistCompleto: true }).ok).toBe(true)
  })

  it('pula de etapa não pode; arquivar pede motivo e não vale para concluída; voltar pede confirmação', () => {
    expect(validarTransicao({ de: 'Ideia', para: 'Submetida', hoje: HOJE, oportunidadeId: null }).ok).toBe(false)
    expect(validarTransicao({ de: 'Em preparação', para: 'Arquivada', hoje: HOJE, oportunidadeId: 'OP01' }).ok).toBe(false)
    expect(validarTransicao({ de: 'Em preparação', para: 'Arquivada', hoje: HOJE, oportunidadeId: 'OP01', motivo: 'Desistimos' }).ok).toBe(true)
    expect(validarTransicao({ de: 'Concluída', para: 'Arquivada', hoje: HOJE, oportunidadeId: 'OP01', motivo: 'x' }).ok).toBe(false)
    const voltar = { de: 'Submetida', para: 'Pronta para envio', hoje: HOJE, oportunidadeId: 'OP01', motivo: 'Corrigir' } as const
    expect(validarTransicao(voltar).ok).toBe(false)
    expect(validarTransicao({ ...voltar, confirmouVoltar: true }).ok).toBe(true)
  })

  it('e-mail de formalização: só nos status formais', () => {
    expect(geraEmailDeFormalizacao('Submetida')).toBe(true)
    expect(geraEmailDeFormalizacao('Em preparação')).toBe(false)
    expect(geraEmailDeFormalizacao('Ideia')).toBe(false)
  })
})

describe('Roteiro de evidências (RN-10)', () => {
  it('CA-40: 3 atividades geram evidências por atividade + relatório final', () => {
    const itens = gerarChecklist(['Reforço', 'Esporte', 'Música'])
    expect(itens).toHaveLength(10)
    for (const nome of ['Reforço', 'Esporte', 'Música']) {
      expect(itens.filter((i) => i.atividade === nome).length).toBeGreaterThanOrEqual(1)
    }
    expect(itens.some((i) => i.descricao === 'Relatório final')).toBe(true)
  })

  it('sem orçamento (P03) usa o checklist geral', () => {
    expect(gerarChecklist([]).map((i) => i.descricao)).toEqual([
      'Fotos das atividades', 'Listas de presença', 'Comprovantes de gasto', 'Relatório final',
    ])
  })

  it('só está completo quando todos os itens obrigatórios foram marcados', () => {
    const itens = gerarChecklist([])
    expect(checklistCompleto(itens)).toBe(false)
    expect(checklistCompleto(itens.map((i) => ({ ...i, coletado: true })))).toBe(true)
  })
})

describe('Lembretes (RN-11)', () => {
  const p03: ItemComPrazo = { tipo: 'prestacao', id: 'P03', descricao: 'Prestação de contas P03', vencimento: '2026-12-31', ativo: true }

  it('CA-43: item que entra já dentro de um limiar recebe 1 aviso agora', () => {
    const r = lembretesDevidos([p03], HOJE, new Set())
    expect(r).toHaveLength(1)
    expect(r[0]).toMatchObject({ limiar: 30, dias: 19, assunto: '[Capta Certo] Prestação de contas P03 vence em 19 dias', critico: false })
    expect(r[0].mensagem).toBe('Prestação de contas P03 vence em 19 dias (31/12).')
  })

  it('CA-43: o próximo aviso sai no limiar de 15 dias (16/12)', () => {
    const enviados = new Set(['prestacao:P03:30:telegram'])
    expect(lembretesDevidos([p03], '2026-12-15', enviados)).toHaveLength(0)
    const r = lembretesDevidos([p03], '2026-12-16', enviados)
    expect(r.map((l) => l.limiar)).toEqual([15])
  })

  it('CA-44: rodar de novo no mesmo dia não duplica', () => {
    const r1 = lembretesDevidos([p03], HOJE, new Set())
    const enviados = new Set(r1.map((l) => `${l.chaveEnvio}:telegram`))
    expect(lembretesDevidos([p03], HOJE, enviados)).toHaveLength(0)
  })

  it('CA-45: inscrição que não é acompanhada não gera lembrete', () => {
    const op14: ItemComPrazo = { tipo: 'inscricao', id: 'OP14', descricao: 'Inscrição OP14', vencimento: '2026-12-15', ativo: false }
    expect(lembretesDevidos([op14], HOJE, new Set())).toEqual([])
    expect(lembretesDevidos([{ ...op14, ativo: true }], HOJE, new Set())).toHaveLength(1)
  })

  it('item que ainda não chegou ao primeiro limiar não gera aviso', () => {
    expect(lembretesDevidos([{ ...p03, vencimento: '2027-03-01' }], HOJE, new Set())).toEqual([])
  })

  it('item atrasado gera um aviso crítico, uma vez só', () => {
    const doc: ItemComPrazo = { tipo: 'documento', id: 'estadual', descricao: 'Certidão Estadual', vencimento: '2026-11-30', ativo: true }
    const r = lembretesDevidos([doc], HOJE, new Set())
    expect(r[0]).toMatchObject({ limiar: 'atrasado', critico: true, dias: -12 })
    expect(r[0].assunto).toContain('está atrasado há 12 dias')
    expect(lembretesDevidos([doc], HOJE, new Set(['documento:estadual:atrasado:telegram']))).toEqual([])
  })

  it('vence hoje e vence amanhã usam texto próprio', () => {
    const doc: ItemComPrazo = { tipo: 'documento', id: 'fgts', descricao: 'Certidão do FGTS', vencimento: '2026-12-12', ativo: true }
    expect(lembretesDevidos([doc], HOJE, new Set())[0].assunto).toContain('vence hoje')
    expect(lembretesDevidos([{ ...doc, vencimento: '2026-12-13' }], HOJE, new Set())[0].assunto).toContain('vence em 1 dia')
  })

  it('reserva por e-mail: sem Telegram, só os críticos', () => {
    expect(canaisDoLembrete({ critico: false }, true, true)).toEqual(['telegram'])
    expect(canaisDoLembrete({ critico: false }, false, true)).toEqual([])
    expect(canaisDoLembrete({ critico: true }, false, true)).toEqual(['email'])
    expect(canaisDoLembrete({ critico: true }, true, false)).toEqual(['email'])
  })
})
