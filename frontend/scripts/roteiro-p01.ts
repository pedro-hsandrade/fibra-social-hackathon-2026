// Roteiro de teste da P01 contra um Supabase de verdade (migrações aplicadas, carga feita e funções publicadas).
// Mostra ✔ ou ✘ em cada passo. Não imprime senha nem token.
//
// SEGURANÇA
// - Usa só a chave PUBLICÁVEL (anon) e o login de um usuário comum. Recusa chave secreta/service_role.
// - O modo padrão só lê e gera rascunhos (não muda o status da proposta, os documentos nem o orçamento).
// - O modo --completo ALTERA os dados de demonstração (documentos, orçamento e status da P01). Exige confirmar o endereço:
//   --confirmo-host=<xxxx.supabase.co>. Para voltar ao começo, rode de novo a carga (npm run carga).
//
// Uso (veja docs/roteiro-teste-p01.md):
//   SUPABASE_URL=... SUPABASE_ANON_KEY=... TESTE_EMAIL=... TESTE_SENHA=... npm run roteiro:p01
//   ... npm run roteiro:p01 -- --completo --confirmo-host=xxxx.supabase.co

type Obj = Record<string, unknown>
type Resp = { status: number; corpo: unknown }

const args = process.argv.slice(2)
const completo = args.includes('--completo')
const hostConfirmado = args.find((a) => a.startsWith('--confirmo-host='))?.slice('--confirmo-host='.length) ?? ''

function sair(mensagem: string): never {
  console.error(`Erro: ${mensagem}`)
  process.exit(1)
}

const BASE = (process.env.SUPABASE_URL ?? '').trim().replace(/\/+$/, '')
const CHAVE = (process.env.SUPABASE_ANON_KEY ?? '').trim()
const EMAIL = (process.env.TESTE_EMAIL ?? '').trim()
const SENHA = process.env.TESTE_SENHA ?? ''

if (!BASE || !CHAVE || !EMAIL || !SENHA) sair('defina SUPABASE_URL, SUPABASE_ANON_KEY, TESTE_EMAIL e TESTE_SENHA (veja docs/roteiro-teste-p01.md).')
if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(BASE) && !/^http:\/\/127\.0\.0\.1:\d+$/.test(BASE)) sair('SUPABASE_URL deve ser https://<projeto>.supabase.co.')
if (CHAVE.startsWith('sb_secret_')) sair('essa é uma chave SECRETA. Use só a chave publicável (sb_publishable_...). Gire a chave secreta no painel.')
if (CHAVE.startsWith('eyJ')) {
  try {
    const papel = (JSON.parse(Buffer.from(CHAVE.split('.')[1] ?? '', 'base64url').toString('utf-8')) as Obj).role
    if (papel !== 'anon') sair('essa chave não é a anon (publicável). Nunca use service_role aqui.')
  } catch {
    sair('não consegui ler a chave informada; use a chave publicável do painel.')
  }
}
const HOST = new URL(BASE).host
if (completo && hostConfirmado !== HOST) sair(`o modo --completo altera dados. Confirme com --confirmo-host=${HOST}`)

// ---------- Ajudantes ----------

const obj = (v: unknown): Obj => (v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : {})
const lista = (v: unknown): Obj[] => (Array.isArray(v) ? v.map(obj) : [])
const texto = (v: unknown): string => (typeof v === 'string' ? v : '')

async function chamar(metodo: string, caminho: string, o: { corpo?: unknown; token?: string; prefer?: string } = {}): Promise<Resp> {
  const cabecalhos: Record<string, string> = { apikey: CHAVE, 'content-type': 'application/json' }
  if (o.token) cabecalhos.authorization = `Bearer ${o.token}`
  if (o.prefer) cabecalhos.prefer = o.prefer
  try {
    const r = await fetch(BASE + caminho, {
      method: metodo,
      headers: cabecalhos,
      body: o.corpo === undefined ? undefined : JSON.stringify(o.corpo),
      signal: AbortSignal.timeout(90_000),
    })
    const bruto = await r.text()
    let corpo: unknown = null
    try {
      corpo = bruto ? JSON.parse(bruto) : null
    } catch {
      corpo = bruto.slice(0, 200)
    }
    return { status: r.status, corpo }
  } catch (e) {
    return { status: 0, corpo: { erro: e instanceof Error ? e.message : 'falha de rede' } }
  }
}

let falhas = 0
let avisos = 0
function passo(nome: string, ok: boolean, detalhe = '') {
  if (!ok) falhas++
  console.log(`${ok ? '✔' : '✘'} ${nome}${detalhe ? `\n    ${detalhe}` : ''}`)
}
function info(nome: string, detalhe = '') {
  avisos++
  console.log(`ℹ ${nome}${detalhe ? `\n    ${detalhe}` : ''}`)
}
const resumo = (r: Resp) => `HTTP ${r.status} ${JSON.stringify(r.corpo).slice(0, 260)}`

// ---------- Roteiro ----------

