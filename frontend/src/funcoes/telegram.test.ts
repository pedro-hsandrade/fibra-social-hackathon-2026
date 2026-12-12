// Testa o vínculo com o Telegram (conectar-telegram + telegram-webhook) contra o banco real (PGlite).
// Não cobre o Telegram nem o Deno de verdade.

import type { PGlite } from '@electric-sql/pglite'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { conectarTelegram, gerarCodigoTelegram, lerEntradaConectar } from '../../../supabase/functions/_shared/conectar-telegram.ts'
import type { EmailFormalizacao } from '../../../supabase/functions/_shared/mudar-status.ts'
import {
  lerUpdate,
  montarEmailConsentimento,
  TEXTO_AJUDA,
  TEXTO_CODIGO_INVALIDO,
  TEXTO_CONECTADO,
  TEXTO_SEM_VINCULO,
  tratarMensagem,
} from '../../../supabase/functions/_shared/telegram-webhook.ts'
import { bancoTelegramPgliteDe, criarBancoDeTeste } from './banco-pglite.ts'

const ORG_A = '00000000-0000-4000-8000-0000000000a0'
const ORG_B = '00000000-0000-4000-8000-0000000000b0'
const USER_A = '00000000-0000-4000-8000-0000000000a1'
const USER_B = '00000000-0000-4000-8000-0000000000b1'
const CHAT_A = 1001
const CHAT_B = 2002
const agora = new Date('2026-12-12T15:00:00Z')

let db: PGlite
const respostas: { chat: number; texto: string }[] = []
const emails: EmailFormalizacao[] = []
const banco = () => bancoTelegramPgliteDe(db, { [USER_A]: 'a@exemplo.org', [USER_B]: 'b@exemplo.org' })
const deps = (extra = {}) => ({
  banco: banco(),
  responder: async (chat: number, texto: string) => void respostas.push({ chat, texto }),
  enviarEmail: async (e: EmailFormalizacao) => void emails.push(e),
  agora,
  ...extra,
})
const linha = async <T>(sql: string, p: unknown[] = []) => (await db.query<T>(sql, p)).rows[0]
const vinculo = (u: string) => linha<{ telegram_chat_id: string | null; telegram_conectado_em: Date | null }>('select telegram_chat_id, telegram_conectado_em from public.avisos_config where usuario_id = $1', [u])
const msg = (chatId: number, texto: string) => ({ chatId, texto })
const codigoPara = async (u: string, o: string) => {
  const codigo = gerarCodigoTelegram()
  await banco().criarCodigo(o, u, codigo)
  return codigo
}

beforeAll(async () => {
  db = await criarBancoDeTeste()
  await db.exec(`
    insert into auth.users values ('${USER_A}'), ('${USER_B}');
    insert into public.organizacoes (id, nome) values ('${ORG_A}', 'A'), ('${ORG_B}', 'B');
    insert into public.membros (usuario_id, organizacao_id) values ('${USER_A}', '${ORG_A}'), ('${USER_B}', '${ORG_B}');
  `)
})

beforeEach(async () => {
  await db.exec(`delete from public.telegram_codigos; delete from public.avisos_config; delete from public.envios;
    insert into public.avisos_config (usuario_id, organizacao_id) values ('${USER_A}', '${ORG_A}'), ('${USER_B}', '${ORG_B}');`)
  respostas.length = 0
  emails.length = 0
})

