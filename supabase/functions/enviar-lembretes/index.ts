// Edge Function enviar-lembretes (RN-11). Duas formas de chamar:
//   1. pg_cron, todo dia às 8h de Recife: cabeçalho x-cron-secret (segredo CRON_SECRET) -> todas as organizações.
//   2. Botão "Rodar verificação agora": login do usuário -> só a organização dele.
// Segredos: CRON_SECRET (32+ caracteres), ORIGENS_PERMITIDAS, TELEGRAM_BOT_TOKEN, RESEND_API_KEY, EMAIL_REMETENTE,
// DATA_REFERENCIA (só na demo). SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY já vêm injetados. Nada fica no repositório.

import { createClient } from 'npm:@supabase/supabase-js@2.120.0'
import { hojeEmRecife, lerOrigens } from '../_shared/ambiente.ts'
import { criarAutenticador, criarBancoLembretes } from '../_shared/banco-supabase.ts'
import { segredoConfere } from '../_shared/cron.ts'
import { criarEnviadorResend } from '../_shared/email.ts'
import { enviarLembretes, type DepsLembretes } from '../_shared/enviar-lembretes.ts'
import { atenderComLogin } from '../_shared/http.ts'
import { criarEnviadorTelegram } from '../_shared/telegram.ts'

const url = Deno.env.get('SUPABASE_URL')
const chaveServidor = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
if (!url || !chaveServidor) throw new Error('SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são obrigatórios.')

const db = createClient(url, chaveServidor, { auth: { persistSession: false, autoRefreshToken: false } })
const banco = criarBancoLembretes(db)
const autenticar = criarAutenticador(db)
const origensPermitidas = lerOrigens(Deno.env.get('ORIGENS_PERMITIDAS'))
const segredoDoCron = Deno.env.get('CRON_SECRET')

const tokenTelegram = Deno.env.get('TELEGRAM_BOT_TOKEN')
const chaveEmail = Deno.env.get('RESEND_API_KEY')
const remetente = Deno.env.get('EMAIL_REMETENTE') ?? 'Capta Certo <onboarding@resend.dev>'
const fetcher = (u: string, i: Parameters<typeof fetch>[1]) => fetch(u, i)

const dependencias = (): DepsLembretes => ({
  banco,
  enviarTelegram: tokenTelegram ? criarEnviadorTelegram(tokenTelegram, fetcher) : null,
  enviarEmail: chaveEmail ? criarEnviadorResend(chaveEmail, remetente, fetcher) : null,
  hoje: hojeEmRecife(new Date(), Deno.env.get('DATA_REFERENCIA')),
})

const json = (status: number, corpo: unknown) =>
  new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } })

Deno.serve(async (req) => {
  const doCron = req.headers.get('x-cron-secret')
  if (doCron !== null) {
    if (req.method !== 'POST') return json(405, { ok: false, erro: 'Método não permitido.' })
    if (!segredoConfere(doCron, segredoDoCron)) return json(401, { ok: false, erro: 'Não autorizado.' })
    try {
      return json(200, { ok: true, resumo: await enviarLembretes(null, dependencias()) })
    } catch (e) {
      console.error('erro interno', e instanceof Error ? e.name : typeof e)
      return json(500, { ok: false, erro: 'Algo deu errado do nosso lado.' })
    }
  }

  return atenderComLogin(req, { origensPermitidas, autenticar }, async (identidade) => ({
    status: 200,
    corpo: { ok: true, resumo: await enviarLembretes(identidade.organizacaoId, dependencias()) },
  }))
})
