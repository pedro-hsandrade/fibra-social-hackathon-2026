// Testa a Edge Function enviar-lembretes contra o banco real (migrações no PGlite) com envio falso.
// Não cobre o Deno, o pg_cron, o Telegram nem o Resend de verdade.

import type { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { segredoConfere } from '../../../supabase/functions/_shared/cron.ts'
import { criarEnviadorResend, type Fetcher } from '../../../supabase/functions/_shared/email.ts'
import { enviarLembretes, montarItens, type DepsLembretes } from '../../../supabase/functions/_shared/enviar-lembretes.ts'
import { criarEnviadorTelegram } from '../../../supabase/functions/_shared/telegram.ts'
import { lerCsv, montarCarga, ORDEM_DE_CARGA } from '../regras/index.ts'
import { bancoLembretesPgliteDe, criarBancoDeTeste, raiz } from './banco-pglite.ts'

const ORG = '00000000-0000-4000-8000-0000000000d0'
const OUTRA_ORG = '00000000-0000-4000-8000-0000000000d1'
const USUARIO = '00000000-0000-4000-8000-0000000000e0'
const OUTRO_USUARIO = '00000000-0000-4000-8000-0000000000e1'
const CHAT = 777001
const OUTRO_CHAT = 888002
let n = 0
const novoId = () => `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`
const csv = (f: string) => lerCsv(readFileSync(raiz(`data/${f}`), 'utf-8'))

let db: PGlite
const telegram: { chat: number; texto: string }[] = []
const emails: { para: string; assunto: string }[] = []

const deps = (extra: Partial<DepsLembretes> = {}): DepsLembretes => ({
  banco: bancoLembretesPgliteDe(db, { [USUARIO]: 'usuaria@exemplo.org', [OUTRO_USUARIO]: 'outra@exemplo.org' }),
  enviarTelegram: async (chat, texto) => void telegram.push({ chat, texto }),
  enviarEmail: async (m) => void emails.push({ para: m.para, assunto: m.assunto }),
  hoje: '2026-12-12',
  ...extra,
})
const conectarTelegram = (chat: number | null, tipos = '{"inscricao": true, "documento": true, "prestacao": true}') =>
  db.query('update public.avisos_config set telegram_chat_id = $1, tipos_ligados = $2::jsonb where usuario_id = $3', [chat, tipos, USUARIO])
const envios = async () => (await db.query<{ chave: string; canal: string; status: string; tentativas: number }>('select chave, canal, status, tentativas from public.envios order by chave, canal')).rows

beforeAll(async () => {
  db = await criarBancoDeTeste()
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
  // Outra organização, com o próprio documento vencendo e o próprio Telegram.
  await db.exec(`
    insert into public.organizacoes (id, nome) values ('${OUTRA_ORG}', 'Zeta OSC');
    insert into public.membros (usuario_id, organizacao_id) values ('${OUTRO_USUARIO}', '${OUTRA_ORG}');
    insert into public.perfil_osc (organizacao_id, nome, cidade, uf, regiao, ano_fundacao, idade_min, idade_max) values ('${OUTRA_ORG}', 'Zeta', 'Recife', 'PE', 'Nordeste', 2000, 6, 17);
    insert into public.documentos (organizacao_id, chave, nome, situacao, valido_ate) values ('${OUTRA_ORG}', 'federal', 'Certidão da Zeta', 'válida', '2026-12-13');
    insert into public.avisos_config (usuario_id, organizacao_id, telegram_chat_id) values ('${OUTRO_USUARIO}', '${OUTRA_ORG}', ${OUTRO_CHAT});
  `)
})

beforeEach(async () => {
  await db.exec('delete from public.envios')
  await conectarTelegram(CHAT)
  telegram.length = 0
  emails.length = 0
})

describe('enviar-lembretes', () => {
  it('com Telegram conectado: manda cada lembrete devido uma única vez, mesmo rodando de novo', async () => {
    const primeira = await enviarLembretes(ORG, deps())
    expect(primeira).toMatchObject({ organizacoes: 1, enviados: 3, falhas: 0 })
    expect(telegram.map((t) => t.chat)).toEqual([CHAT, CHAT, CHAT])
    const texto = telegram.map((t) => t.texto).join('\n')
    expect(texto).toContain('FGTS')
    expect(texto).toContain('Estaduais')
    expect(texto).toContain('P03')
    expect((await envios()).map((e) => e.chave)).toEqual(['documento:estadual:atrasado', 'documento:fgts:30', 'prestacao:P03:30'])

    const segunda = await enviarLembretes(ORG, deps())
    expect(segunda.enviados).toBe(0)
    expect(telegram).toHaveLength(3)
  })

  it('duas verificações ao mesmo tempo não duplicam nenhum aviso', async () => {
    const [a, b] = await Promise.all([enviarLembretes(ORG, deps()), enviarLembretes(ORG, deps())])
    expect(a.enviados + b.enviados).toBe(3)
    expect(telegram).toHaveLength(3)
  })

  it('sem Telegram conectado: só o crítico sai, por e-mail (reserva); o resto espera', async () => {
    await conectarTelegram(null)
    const r = await enviarLembretes(ORG, deps())
    expect(r).toMatchObject({ enviados: 1, semCanal: 2 })
    expect(telegram).toHaveLength(0)
    expect(emails).toEqual([{ para: 'usuaria@exemplo.org', assunto: expect.stringContaining('Estaduais') }])
    expect((await envios()).map((e) => `${e.chave}/${e.canal}`)).toEqual(['documento:estadual:atrasado/email'])
    // Rodar de novo não repete o e-mail.
    expect((await enviarLembretes(ORG, deps())).enviados).toBe(0)
    expect(emails).toHaveLength(1)
  })

  it('tipo de lembrete desligado: não vai por Telegram, e só o crítico cai no e-mail', async () => {
    await conectarTelegram(CHAT, '{"inscricao": true, "documento": false, "prestacao": true}')
    await enviarLembretes(ORG, deps())
    expect(telegram.map((t) => t.texto).join()).toContain('P03')
    expect(telegram.map((t) => t.texto).join()).not.toContain('FGTS')
    expect(emails).toHaveLength(1) // o documento vencido
  })

  it('usa o e-mail do resumo configurado antes do e-mail da conta', async () => {
    await conectarTelegram(null)
    await db.query(`update public.avisos_config set email_resumo = 'diretoria@exemplo.org' where usuario_id = $1`, [USUARIO])
    await enviarLembretes(ORG, deps())
    expect(emails[0].para).toBe('diretoria@exemplo.org')
    await db.query('update public.avisos_config set email_resumo = null where usuario_id = $1', [USUARIO])
  })

  it('sem chave de Telegram/e-mail no servidor: nada é enviado nem marcado como enviado', async () => {
    const r = await enviarLembretes(ORG, deps({ enviarTelegram: null, enviarEmail: null }))
    expect(r.enviados).toBe(0)
    expect(await envios()).toEqual([])
    // Quando a chave aparecer, os avisos saem (nada ficou "queimado").
    expect((await enviarLembretes(ORG, deps())).enviados).toBe(3)
  })

  it('falha de envio: tenta de novo nas próximas verificações, no máximo 3 vezes, e registra', async () => {
    let chamadas = 0
    const falho = deps({
      enviarTelegram: async () => {
        chamadas++
        throw new Error('Telegram respondeu 500')
      },
    })
    expect((await enviarLembretes(ORG, falho)).falhas).toBe(3)
    expect(await envios()).toEqual(expect.arrayContaining([expect.objectContaining({ status: 'falhou', tentativas: 1 })]))
    await enviarLembretes(ORG, falho)
    await enviarLembretes(ORG, falho)
    expect(chamadas).toBe(9)
    await enviarLembretes(ORG, falho) // esgotou: não tenta mais
    expect(chamadas).toBe(9)
    expect((await envios()).every((e) => e.status === 'falhou' && e.tentativas === 3)).toBe(true)
  })

  it('uma organização nunca recebe o aviso da outra', async () => {
    const r = await enviarLembretes(OUTRA_ORG, deps())
    expect(r).toMatchObject({ organizacoes: 1, enviados: 1 })
    expect(telegram).toHaveLength(1)
    expect(telegram[0].chat).toBe(OUTRO_CHAT)
    expect(telegram[0].texto).toContain('Zeta')
    expect(telegram[0].texto).not.toContain('FGTS')
  })

  it('o agendador (todas as organizações) atende cada uma no seu próprio chat', async () => {
    const r = await enviarLembretes(null, deps())
    expect(r.organizacoes).toBe(2)
    expect(telegram.filter((t) => t.chat === OUTRO_CHAT)).toHaveLength(1)
    expect(telegram.filter((t) => t.chat === CHAT)).toHaveLength(3)
  })

  it('uma organização que dá erro não impede as outras', async () => {
    const base = deps()
    const quebrado = {
      ...base,
      banco: {
        ...base.banco,
        documentos: async (org: string) => {
          if (org === ORG) throw new Error('banco fora do ar')
          return base.banco.documentos(org)
        },
      },
    }
    const r = await enviarLembretes(null, quebrado)
    expect(r.falhas).toBe(1)
    expect(telegram.filter((t) => t.chat === OUTRO_CHAT)).toHaveLength(1)
  })

  it('reserva em andamento não é retomada na hora, só depois de 10 minutos (caso a função tenha caído)', async () => {
    const banco = deps().banco
    expect(await banco.reservarEnvio(ORG, 'teste:X:1', 'email')).toBe(1)
    expect(await banco.reservarEnvio(ORG, 'teste:X:1', 'email')).toBeNull() // outra execução ainda está enviando
    await db.exec(`update public.envios set tentado_em = now() - interval '11 minutes' where chave = 'teste:X:1'`)
    expect(await banco.reservarEnvio(ORG, 'teste:X:1', 'email')).toBe(2)
    await banco.concluirEnvio(ORG, 'teste:X:1', 'email', { status: 'enviado', erro: null })
    expect(await banco.reservarEnvio(ORG, 'teste:X:1', 'email')).toBeNull() // já enviado: nunca mais
  })

  it('não deixa a função de reserva ser chamada por usuário logado nem anônimo', async () => {
    for (const papel of ['anon', 'authenticated']) {
      await expect(
        db.exec(`set role ${papel}; select public.reservar_envio('${ORG}', 'x', 'email');`).finally(() => db.exec('reset role')),
      ).rejects.toThrow(/permission denied/)
    }
  })
})

describe('montarItens', () => {
  const op = (id: string, extra = {}) => ({ id, codigo: id.toUpperCase(), nome: `Edital ${id}`, prazo_data: '2026-12-15', acompanhando: false, ...extra })
  const proposta = (status: string, oportunidade_id: string | null, extra = {}) => ({
    codigo: 'P1',
    status,
    oportunidade_id,
    prazo_prestacao_contas: null,
    data_entrega_prestacao: null,
    ...extra,
  })
  const ativo = (itens: ReturnType<typeof montarItens>, id: string) => itens.find((i) => i.tipo === 'inscricao' && i.id === id)?.ativo

  it('inscrição só conta se acompanhada ou com proposta ativa, e some depois de submetida', () => {
    const itens = montarItens(
      [],
      [op('a'), op('b', { acompanhando: true }), op('c'), op('d', { acompanhando: true }), op('e')],
      [proposta('Em preparação', 'c'), proposta('Submetida', 'd'), proposta('Arquivada', 'e')],
    )
    expect(ativo(itens, 'A')).toBe(false) // sem acompanhar e sem proposta
    expect(ativo(itens, 'B')).toBe(true) // acompanhada
    expect(ativo(itens, 'C')).toBe(true) // proposta ativa
    expect(ativo(itens, 'D')).toBe(false) // já submetida: a inscrição foi feita
    expect(ativo(itens, 'E')).toBe(false) // proposta arquivada não conta
  })

  it('prestação de contas só para proposta em execução e ainda sem entrega', () => {
    const itens = montarItens(
      [],
      [],
      [
        proposta('Aprovada - em execução', null, { codigo: 'P3', prazo_prestacao_contas: '2026-12-31' }),
        proposta('Aprovada - em execução', null, { codigo: 'P4', prazo_prestacao_contas: '2026-12-31', data_entrega_prestacao: '2026-12-01' }),
        proposta('Submetida', null, { codigo: 'P5', prazo_prestacao_contas: '2026-12-31' }),
      ],
    )
    expect(itens.map((i) => i.id)).toEqual(['P3'])
  })

  it('documento sem validade (estatuto, ata) não gera aviso', () => {
    expect(montarItens([{ chave: null, nome: 'Estatuto social', valido_ate: null }], [], [])).toEqual([])
  })
})

describe('segredos nunca vazam', () => {
  it('segredo do agendador: tempo constante, mínimo de 32 caracteres, vazio nunca passa', () => {
    const segredo = 's'.repeat(40)
    expect(segredoConfere(segredo, segredo)).toBe(true)
    expect(segredoConfere(segredo + 'x', segredo)).toBe(false)
    expect(segredoConfere('s'.repeat(39), segredo)).toBe(false)
    expect(segredoConfere(null, segredo)).toBe(false)
    expect(segredoConfere('', '')).toBe(false)
    expect(segredoConfere('curto', 'curto')).toBe(false) // segredo fraco configurado = recusa tudo
    expect(segredoConfere('qualquer', undefined)).toBe(false)
  })

  it('erro do Telegram e do Resend não contém o token nem a chave', async () => {
    const respostaRuim: Fetcher = async () => ({ ok: false, status: 401 })
    const erroTelegram = await criarEnviadorTelegram('123456:TOKEN-SECRETO', respostaRuim)(1, 'oi').catch((e: Error) => e.message)
    expect(erroTelegram).toBe('Telegram respondeu 401')
    const erroResend = await criarEnviadorResend('re_CHAVE_SECRETA', 'a <a@b.c>', respostaRuim)({ para: 'x@y.z', assunto: 'a', texto: 'b', html: 'c' }).catch((e: Error) => e.message)
    expect(erroResend).toBe('Resend respondeu 401')
  })

  it('o Telegram recebe texto puro (sem parse_mode) e o Resend recebe a chave só no cabeçalho', async () => {
    const vistos: { url: string; init: Parameters<Fetcher>[1] }[] = []
    const registrar: Fetcher = async (url, init) => {
      vistos.push({ url, init })
      return { ok: true, status: 200 }
    }
    await criarEnviadorTelegram('T', registrar)(5, '<b>oi</b> [x](http://y)')
    await criarEnviadorResend('K', 'a <a@b.c>', registrar)({ para: 'x@y.z', assunto: 'a', texto: 'b', html: 'c' })
    expect(JSON.parse(vistos[0].init.body)).not.toHaveProperty('parse_mode')
    expect(vistos[1].init.body).not.toContain('K')
    expect(vistos[1].init.headers.Authorization).toBe('Bearer K')
  })
})
