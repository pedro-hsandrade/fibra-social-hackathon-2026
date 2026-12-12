// Edge Function gerar-rascunho (RN-07): redige o rascunho com o Claude e, se a IA não puder, pelo modelo de texto.
// Segredos: ANTHROPIC_API_KEY (sem ela, tudo sai pelo modelo de texto), MODELO_IA (opcional, padrão claude-haiku-5-5),
// ORIGENS_PERMITIDAS, LIMITE_GERACOES_DIA (opcional, padrão 30),
// DATA_REFERENCIA (só na demo). SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY já vêm injetados. Nada fica no repositório.

import { createClient } from 'npm:@supabase/supabase-js@2.120.0'
import { hojeEmRecife, lerOrigens } from '../_shared/ambiente.ts'
import { criarAutenticador, criarBancoRascunho } from '../_shared/banco-supabase.ts'
import { criarGeradorClaude } from '../_shared/claude.ts'
import { gerarRascunhoDaProposta, lerEntradaRascunho } from '../_shared/gerar-rascunho.ts'
import { atenderComLogin } from '../_shared/http.ts'
import { escolherModelo } from '../_shared/modelo-ia.ts'

const url = Deno.env.get('SUPABASE_URL')
const chaveServidor = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
if (!url || !chaveServidor) throw new Error('SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são obrigatórios.')

const db = createClient(url, chaveServidor, { auth: { persistSession: false, autoRefreshToken: false } })
const banco = criarBancoRascunho(db)
const autenticar = criarAutenticador(db)
const origensPermitidas = lerOrigens(Deno.env.get('ORIGENS_PERMITIDAS'))
const chaveIA = Deno.env.get('ANTHROPIC_API_KEY')
const gerarTexto = chaveIA ? criarGeradorClaude(chaveIA, escolherModelo(Deno.env.get('MODELO_IA'))) : null
const limiteConfigurado = Number(Deno.env.get('LIMITE_GERACOES_DIA'))
const limiteDiario = Number.isInteger(limiteConfigurado) && limiteConfigurado > 0 ? limiteConfigurado : 30

Deno.serve((req) =>
  atenderComLogin(req, { origensPermitidas, autenticar, limiteBytes: 2048 }, async (identidade, corpo) => {
    const lido = lerEntradaRascunho(corpo)
    if (!lido.ok) return { status: 400, corpo: { ok: false, erro: lido.erro } }
    return gerarRascunhoDaProposta({ usuarioId: identidade.usuarioId, organizacaoId: identidade.organizacaoId }, lido.entrada, {
      banco,
      gerarTexto,
      hoje: hojeEmRecife(new Date(), Deno.env.get('DATA_REFERENCIA')),
      limiteDiario,
    })
  }),
)
