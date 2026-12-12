// Edge Function enviar-resumo-semanal (RN-11A). Mesmas duas formas de chamar do enviar-lembretes:
//   1. pg_cron, toda segunda às 8h de Recife (11h UTC): cabeçalho x-cron-secret -> todas as organizações.
//   2. Botão de demonstração: login do usuário -> só a organização dele.
// Segredos: CRON_SECRET, ORIGENS_PERMITIDAS, RESEND_API_KEY, EMAIL_REMETENTE, APP_URL (endereço do site), DATA_REFERENCIA (só na demo).

import { createClient } from 'npm:@supabase/supabase-js@2.120.0'
import { hojeEmRecife, lerOrigens } from '../_shared/ambiente.ts'
import { criarAutenticador, criarBancoResumo } from '../_shared/banco-supabase.ts'
import { segredoConfere } from '../_shared/cron.ts'
import { criarEnviadorResend } from '../_shared/email.ts'
import { atenderComLogin } from '../_shared/http.ts'
import { enviarResumoSemanal, type DepsResumo } from '../_shared/resumo-semanal.ts'

const url = Deno.env.get('SUPABASE_URL')
const chaveServidor = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
if (!url || !chaveServidor) throw new Error('SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são obrigatórios.')

const db = createClient(url, chaveServidor, { auth: { persistSession: false, autoRefreshToken: false } })
const banco = criarBancoResumo(db)
const autenticar = criarAutenticador(db)
const origensPermitidas = lerOrigens(Deno.env.get('ORIGENS_PERMITIDAS'))
const segredoDoCron = Deno.env.get('CRON_SECRET')
const chaveEmail = Deno.env.get('RESEND_API_KEY')
const remetente = Deno.env.get('EMAIL_REMETENTE') ?? 'Capta Certo <onboarding@resend.dev>'

const dependencias = (): DepsResumo => ({
  banco,
  enviarEmail: chaveEmail ? criarEnviadorResend(chaveEmail, remetente, (u, i) => fetch(u, i)) : null,
  hoje: hojeEmRecife(new Date(), Deno.env.get('DATA_REFERENCIA')),
  linkDoApp: Deno.env.get('APP_URL') ?? null,
})

const json = (status: number, corpo: unknown) =>
  new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } })

Deno.serve(async (req) => {
  const doCron = req.headers.get('x-cron-secret')
  if (doCron !== null) {
    if (req.method !== 'POST') return json(405, { ok: false, erro: 'Método não permitido.' })
    if (!segredoConfere(doCron, segredoDoCron)) return json(401, { ok: false, erro: 'Não autorizado.' })
    try {
      return json(200, { ok: true, resumo: await enviarResumoSemanal(null, dependencias()) })
    } catch (e) {
      console.error('erro interno', e instanceof Error ? e.name : typeof e)
      return json(500, { ok: false, erro: 'Algo deu errado do nosso lado.' })
    }
  }

  return atenderComLogin(req, { origensPermitidas, autenticar }, async (identidade) => ({
    status: 200,
    corpo: { ok: true, resumo: await enviarResumoSemanal(identidade.organizacaoId, dependencias()) },
  }))
})