describe('conectar-telegram (tela Avisos)', () => {
  it('entrada estrita', () => {
    expect(lerEntradaConectar({ acao: 'conectar' })).toMatchObject({ ok: true })
    expect(lerEntradaConectar({ acao: 'desconectar' })).toMatchObject({ ok: true })
    expect(lerEntradaConectar({ acao: 'apagar' })).toMatchObject({ ok: false })
    expect(lerEntradaConectar({ acao: 'conectar', usuario_id: USER_B })).toMatchObject({ ok: false })
    expect(lerEntradaConectar(null)).toMatchObject({ ok: false })
  })

  it('o código é aleatório, longo e só tem caracteres seguros para o link', () => {
    const codigos = new Set(Array.from({ length: 500 }, gerarCodigoTelegram))
    expect(codigos.size).toBe(500)
    for (const c of codigos) expect(c).toMatch(/^[A-Za-z0-9_-]{32}$/)
  })

  it('gera o link do bot e vale 15 minutos; um código novo descarta o anterior', async () => {
    const sessao = { usuarioId: USER_A, organizacaoId: ORG_A }
    const d = { banco: banco(), botUsuario: 'CaptaCertoBot', enviarEmail: null, agora }
    const r1 = await conectarTelegram(sessao, { acao: 'conectar' }, d)
    const r2 = await conectarTelegram(sessao, { acao: 'conectar' }, d)
    expect(r2.corpo.link).toMatch(/^https:\/\/t\.me\/CaptaCertoBot\?start=[A-Za-z0-9_-]{32}$/)
    expect(r1.corpo.link).not.toBe(r2.corpo.link)
    const restam = await db.query<{ expira_em: Date }>('select expira_em from public.telegram_codigos where usuario_id = $1', [USER_A])
    expect(restam.rows).toHaveLength(1)
    const minutos = (restam.rows[0].expira_em.getTime() - Date.now()) / 60000
    expect(minutos).toBeGreaterThan(14)
    expect(minutos).toBeLessThanOrEqual(15)
  })

  it('só mexe no código e no vínculo do próprio usuário', async () => {
    await conectarTelegram({ usuarioId: USER_A, organizacaoId: ORG_A }, { acao: 'conectar' }, { banco: banco(), botUsuario: 'CaptaCertoBot', enviarEmail: null, agora })
    expect((await db.query('select 1 from public.telegram_codigos where usuario_id = $1', [USER_B])).rows).toHaveLength(0)
  })

  it('desconectar pelo app limpa o vínculo e registra a retirada por e-mail', async () => {
    const codigo = await codigoPara(USER_A, ORG_A)
    await tratarMensagem(msg(CHAT_A, `/start ${codigo}`), deps())
    emails.length = 0
    const r = await conectarTelegram({ usuarioId: USER_A, organizacaoId: ORG_A }, { acao: 'desconectar' }, { banco: banco(), botUsuario: 'CaptaCertoBot', enviarEmail: deps().enviarEmail, agora })
    expect(r.corpo).toEqual({ ok: true, estava_conectado: true })
    expect((await vinculo(USER_A)).telegram_chat_id).toBeNull()
    expect(emails[0].assunto).toBe('[Capta Certo] Telegram desconectado')
  })
})

