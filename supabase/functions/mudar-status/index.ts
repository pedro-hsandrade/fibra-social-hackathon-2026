// Edge Function mudar-status (RN-09). Roda no Deno, dentro do Supabase.
// Segredos (supabase secrets set ...): ORIGENS_PERMITIDAS, RESEND_API_KEY, EMAIL_REMETENTE, DATA_REFERENCIA (só na demo).
// SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY já vêm injetados pelo Supabase. Nada disso fica no repositório.

import { createClient } from 'npm:@supabase/supabase-js@2.120.0'
import { hojeEmRecife, lerOrigens } from '../_shared/ambiente.ts'
import { criarAutenticador, criarBancoMudarStatus } from '../_shared/banco-supabase.ts'
import { criarEnviadorResend } from '../_shared/email.ts'
import { atenderComLogin } from '../_shared/http.ts'
import { lerEntrada, mudarStatus } from '../_shared/mudar-status.ts'

const url = Deno.env.get('SUPABASE_URL')
const chaveServidor = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
if (!url || !chaveServidor) throw new Error('SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são obrigatórios.')

const db = createClient(url, chaveServidor, { auth: { persistSession: false, autoRefreshToken: false } })
const banco = criarBancoMudarStatus(db)
const autenticar = criarAutenticador(db)
const origensPermitidas = lerOrigens(Deno.env.get('ORIGENS_PERMITIDAS'))

const chaveEmail = Deno.env.get('RESEND_API_KEY')
const remetente = Deno.env.get('EMAIL_REMETENTE') ?? 'Capta Certo <onboarding@resend.dev>'
const enviarEmail = chaveEmail ? criarEnviadorResend(chaveEmail, remetente, (u, i) => fetch(u, i)) : null

Deno.serve((req) =>
  atenderComLogin(req, { origensPermitidas, autenticar }, async (identidade, corpo) => {
    const lido = lerEntrada(corpo)
    if (!lido.ok) return { status: 400, corpo: { ok: false, erro: lido.erro } }

    const agora = new Date()
    return mudarStatus(
      { usuarioId: identidade.usuarioId, organizacaoId: identidade.organizacaoId },
      lido.entrada,
      { banco, enviarEmail, hoje: hojeEmRecife(agora, Deno.env.get('DATA_REFERENCIA')), agora, emailDoUsuario: identidade.email },
    )
  }),
)
