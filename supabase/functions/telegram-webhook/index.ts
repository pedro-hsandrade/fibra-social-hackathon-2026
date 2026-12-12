// Edge Function telegram-webhook. O Telegram chama sem login de usuário, por isso publique com
//   supabase functions deploy telegram-webhook --no-verify-jwt
// e registre o webhook com o mesmo segredo (veja supabase/README.md). Quem não manda o cabeçalho
// secreto certo recebe 401 e nada é processado.
// Segredos: TELEGRAM_WEBHOOK_SECRET (32+ caracteres: letras, números, _ e -), TELEGRAM_BOT_TOKEN, RESEND_API_KEY, EMAIL_REMETENTE.

import { createClient } from 'npm:@supabase/supabase-js@2.120.0'
import { criarBancoTelegram } from '../_shared/banco-supabase.ts'
import { segredoConfere } from '../_shared/cron.ts'
import { criarEnviadorResend } from '../_shared/email.ts'
import { lerCorpoJson } from '../_shared/http.ts'
import { criarEnviadorTelegram } from '../_shared/telegram.ts'
import { lerUpdate, tratarMensagem } from '../_shared/telegram-webhook.ts'

const url = Deno.env.get('SUPABASE_URL')
const chaveServidor = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
if (!url || !chaveServidor) throw new Error('SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são obrigatórios.')

const db = createClient(url, chaveServidor, { auth: { persistSession: false, autoRefreshToken: false } })
const banco = criarBancoTelegram(db)
const segredo = Deno.env.get('TELEGRAM_WEBHOOK_SECRET')
const tokenTelegram = Deno.env.get('TELEGRAM_BOT_TOKEN')
const chaveEmail = Deno.env.get('RESEND_API_KEY')
const remetente = Deno.env.get('EMAIL_REMETENTE') ?? 'Capta Certo <onboarding@resend.dev>'
const fetcher = (u: string, i: Parameters<typeof fetch>[1]) => fetch(u, i)
const responder = tokenTelegram ? criarEnviadorTelegram(tokenTelegram, fetcher) : null
const enviarEmail = chaveEmail ? criarEnviadorResend(chaveEmail, remetente, fetcher) : null

const resposta = (status: number, corpo: unknown) =>
  new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } })

Deno.serve(async (req) => {
  if (req.method !== 'POST') return resposta(405, { ok: false })
  if (!segredoConfere(req.headers.get('x-telegram-bot-api-secret-token'), segredo)) return resposta(401, { ok: false })

  const lido = await lerCorpoJson(req, 64 * 1024)
  if (!lido.ok) return resposta(200, { ok: true }) // lixo não deve fazer o Telegram reenviar
  const mensagem = lerUpdate(lido.corpo)
  if (!mensagem) return resposta(200, { ok: true }) // grupo, edição, foto etc.: ignorado

  try {
    await tratarMensagem(mensagem, { banco, responder, enviarEmail, agora: new Date() })
    return resposta(200, { ok: true })
  } catch (e) {
    console.error('erro interno', e instanceof Error ? e.name : typeof e) // sem texto da mensagem nem chat id
    return resposta(500, { ok: false }) // o Telegram tenta de novo; o código é de uso único, então é seguro
  }
})
