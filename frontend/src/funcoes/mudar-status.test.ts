// Testa a Edge Function mudar-status: o núcleo roda contra o banco real (migrações no PGlite),
// a camada HTTP com autenticador falso. Não cobre o Deno, o Supabase Auth nem o Resend de verdade.

import type { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { hojeEmRecife, lerOrigens } from '../../../supabase/functions/_shared/ambiente.ts'
import { atenderComLogin, type Autenticador } from '../../../supabase/functions/_shared/http.ts'
import {
  lerEntrada,
  montarEmailFormalizacao,
  mudarStatus,
  type DepsMudarStatus,
  type EmailFormalizacao,
  type EntradaMudarStatus,
} from '../../../supabase/functions/_shared/mudar-status.ts'
import { lerCsv, montarCarga, ORDEM_DE_CARGA, SECOES } from '../regras/index.ts'
import { bancoPgliteDe, criarBancoDeTeste, raiz } from './banco-pglite.ts'

const ORG = '00000000-0000-4000-8000-0000000000d0'
const OUTRA_ORG = '00000000-0000-4000-8000-0000000000d1'
const USUARIO = '00000000-0000-4000-8000-0000000000e0'
const OUTRO_USUARIO = '00000000-0000-4000-8000-0000000000e1'
let n = 0
const novoId = () => `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`
const csv = (f: string) => lerCsv(readFileSync(raiz(`data/${f}`), 'utf-8'))

let db: PGlite
let banco: ReturnType<typeof bancoPgliteDe>
const ids: Record<string, string> = {} // código -> id

const sessao = { usuarioId: USUARIO, organizacaoId: ORG }
const agora = new Date('2026-12-12T15:00:00Z')
const emails: EmailFormalizacao[] = []

const deps = (extra: Partial<DepsMudarStatus> = {}): DepsMudarStatus => ({
  banco,
  enviarEmail: async (e) => void emails.push(e),
  hoje: '2026-12-12',
  agora,
  emailDoUsuario: 'usuaria@exemplo.org',
  ...extra,
})
const entrada = (para: EntradaMudarStatus['para'], extra: Partial<EntradaMudarStatus> = {}, codigo = 'P01'): EntradaMudarStatus => ({
  propostaId: ids[codigo],
  para,
  motivo: null,
  confirmouVoltar: false,
  dataSubmissao: null,
  prazoPrestacaoContas: null,
  dataEntregaPrestacao: null,
  ...extra,
})
const linha = async <T>(sql: string, p: unknown[] = []) => (await db.query<T>(sql, p)).rows[0]
const statusDe = async (codigo: string) => (await linha<{ status: string }>('select status from public.propostas where id = $1', [ids[codigo]])).status
const contar = async (sql: string, p: unknown[] = []) => Number((await linha<{ n: string }>(sql, p)).n)

const rascunhoCompleto = Object.fromEntries(SECOES.map((s) => [s.id, `Texto da seção ${s.titulo}.`]))

beforeAll(async () => {
  db = await criarBancoDeTeste()
  banco = bancoPgliteDe(db)
  const carga = montarCarga(
    {
      perfil: csv('perfil_osc.csv'),
      documentos: csv('certidoes_documentos.csv'),
      oportunidades: csv('oportunidades_financiamento.csv'),
      propostas: csv('propostas_acompanhamento.csv'),
      historico: csv('historico_projetos.csv'),
      indicadores: csv('indicadores_atendimento.csv'),
    },
    { organizacaoId: ORG, usuarioId: USUARIO, novoId },
  )
  await db.exec(`insert into auth.users values ('${USUARIO}'), ('${OUTRO_USUARIO}')`)
  for (const tabela of ORDEM_DE_CARGA) {
    for (const l of carga[tabela] as Record<string, unknown>[]) {
      const cols = Object.keys(l)
      await db.query(`insert into public.${tabela} (${cols.join(',')}) values (${cols.map((_, i) => `$${i + 1}`).join(',')})`, cols.map((c) => l[c]))
    }
  }
  for (const p of (await db.query<{ id: string; codigo: string }>('select id, codigo from public.propostas')).rows) ids[p.codigo] = p.id

  // Outra organização, com uma proposta, para provar o isolamento.
  await db.exec(`
    insert into public.organizacoes (id, nome) values ('${OUTRA_ORG}', 'Outra OSC');
    insert into public.membros (usuario_id, organizacao_id) values ('${OUTRO_USUARIO}', '${OUTRA_ORG}');
  `)
  const r = await db.query<{ id: string }>(`insert into public.propostas (organizacao_id, codigo, titulo) values ('${OUTRA_ORG}', 'P01', 'Da outra OSC') returning id`)
  ids.OUTRA = r.rows[0].id

  // P09: Em preparação, ligada a uma oportunidade que ATENDE (OP02), com orçamento dentro da faixa.
  const op02 = await linha<{ id: string; valor_min: string | null; valor_max: string | null }>(`select id, valor_min, valor_max from public.oportunidades where codigo = 'OP02'`)
  const p09 = await db.query<{ id: string }>(
    `insert into public.propostas (organizacao_id, codigo, titulo, status, oportunidade_id)
       values ($1, 'P09', 'Proposta que atende', 'Em preparação', $2) returning id`,
    [ORG, op02.id],
  )
  ids.P09 = p09.rows[0].id
  const valor = Number(op02.valor_min ?? op02.valor_max ?? 1000)
  await db.query(`insert into public.atividades_orcamento (organizacao_id, proposta_id, nome, valor) values ($1, $2, 'Oficinas', $3)`, [ORG, ids.P09, valor])
})

describe('entrada: tudo que vem do cliente é conferido', () => {
  const ok = { proposta_id: '00000000-0000-4000-8000-000000000001', para: 'Submetida' }
  it('aceita o mínimo e normaliza o resto', () => {
    expect(lerEntrada(ok)).toMatchObject({ ok: true, entrada: { para: 'Submetida', motivo: null, confirmouVoltar: false } })
  })
  it('recusa organizacao_id e qualquer campo desconhecido (a organização vem do servidor)', () => {
    expect(lerEntrada({ ...ok, organizacao_id: OUTRA_ORG })).toMatchObject({ ok: false })
    expect(lerEntrada({ ...ok, status: 'Concluída' })).toMatchObject({ ok: false })
  })
  it('recusa id, status, data e motivo inválidos', () => {
    expect(lerEntrada({ ...ok, proposta_id: "1' or '1'='1" })).toMatchObject({ ok: false })
    expect(lerEntrada({ ...ok, para: 'Hackeada' })).toMatchObject({ ok: false })
    expect(lerEntrada({ ...ok, data_submissao: '2026-02-31' })).toMatchObject({ ok: false })
    expect(lerEntrada({ ...ok, data_submissao: '12/12/2026' })).toMatchObject({ ok: false })
    expect(lerEntrada({ ...ok, motivo: 'x'.repeat(5001) })).toMatchObject({ ok: false })
    expect(lerEntrada({ ...ok, motivo: { $ne: null } })).toMatchObject({ ok: false })
    expect(lerEntrada({ ...ok, confirmou_voltar: 'sim' })).toMatchObject({ ok: false })
    expect(lerEntrada(null)).toMatchObject({ ok: false })
    expect(lerEntrada([ok])).toMatchObject({ ok: false })
  })
})

describe('mudar-status', () => {
  it('proposta de outra organização "não existe" e nada muda', async () => {
    const r = await mudarStatus(sessao, { ...entrada('Em preparação'), propostaId: ids.OUTRA }, deps())
    expect(r.status).toBe(404)
    expect(await linha<{ status: string }>('select status from public.propostas where id = $1', [ids.OUTRA])).toEqual({ status: 'Ideia' })
  })

  it('não pula etapa: Ideia -> Submetida é recusado e o banco não muda', async () => {
    const antes = banco.chamadasAplicar
    const r = await mudarStatus(sessao, entrada('Submetida', { dataSubmissao: '2026-12-01' }, 'P02'), deps())
    expect(r.status).toBe(422)
    expect(banco.chamadasAplicar).toBe(antes)
    expect(await statusDe('P02')).toBe('Ideia')
  })

  it('Ideia -> Em preparação exige oportunidade vinculada', async () => {
    const r = await mudarStatus(sessao, entrada('Em preparação', {}, 'P02'), deps())
    expect(r).toMatchObject({ status: 422, corpo: { faltas: expect.arrayContaining(['Vincule uma oportunidade à proposta.']) } })
  })

  it('CA-38: a P02 (Esporte, sem oportunidade) é barrada e a resposta sugere OP02, OP16, OP10 e OP04', async () => {
    const antes = banco.chamadasAplicar
    const r = await mudarStatus(sessao, entrada('Em preparação', {}, 'P02'), deps())
    expect(r.status).toBe(422)
    if (r.status === 422) {
      expect(r.corpo.faltas).toEqual([
        'Vincule uma oportunidade à proposta.',
        'Oportunidades de Esporte que ainda não foram descartadas: OP02, OP16, OP10 e OP04.',
      ])
      expect(r.corpo.sugestoes?.map((s) => s.codigo)).toEqual(['OP02', 'OP16', 'OP10', 'OP04'])
    }
    expect(banco.chamadasAplicar).toBe(antes)
    expect(await statusDe('P02')).toBe('Ideia')
  })

  it('Pronta para envio: sem rascunho, sem revisão e com a oportunidade dependendo de ação (P01/OP01)', async () => {
    const r = await mudarStatus(sessao, entrada('Pronta para envio'), deps())
    expect(r.status).toBe(422)
    if (r.status === 422) {
      const texto = (r.corpo.faltas ?? []).join(' | ')
      expect(texto).toContain('Gere o rascunho')
      expect(texto).toContain('depende de ação')
      expect(texto).toContain('Revisei o rascunho')
      expect(texto).toContain('orçamento')
    }
    expect(await statusDe('P01')).toBe('Em preparação')
  })

  it('rascunho com [PREENCHER] não passa; completo e revisado passa e grava histórico + e-mail', async () => {
    const comPendencia = { secoes: { ...rascunhoCompleto, justificativa: 'Falta [PREENCHER: valor]' } }
    await db.query('update public.propostas set rascunho = $2::jsonb, rascunho_revisado = true where id = $1', [ids.P09, JSON.stringify(comPendencia)])
    const barrada = await mudarStatus(sessao, entrada('Pronta para envio', {}, 'P09'), deps())
    expect(barrada.status).toBe(422)

    await db.query('update public.propostas set rascunho = $2::jsonb where id = $1', [ids.P09, JSON.stringify({ secoes: rascunhoCompleto })])
    emails.length = 0
    const r = await mudarStatus(sessao, entrada('Pronta para envio', { motivo: '  Tudo revisado  ' }, 'P09'), deps())
    expect(r).toMatchObject({ status: 200, corpo: { ok: true, de: 'Em preparação', para: 'Pronta para envio', email: 'enviado' } })
    expect(await statusDe('P09')).toBe('Pronta para envio')
    expect(await linha('select de, para, motivo, usuario_id from public.historico_status where proposta_id = $1', [ids.P09])).toEqual({
      de: 'Em preparação',
      para: 'Pronta para envio',
      motivo: 'Tudo revisado',
      usuario_id: USUARIO,
    })
    expect(emails).toHaveLength(1)
    expect(emails[0].para).toBe('usuaria@exemplo.org')
    expect(await contar(`select count(*) as n from public.envios where chave like 'status:%' and status = 'enviado'`)).toBe(1)
  })

  it('Submetida: exige data, recusa data futura e grava a data de submissão', async () => {
    expect((await mudarStatus(sessao, entrada('Submetida', {}, 'P09'), deps())).status).toBe(422)
    expect((await mudarStatus(sessao, entrada('Submetida', { dataSubmissao: '2026-12-13' }, 'P09'), deps())).status).toBe(422)
    const r = await mudarStatus(sessao, entrada('Submetida', { dataSubmissao: '2026-12-10' }, 'P09'), deps())
    expect(r.status).toBe(200)
    expect((await linha<{ d: string }>('select data_submissao::text as d from public.propostas where id = $1', [ids.P09])).d).toBe('2026-12-10')
  })

  it('Aprovada: exige prazo da prestação e cria o roteiro de evidências (uma vez só)', async () => {
    expect((await mudarStatus(sessao, entrada('Aprovada - em execução', {}, 'P09'), deps())).status).toBe(422)
    const r = await mudarStatus(sessao, entrada('Aprovada - em execução', { prazoPrestacaoContas: '2027-06-30' }, 'P09'), deps())
    expect(r.status).toBe(200)
    // 1 atividade no orçamento: 3 itens + relatório final.
    expect(await contar('select count(*) as n from public.evidencias where proposta_id = $1', [ids.P09])).toBe(4)
    expect((await linha<{ d: string }>('select prazo_prestacao_contas::text as d from public.propostas where id = $1', [ids.P09])).d).toBe('2027-06-30')
  })

  it('Concluída: só com o roteiro de evidências completo e a data de entrega', async () => {
    const barrada = await mudarStatus(sessao, entrada('Concluída', { dataEntregaPrestacao: '2027-06-01' }, 'P09'), deps())
    expect(barrada).toMatchObject({ status: 422 })
    expect(JSON.stringify(barrada.corpo)).toContain('roteiro de evidências')
    await db.query('update public.evidencias set coletado = true where proposta_id = $1', [ids.P09])
    expect((await mudarStatus(sessao, entrada('Concluída', {}, 'P09'), deps())).status).toBe(422) // falta a data
    expect((await mudarStatus(sessao, entrada('Concluída', { dataEntregaPrestacao: '2027-06-01' }, 'P09'), deps())).status).toBe(200)
    expect(await statusDe('P09')).toBe('Concluída')
  })

  it('status final não anda para lugar nenhum', async () => {
    expect((await mudarStatus(sessao, entrada('Arquivada', { motivo: 'x' }, 'P04'), deps())).status).toBe(422) // Concluída
    expect((await mudarStatus(sessao, entrada('Submetida', { dataSubmissao: '2026-12-01' }, 'P04'), deps())).status).toBe(422)
  })

  it('voltar uma etapa exige confirmação e motivo; arquivar exige motivo', async () => {
    expect((await mudarStatus(sessao, entrada('Ideia', {}, 'P01'), deps())).status).toBe(422)
    expect((await mudarStatus(sessao, entrada('Ideia', { confirmouVoltar: true }, 'P01'), deps())).status).toBe(422)
    expect((await mudarStatus(sessao, entrada('Ideia', { confirmouVoltar: true, motivo: 'Refazer a ideia' }, 'P01'), deps())).status).toBe(200)
    expect(await statusDe('P01')).toBe('Ideia')
    expect((await mudarStatus(sessao, entrada('Arquivada', {}, 'P02'), deps())).status).toBe(422)
    const r = await mudarStatus(sessao, entrada('Arquivada', { motivo: 'Sem edital' }, 'P02'), deps())
    expect(r).toMatchObject({ status: 200, corpo: { email: 'enviado' } })
  })

  it('duas mudanças ao mesmo tempo: só uma vence e a outra recebe conflito', async () => {
    await db.query(`update public.propostas set status = 'Submetida', data_submissao = '2026-12-01' where id = $1`, [ids.P01])
    const [a, b] = await Promise.all([
      mudarStatus(sessao, entrada('Aprovada - em execução', { prazoPrestacaoContas: '2027-06-30' }, 'P01'), deps()),
      mudarStatus(sessao, entrada('Reprovada', { motivo: 'Nota baixa' }, 'P01'), deps()),
    ])
    expect([a.status, b.status].sort()).toEqual([200, 409])
    expect(await contar(`select count(*) as n from public.historico_status where proposta_id = $1 and de = 'Submetida'`, [ids.P01])).toBe(1)
  })

  it('a função de banco só executa como service_role', async () => {
    const chamar = (papel: string) =>
      db
        .exec(
          `set role ${papel}; select public.aplicar_mudanca_status('${ORG}', '${ids.P01}', 'Ideia', 'Em preparação', null, '${USUARIO}', null, null, null, null);`,
        )
        .finally(() => db.exec('reset role'))
    await expect(chamar('anon')).rejects.toThrow(/permission denied/)
    await expect(chamar('authenticated')).rejects.toThrow(/permission denied/)
  })

  it('falha no e-mail não desfaz o status: fica registrada, com 3 tentativas', async () => {
    let tentativas = 0
    const r = await mudarStatus(
      sessao,
      entrada('Arquivada', { motivo: 'Teste de falha' }, 'P01'),
      deps({
        enviarEmail: async () => {
          tentativas++
          throw new Error('Resend respondeu 500')
        },
      }),
    )
    expect(r).toMatchObject({ status: 200, corpo: { ok: true, email: 'falhou' } })
    expect(tentativas).toBe(3)
    expect(await statusDe('P01')).toBe('Arquivada')
    expect(await linha(`select status, tentativas, erro from public.envios where status = 'falhou'`)).toEqual({ status: 'falhou', tentativas: 3, erro: 'Resend respondeu 500' })
  })

  it('sem chave de e-mail no servidor: muda o status e avisa que o e-mail não saiu', async () => {
    await db.query(`update public.propostas set status = 'Em preparação' where id = $1`, [ids.P02])
    await db.query(`update public.propostas set status = 'Ideia' where id = $1`, [ids.P02]) // volta para poder testar de novo
    const r = await mudarStatus(sessao, entrada('Arquivada', { motivo: 'Teste' }, 'P02'), deps({ enviarEmail: null }))
    expect(r).toMatchObject({ status: 200, corpo: { email: 'nao_configurado' } })
  })
})

describe('e-mail de formalização', () => {
  it('traz proposta, oportunidade, de/para, data e hora de Recife e motivo', () => {
    const e = montarEmailFormalizacao({
      para: 'a@b.org',
      proposta: { codigo: 'P01', titulo: 'Reforço que transforma' },
      oportunidadeNome: 'Edital X',
      de: 'Submetida',
      paraStatus: 'Reprovada',
      motivo: 'Nota baixa',
      agora,
    })
    expect(e.assunto).toBe('[Capta Certo] P01: Reprovada')
    expect(e.texto).toContain('De: Submetida')
    expect(e.texto).toContain('Para: Reprovada')
    expect(e.texto).toContain('12/12/2026, 12:00') // 15:00 UTC = 12:00 em Recife
    expect(e.texto).toContain('Motivo: Nota baixa')
  })

  it('não deixa texto digitado pelo usuário virar HTML nem quebrar o assunto', () => {
    const e = montarEmailFormalizacao({
      para: 'a@b.org',
      proposta: { codigo: 'P01', titulo: '<script>alert(1)</script>\r\nBcc: x@y.z' },
      oportunidadeNome: '<img src=x onerror=alert(1)>',
      de: 'Ideia',
      paraStatus: 'Arquivada',
      motivo: '"><b>oi</b>',
      agora,
    })
    expect(e.html).not.toContain('<script>')
    expect(e.html).not.toContain('<img')
    expect(e.html).not.toContain('<b>')
    expect(e.html).toContain('&lt;script&gt;')
    expect(e.assunto).not.toMatch(/[\r\n]/)
    expect(e.texto.split('\n').some((l) => l.startsWith('Bcc:'))).toBe(false) // a quebra de linha foi achatada
  })
})

describe('camada HTTP', () => {
  const ORIGEM = 'https://capta-certo.exemplo.app'
  const TOKEN = 'a'.repeat(40)
  const autenticar: Autenticador = async (t) => (t === TOKEN ? { usuarioId: USUARIO, email: null, organizacaoId: ORG } : null)
  const semOrg: Autenticador = async () => ({ usuarioId: USUARIO, email: null, organizacaoId: null })
  const opcoes = { origensPermitidas: [ORIGEM], autenticar }
  let chamadas = 0
  const regra = async () => {
    chamadas++
    return { status: 200, corpo: { ok: true } }
  }
  const pedido = (init: RequestInit & { headers?: Record<string, string> } = {}) =>
    new Request('https://x.supabase.co/functions/v1/mudar-status', {
      method: 'POST',
      body: '{}',
      ...init,
      headers: { 'content-type': 'application/json', origin: ORIGEM, authorization: `Bearer ${TOKEN}`, ...init.headers },
    })

  it('sem login ou com token inválido: 401 e a regra nem roda', async () => {
    chamadas = 0
    expect((await atenderComLogin(pedido({ headers: { authorization: '' } }), opcoes, regra)).status).toBe(401)
    expect((await atenderComLogin(pedido({ headers: { authorization: 'Bearer curto' } }), opcoes, regra)).status).toBe(401)
    expect((await atenderComLogin(pedido({ headers: { authorization: `Bearer ${'b'.repeat(40)}` } }), opcoes, regra)).status).toBe(401)
    expect(chamadas).toBe(0)
  })

  it('usuário sem organização: 403', async () => {
    expect((await atenderComLogin(pedido(), { ...opcoes, autenticar: semOrg }, regra)).status).toBe(403)
  })

  it('método e tipo de conteúdo errados', async () => {
    expect((await atenderComLogin(pedido({ method: 'GET', body: undefined }), opcoes, regra)).status).toBe(405)
    expect((await atenderComLogin(pedido({ headers: { 'content-type': 'text/plain' } }), opcoes, regra)).status).toBe(415)
  })

  it('corpo grande demais ou JSON quebrado', async () => {
    expect((await atenderComLogin(pedido({ body: JSON.stringify({ x: 'a'.repeat(20_000) }) }), opcoes, regra)).status).toBe(413)
    expect((await atenderComLogin(pedido({ body: '{quebrado' }), opcoes, regra)).status).toBe(400)
  })

  it('CORS só para a origem permitida, nunca "*"', async () => {
    const boa = await atenderComLogin(pedido(), opcoes, regra)
    expect(boa.headers.get('access-control-allow-origin')).toBe(ORIGEM)
    const ruim = await atenderComLogin(pedido({ headers: { origin: 'https://site-malicioso.example' } }), opcoes, regra)
    expect(ruim.headers.get('access-control-allow-origin')).toBeNull()
    const prevoo = await atenderComLogin(new Request('https://x', { method: 'OPTIONS', headers: { origin: 'https://site-malicioso.example' } }), opcoes, regra)
    expect(prevoo.status).toBe(403)
    const prevooBom = await atenderComLogin(new Request('https://x', { method: 'OPTIONS', headers: { origin: ORIGEM } }), opcoes, regra)
    expect(prevooBom.status).toBe(204)
  })

  it('erro interno vira 500 genérico, sem vazar a mensagem', async () => {
    const r = await atenderComLogin(pedido(), opcoes, async () => {
      throw new Error('senha do banco: 12345')
    })
    expect(r.status).toBe(500)
    expect(await r.text()).not.toContain('12345')
    expect(r.headers.get('cache-control')).toBe('no-store')
  })
})

describe('configuração', () => {
  it('"hoje" em Recife: usa a data de referência da demo, valida o formato e respeita o fuso', () => {
    expect(hojeEmRecife(new Date('2026-12-13T01:00:00Z'))).toBe('2026-12-12') // 22h em Recife ainda é dia 12
    expect(hojeEmRecife(new Date('2030-01-01T12:00:00Z'), '2026-12-12')).toBe('2026-12-12')
    expect(() => hojeEmRecife(new Date(), '12/12/2026')).toThrow()
  })
  it('origens: só http(s) explícito, sem coringa', () => {
    expect(lerOrigens('https://a.app, http://localhost:5173, *, javascript:alert(1), https://*.x.com')).toEqual(['https://a.app', 'http://localhost:5173'])
    expect(lerOrigens(undefined)).toEqual([])
  })
})