describe('telegram-webhook', () => {
  it('"Iniciar" com o código liga o chat, guarda o consentimento com data e envia o e-mail de registro', async () => {
    const codigo = await codigoPara(USER_A, ORG_A)
    expect(await tratarMensagem(msg(CHAT_A, `/start ${codigo}`), deps())).toBe('conectado')
    const v = await vinculo(USER_A)
    expect(Number(v.telegram_chat_id)).toBe(CHAT_A)
    expect(v.telegram_conectado_em).toBeInstanceOf(Date)
    expect(respostas).toEqual([{ chat: CHAT_A, texto: TEXTO_CONECTADO }])
    expect(emails).toHaveLength(1)
    expect(emails[0]).toMatchObject({ para: 'a@exemplo.org', assunto: '[Capta Certo] Telegram conectado' })
    expect(emails[0].texto).toContain('12/12/2026, 12:00')
    expect(Number((await linha<{ n: string }>(`select count(*) as n from public.envios where chave like 'telegram-conectado:%' and status = 'enviado'`)).n)).toBe(1)
  })

  it('o código vale uma vez só: reusar (do mesmo ou de outro chat) é recusado', async () => {
    const codigo = await codigoPara(USER_A, ORG_A)
    await tratarMensagem(msg(CHAT_A, `/start ${codigo}`), deps())
    respostas.length = 0
    expect(await tratarMensagem(msg(CHAT_B, `/start ${codigo}`), deps())).toBe('recusado')
    expect(respostas[0].texto).toBe(TEXTO_CODIGO_INVALIDO)
    expect(Number((await vinculo(USER_A)).telegram_chat_id)).toBe(CHAT_A) // não foi sequestrado
  })

  it('código expirado ou inventado é recusado e nada muda', async () => {
    const codigo = await codigoPara(USER_A, ORG_A)
    await db.exec(`update public.telegram_codigos set expira_em = now() - interval '1 second'`)
    expect(await tratarMensagem(msg(CHAT_A, `/start ${codigo}`), deps())).toBe('recusado')
    expect(await tratarMensagem(msg(CHAT_A, `/start ${'x'.repeat(32)}`), deps())).toBe('recusado')
    expect((await vinculo(USER_A)).telegram_chat_id).toBeNull()
    expect(emails).toHaveLength(0)
  })

  it('o chat só fica ligado a um usuário: conectar em outra conta desliga a anterior', async () => {
    await tratarMensagem(msg(CHAT_A, `/start ${await codigoPara(USER_A, ORG_A)}`), deps())
    await tratarMensagem(msg(CHAT_A, `/start ${await codigoPara(USER_B, ORG_B)}`), deps())
    expect((await vinculo(USER_A)).telegram_chat_id).toBeNull()
    expect(Number((await vinculo(USER_B)).telegram_chat_id)).toBe(CHAT_A)
  })

  it('/parar desliga, registra a retirada e funciona com o nome do bot; sem vínculo, avisa e não manda e-mail', async () => {
    await tratarMensagem(msg(CHAT_A, `/start@CaptaCertoBot ${await codigoPara(USER_A, ORG_A)}`), deps())
    expect(Number((await vinculo(USER_A)).telegram_chat_id)).toBe(CHAT_A)
    emails.length = 0
    expect(await tratarMensagem(msg(CHAT_A, '/parar@CaptaCertoBot'), deps())).toBe('parado')
    expect((await vinculo(USER_A)).telegram_chat_id).toBeNull()
    expect(emails.map((e) => e.assunto)).toEqual(['[Capta Certo] Telegram desconectado'])

    emails.length = 0
    respostas.length = 0
    await tratarMensagem(msg(CHAT_B, '/parar'), deps())
    expect(respostas[0].texto).toBe(TEXTO_SEM_VINCULO)
    expect(emails).toHaveLength(0)
  })

  it('/parar de um chat não afeta o vínculo de outro usuário', async () => {
    await tratarMensagem(msg(CHAT_B, `/start ${await codigoPara(USER_B, ORG_B)}`), deps())
    await tratarMensagem(msg(CHAT_A, '/parar'), deps())
    expect(Number((await vinculo(USER_B)).telegram_chat_id)).toBe(CHAT_B)
  })

  it('texto qualquer, /start sem código ou com código malformado só mostra a ajuda e não toca no banco', async () => {
    for (const texto of ['oi', '/start', '/start curto', "/start x'; delete from public.avisos_config; --", '/start ' + 'a'.repeat(100)]) {
      expect(await tratarMensagem(msg(CHAT_A, texto), deps())).toBe('ajuda')
    }
    expect(respostas.every((r) => r.texto === TEXTO_AJUDA)).toBe(true)
    expect(Number((await linha<{ n: string }>('select count(*) as n from public.avisos_config')).n)).toBe(2)
  })

  it('falha ao responder ou ao mandar e-mail não desfaz o vínculo; a falha do e-mail fica registrada', async () => {
    const codigo = await codigoPara(USER_A, ORG_A)
    await tratarMensagem(
      msg(CHAT_A, `/start ${codigo}`),
      deps({
        responder: async () => {
          throw new Error('Telegram respondeu 500')
        },
        enviarEmail: async () => {
          throw new Error('Resend respondeu 500')
        },
      }),
    )
    expect(Number((await vinculo(USER_A)).telegram_chat_id)).toBe(CHAT_A)
    expect((await linha<{ status: string; erro: string }>(`select status, erro from public.envios where chave like 'telegram-conectado:%'`))).toEqual({ status: 'falhou', erro: 'Resend respondeu 500' })
  })

  it('as funções de vínculo só executam como service_role', async () => {
    const chamadas = [
      `select public.criar_codigo_telegram('${ORG_A}', '${USER_A}', '${'c'.repeat(32)}')`,
      `select * from public.consumir_codigo_telegram('${'c'.repeat(32)}', 5)`,
      `select * from public.desconectar_telegram('${USER_A}', null)`,
    ]
    for (const papel of ['anon', 'authenticated']) {
      for (const sql of chamadas) {
        await expect(db.exec(`set role ${papel}; ${sql};`).finally(() => db.exec('reset role'))).rejects.toThrow(/permission denied/)
      }
    }
  })
})

describe('leitura do update do Telegram', () => {
  const privado = (extra = {}) => ({ update_id: 1, message: { chat: { id: 123, type: 'private' }, text: '/parar', ...extra } })
  it('aceita só texto em conversa privada', () => {
    expect(lerUpdate(privado())).toEqual({ chatId: 123, texto: '/parar' })
    expect(lerUpdate({ message: { chat: { id: 123, type: 'group' }, text: '/parar' } })).toBeNull()
    expect(lerUpdate({ message: { chat: { id: -100123, type: 'supergroup' }, text: 'x' } })).toBeNull()
    expect(lerUpdate({ edited_message: privado().message })).toBeNull()
    expect(lerUpdate(privado({ text: undefined }))).toBeNull()
    expect(lerUpdate(privado({ text: 'x'.repeat(4097) }))).toBeNull()
    expect(lerUpdate({ message: { chat: { id: '123', type: 'private' }, text: 'x' } })).toBeNull()
    expect(lerUpdate({ message: { chat: { id: 1.5, type: 'private' }, text: 'x' } })).toBeNull()
    expect(lerUpdate(null)).toBeNull()
    expect(lerUpdate([])).toBeNull()
  })
})

describe('e-mail de consentimento', () => {
  it('escapa o que for exibido e traz data e hora de Recife', () => {
    const e = montarEmailConsentimento('a@b.org', 'conectado', agora)
    expect(e.texto).toContain('12/12/2026, 12:00')
    expect(e.assunto).toBe('[Capta Certo] Telegram conectado')
    expect(e.html).not.toMatch(/<script/i)
  })
})
