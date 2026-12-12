// Carga dos CSVs sintéticos no Supabase (só para a demo e os testes).
//
// SEGURANÇA
// - Roda só na sua máquina e usa a chave service_role, que NUNCA vai para o navegador nem para o repositório.
//   Os valores vêm de variáveis de ambiente (veja o .env.example). Este script não imprime nenhuma chave nem senha.
// - Só mexe na organização de demonstração (id fixo abaixo). Ela é APAGADA e recarregada: o que foi editado nela se perde.
// - Nunca use com dados reais de uma OSC.
// - Antes de apagar, você precisa digitar o endereço do projeto (para não rodar no projeto errado por engano).
//
// Uso:
//   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... DEMO_EMAIL=... DEMO_SENHA=... npm run carga
// Em automação (sem terminal), passe o endereço do projeto: npm run carga -- --confirmo-host=<endereço>

import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { readFileSync } from 'node:fs'
import { createInterface } from 'node:readline/promises'
import { fileURLToPath } from 'node:url'
import { lerCsv, montarCarga, ORDEM_DE_CARGA } from '../src/regras/index.ts'

// Organização de demonstração: o único dado que esta carga apaga.
const ORG_DEMO_ID = '00000000-0000-4000-8000-00000000de30'

function falhar(mensagem: string): never {
  console.error(`Erro: ${mensagem}`)
  process.exit(1)
}

function lerAmbiente() {
  const url = process.env.SUPABASE_URL?.trim() ?? ''
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? ''
  const email = process.env.DEMO_EMAIL?.trim() ?? ''
  const senha = process.env.DEMO_SENHA ?? ''
  if (!url || !chave || !email || !senha) {
    falhar('defina SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, DEMO_EMAIL e DEMO_SENHA no ambiente (veja o .env.example).')
  }
  let host: URL
  try {
    host = new URL(url)
  } catch {
    falhar('SUPABASE_URL não é um endereço válido.')
  }
  const local = ['127.0.0.1', 'localhost'].includes(host.hostname)
  if (!local && (host.protocol !== 'https:' || !host.hostname.endsWith('.supabase.co'))) {
    falhar('SUPABASE_URL precisa ser https://<projeto>.supabase.co (ou um Supabase local).')
  }
  if (senha.length < 12) falhar('DEMO_SENHA precisa ter pelo menos 12 caracteres.')
  return { url, chave, email, senha, host: host.host }
}

async function confirmar(host: string) {
  const arg = process.argv.find((a) => a.startsWith('--confirmo-host='))?.split('=')[1]
  if (arg !== undefined) {
    if (arg !== host) falhar('o endereço informado em --confirmo-host não é o do projeto.')
    return
  }
  if (!process.stdin.isTTY) falhar('sem terminal para confirmar. Use --confirmo-host=<endereço do projeto>.')
  console.log(`\nIsto vai APAGAR e recarregar a organização de demonstração no projeto: ${host}`)
  console.log('Tudo o que foi editado nela será perdido. Não use com dados reais.')
  const leitor = createInterface({ input: process.stdin, output: process.stdout })
  const resposta = (await leitor.question(`Para continuar, digite o endereço do projeto (${host}): `)).trim()
  leitor.close()
  if (resposta !== host) falhar('confirmação não confere. Nada foi alterado.')
}

// Acha o usuário da demo pelo e-mail ou cria (e-mail já confirmado).
async function garantirUsuario(admin: SupabaseClient, email: string, senha: string): Promise<string> {
  for (let pagina = 1; pagina <= 20; pagina++) {
    const { data, error } = await admin.auth.admin.listUsers({ page: pagina, perPage: 200 })
    if (error) falhar(`não foi possível listar usuários (${error.message}).`)
    const achado = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase())
    if (achado) return achado.id
    if (data.users.length < 200) break
  }
  const { data, error } = await admin.auth.admin.createUser({ email, password: senha, email_confirm: true })
  if (error || !data.user) falhar(`não foi possível criar o usuário da demo (${error?.message ?? 'sem detalhe'}).`)
  return data.user.id
}

async function principal() {
  const env = lerAmbiente()
  await confirmar(env.host)

  const admin = createClient(env.url, env.chave, { auth: { persistSession: false, autoRefreshToken: false } })
  const usuarioId = await garantirUsuario(admin, env.email, env.senha)

  const csv = (nome: string) => lerCsv(readFileSync(fileURLToPath(new URL(`../../data/${nome}`, import.meta.url)), 'utf-8'))
  const carga = montarCarga(
    {
      perfil: csv('perfil_osc.csv'),
      documentos: csv('certidoes_documentos.csv'),
      oportunidades: csv('oportunidades_financiamento.csv'),
      propostas: csv('propostas_acompanhamento.csv'),
      historico: csv('historico_projetos.csv'),
      indicadores: csv('indicadores_atendimento.csv'),
    },
    { organizacaoId: ORG_DEMO_ID, usuarioId },
  )
  for (const aviso of carga.avisos) console.warn(`Aviso: ${aviso}`)

  // Limpa só a organização de demonstração (o resto cai junto, por cascata).
  const apagar = await admin.from('organizacoes').delete().eq('id', ORG_DEMO_ID)
  if (apagar.error) falhar(`não foi possível limpar a organização de demonstração (${apagar.error.message}).`)

  for (const tabela of ORDEM_DE_CARGA) {
    const linhas = carga[tabela]
    const { error } = await admin.from(tabela).insert(linhas)
    if (error) falhar(`falha ao gravar "${tabela}" (${error.message}). Rode de novo: a carga recomeça do zero.`)
    console.log(`${tabela}: ${linhas.length} linha(s)`)
  }
  console.log('\nCarga concluída. Entre no app com o e-mail da demo.')
}

principal().catch((e: unknown) => falhar(e instanceof Error ? e.message : 'erro inesperado.'))
