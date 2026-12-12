// Edge Function conectar-telegram: a tela Avisos pede o link "Conectar Telegram" ou desconecta.
// Segredos: ORIGENS_PERMITIDAS, TELEGRAM_BOT_USERNAME (público, sem @), RESEND_API_KEY, EMAIL_REMETENTE.

import { createClient } from 'npm:@supabase/supabase-js@2.120.0'
import { lerOrigens } from '../_shared/ambiente.ts'
import { criarAutenticador, criarBancoTelegram } from '../_shared/banco-supabase.ts'
import { conectarTelegram, lerEntradaConectar } from '../_shared/conectar-telegram.ts'
import { criarEnviadorResend } from '../_shared/email.ts'
import { atenderComLogin } from '../_shared/http.ts'

const url = Deno.env.get('SUPABASE_URL')
const chaveServidor = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
const botUsuario = Deno.env.get('TELEGRAM_BOT_USERNAME') ?? ''
if (!url || !chaveServidor) throw new Error('SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são obrigatórios.')
if (!/^[A-Za-z0-9_]{5,32}$/.test(botUsuario)) throw new Error('TELEGRAM_BOT_USERNAME inválido (use o nome do bot, sem @).')

const db = createClient(url, chaveServidor, { auth: { persistSession: false, autoRefreshToken: false } })
const banco = criarBancoTelegram(db)
const autenticar = criarAutenticador(db)
const origensPermitidas = lerOrigens(Deno.env.get('ORIGENS_PERMITIDAS'))
const chaveEmail = Deno.env.get('RESEND_API_KEY')
const remetente = Deno.env.get('EMAIL_REMETENTE') ?? 'Capta Certo <onboarding@resend.dev>'
const enviarEmail = chaveEmail ? criarEnviadorResend(chaveEmail, remetente, (u, i) => fetch(u, i)) : null

Deno.serve((req) =>
  atenderComLogin(req, { origensPermitidas, autenticar, limiteBytes: 1024 }, async (identidade, corpo) => {
    const lido = lerEntradaConectar(corpo)
    if (!lido.ok) return { status: 400, corpo: { ok: false, erro: lido.erro } }
    return conectarTelegram({ usuarioId: identidade.usuarioId, organizacaoId: identidade.organizacaoId }, lido.entrada, {
      banco,
      botUsuario,
      enviarEmail,
      agora: new Date(),
    })
  }),
)