async function principal() {
  console.log(`Roteiro da P01 em ${HOST} (${completo ? 'COMPLETO: altera os dados de demonstração' : 'padrão: só leitura e rascunhos'})\n`)

  // 1. Login
  const login = await chamar('POST', '/auth/v1/token?grant_type=password', { corpo: { email: EMAIL, password: SENHA } })
  const token = texto(obj(login.corpo).access_token)
  passo('1. Login do usuário de teste', login.status === 200 && token !== '', login.status === 200 ? '' : `HTTP ${login.status} (confira o e-mail e a senha em Authentication > Users)`)
  if (!token) return

  // 2. Segurança: quem não fez login não lê nada
  const anon = await chamar('GET', '/rest/v1/propostas?select=id')
  passo('2. Sem login, a tabela propostas não entrega dados (RLS)', [401, 403].includes(anon.status) || (anon.status === 200 && lista(anon.corpo).length === 0), resumo(anon))

  // 3. Dados da carga
  const ops = await chamar('GET', '/rest/v1/oportunidades?select=id,codigo', { token })
  passo('3. Carga: 18 oportunidades visíveis para o usuário', ops.status === 200 && lista(ops.corpo).length === 18, `${lista(ops.corpo).length} oportunidades (HTTP ${ops.status})`)

  const p01 = await chamar('GET', '/rest/v1/propostas?codigo=eq.P01&select=id,organizacao_id,status,oportunidade_id,rascunho_revisado', { token })
  const proposta = lista(p01.corpo)[0]
  passo('4. Carga: proposta P01 existe e está "Em preparação"', p01.status === 200 && texto(proposta?.status) === 'Em preparação', `status atual: ${texto(proposta?.status) || resumo(p01)}`)
  if (!proposta) return
  const propostaId = texto(proposta.id)
  const orgId = texto(proposta.organizacao_id)
  const statusAgora = async () => texto(lista((await chamar('GET', `/rest/v1/propostas?id=eq.${propostaId}&select=status`, { token })).corpo)[0]?.status)

  // 5. Funções protegidas
  const semLogin = await chamar('POST', '/functions/v1/gerar-rascunho', { corpo: { proposta_id: propostaId } })
  passo('5. gerar-rascunho sem login recusa (401)', [401, 403].includes(semLogin.status), resumo(semLogin))
  const extra = await chamar('POST', '/functions/v1/gerar-rascunho', { token, corpo: { proposta_id: propostaId, organizacao_id: orgId } })
  passo('6. Campo desconhecido (tentar escolher a organização) é recusado (400)', extra.status === 400, resumo(extra))

  // 7. Rascunho sem IA (plano B, CA-31)
  const semIA = await chamar('POST', '/functions/v1/gerar-rascunho', { token, corpo: { proposta_id: propostaId, sem_ia: true } })
  const rSem = obj(obj(semIA.corpo).rascunho)
  passo('7. CA-31: rascunho sem IA tem as 9 seções, o aviso "Rascunho gerado sem IA" e não muda o status',
    semIA.status === 200 && Object.keys(obj(rSem.secoes)).length === 9 && rSem.semIA === true && (await statusAgora()) === 'Em preparação',
    semIA.status === 200 ? `aviso: ${texto(rSem.aviso)}` : resumo(semIA))

  // 8. Rascunho com a IA (CA-27, CA-30, CA-57)
  const comIA = await chamar('POST', '/functions/v1/gerar-rascunho', { token, corpo: { proposta_id: propostaId } })
  const corpoIA = obj(comIA.corpo)
  const secoes = obj(obj(corpoIA.rascunho).secoes)
  const todoTexto = Object.values(secoes).map(texto).join('\n')
  passo('8. CA-27: rascunho com IA gerado na proposta que já existe (sem criar outra)', comIA.status === 200 && obj(corpoIA.proposta).id === propostaId && obj(corpoIA.proposta).criada === false, comIA.status === 200 ? '' : resumo(comIA))
  if (comIA.status === 200) {
    const usouIA = Array.isArray(corpoIA.secoes_ia) ? corpoIA.secoes_ia.length : 0
    if (usouIA > 0) console.log(`✔ 9. A IA escreveu ${usouIA} de 6 seções de texto`)
    else info('9. A IA NÃO escreveu nenhuma seção (saiu tudo pelo modelo de texto)', `motivos: ${JSON.stringify(corpoIA.secoes_modelo).slice(0, 300)}  (sem ANTHROPIC_API_KEY? limite diário? interruptor "Usar IA" desligado?)`)
    passo('10. CA-30: o rascunho não traz o total inventado de 190 crianças', !/\b190\b/.test(todoTexto))
    passo('11. CA-57: nenhum marcador [NOME_OSC], [CIDADE] ou [UF] sobrou no texto', !/\[(NOME_OSC|CIDADE|UF)\]/.test(todoTexto))
    const pendencias = Array.isArray(corpoIA.pendencias) ? corpoIA.pendencias.length : 0
    info(`Pendências [PREENCHER] no rascunho: ${pendencias}`, 'normal: a coordenação precisa preencher antes de marcar "Pronta para envio"')
  }

  // 12. Regras da máquina de status (RN-09): a P01 ainda não pode ficar "Pronta para envio"
  const pronta = await chamar('POST', '/functions/v1/mudar-status', { token, corpo: { proposta_id: propostaId, para: 'Pronta para envio' } })
  const faltas = Array.isArray(obj(pronta.corpo).faltas) ? (obj(pronta.corpo).faltas as unknown[]).map(texto) : []
  passo('12. RN-09: "Pronta para envio" é bloqueada enquanto faltar documento, orçamento ou revisão', pronta.status === 422 && faltas.length > 0, pronta.status === 422 ? faltas.map((f) => `- ${f}`).join('\n    ') : resumo(pronta))
  const pulo = await chamar('POST', '/functions/v1/mudar-status', { token, corpo: { proposta_id: propostaId, para: 'Aprovada - em execução' } })
  passo('13. RN-09: não dá para pular etapas (Em preparação → Aprovada)', pulo.status === 422, resumo(pulo))
  const campo = await chamar('POST', '/functions/v1/mudar-status', { token, corpo: { proposta_id: propostaId, para: 'Submetida', organizacao_id: orgId } })
  passo('14. mudar-status recusa campo desconhecido (400)', campo.status === 400, resumo(campo))
  passo('15. Depois de tudo, a P01 continua "Em preparação"', (await statusAgora()) === 'Em preparação')

  if (!completo) return

  // ---------- Modo completo: caminho feliz até "Pronta para envio" (altera os dados de demonstração) ----------
  console.log('\n--- Modo completo: alterando os dados de demonstração ---')
  for (const chave of ['estadual', 'fgts']) {
    const r = await chamar('PATCH', `/rest/v1/documentos?chave=eq.${chave}`, { token, prefer: 'return=representation', corpo: { situacao: 'válida', valido_ate: '2027-06-30' } })
    passo(`16. Certidão ${chave} renovada (válida até 30/06/2027)`, r.status === 200 && lista(r.corpo).length > 0, resumo(r))
  }
  const ativ = await chamar('GET', `/rest/v1/atividades_orcamento?proposta_id=eq.${propostaId}&select=id`, { token })
  if (lista(ativ.corpo).length === 0) {
    const novas = await chamar('POST', '/rest/v1/atividades_orcamento', {
      token,
      prefer: 'return=minimal',
      corpo: [
        { organizacao_id: orgId, proposta_id: propostaId, ordem: 1, nome: 'Reforço escolar', descricao: 'Aulas de reforço no contraturno', valor: 30000 },
        { organizacao_id: orgId, proposta_id: propostaId, ordem: 2, nome: 'Oficinas de música', descricao: 'Oficinas semanais de música', valor: 20000 },
      ],
    })
    passo('17. Orçamento por atividade criado (R$ 50.000, dentro da faixa do edital)', novas.status === 201, resumo(novas))
  } else info('17. A P01 já tinha orçamento; mantido')

  const base = await chamar('POST', '/functions/v1/gerar-rascunho', { token, corpo: { proposta_id: propostaId, sem_ia: true } })
  const rascunho = obj(obj(base.corpo).rascunho)
  const preenchidas = Object.fromEntries(Object.entries(obj(rascunho.secoes)).map(([k, v]) => [k, texto(v).replace(/\[PREENCHER[^\]]*\]/g, 'A confirmar com a coordenação')]))
  const salvar = await chamar('PATCH', `/rest/v1/propostas?id=eq.${propostaId}`, {
    token,
    prefer: 'return=representation',
    corpo: { rascunho: { ...rascunho, secoes: preenchidas }, rascunho_revisado: true },
  })
  passo('18. Rascunho regerado, [PREENCHER] resolvido e marcado como "Revisei o rascunho"', base.status === 200 && salvar.status === 200 && lista(salvar.corpo).length > 0, base.status === 200 ? resumo(salvar) : resumo(base))

  const final = await chamar('POST', '/functions/v1/mudar-status', { token, corpo: { proposta_id: propostaId, para: 'Pronta para envio' } })
  const fc = obj(final.corpo)
  passo('19. P01 vai para "Pronta para envio"', final.status === 200 && fc.ok === true, final.status === 200 ? `e-mail de formalização: ${texto(fc.email)}` : `${resumo(final)}\n    (leia as "faltas": o veredito da OP01 precisa ser "Atende")`)

  const volta = await chamar('POST', '/functions/v1/mudar-status', { token, corpo: { proposta_id: propostaId, para: 'Em preparação', motivo: 'Teste do roteiro', confirmou_voltar: true } })
  passo('20. Volta uma etapa com motivo e confirmação, e o histórico registra', volta.status === 200 && (await statusAgora()) === 'Em preparação', resumo(volta))
  const hist = await chamar('GET', `/rest/v1/historico_status?proposta_id=eq.${propostaId}&select=de,para`, { token })
  passo('21. Histórico de status tem as duas mudanças', lista(hist.corpo).length >= 2, `${lista(hist.corpo).length} registros`)
}

await principal()
console.log(`\n${falhas === 0 ? 'Tudo certo' : `${falhas} passo(s) com falha`}${avisos ? `, ${avisos} aviso(s)` : ''}.`)
process.exit(falhas === 0 ? 0 : 1)
