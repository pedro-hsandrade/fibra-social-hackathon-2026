// Camada HTTP comum das Edge Functions chamadas pelo app (com login): CORS fechado, método e tipo
// de conteúdo conferidos, corpo com limite de tamanho, autenticação obrigatória e erros sem vazar detalhes.

export interface IdentidadeVerificada {
  usuarioId: string
  email: string | null
  organizacaoId: string | null // null = usuário sem organização
}

// Recebe o token JWT e devolve quem é (já verificado pelo servidor de autenticação) ou null.
export type Autenticador = (token: string) => Promise<IdentidadeVerificada | null>

export interface OpcoesHttp {
  origensPermitidas: string[] // ex.: ["https://capta-certo.vercel.app"]
  autenticar: Autenticador
  limiteBytes?: number
}

const CABECALHOS_BASE: Record<string, string> = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
}

// Só devolve a origem se estiver na lista. Nunca "*": a resposta carrega dados da OSC.
export function origemPermitida(origem: string | null, permitidas: string[]): string | null {
  return origem !== null && permitidas.includes(origem) ? origem : null
}

function cabecalhos(origem: string | null, permitidas: string[]): Headers {
  const h = new Headers(CABECALHOS_BASE)
  const ok = origemPermitida(origem, permitidas)
  if (ok) {
    h.set('Access-Control-Allow-Origin', ok)
    h.set('Access-Control-Allow-Headers', 'authorization, content-type')
    h.set('Access-Control-Allow-Methods', 'POST, OPTIONS')
    h.set('Access-Control-Max-Age', '600')
    h.append('Vary', 'Origin')
  }
  return h
}

export function responder(status: number, corpo: unknown, origem: string | null, permitidas: string[]): Response {
  return new Response(JSON.stringify(corpo), { status, headers: cabecalhos(origem, permitidas) })
}

// Lê o corpo sem passar do limite, mesmo que o Content-Length falte ou minta.
export async function lerCorpoJson(req: Request, limite: number): Promise<{ ok: true; corpo: unknown } | { ok: false; status: 400 | 413; erro: string }> {
  const declarado = Number(req.headers.get('content-length') ?? '0')
  if (Number.isFinite(declarado) && declarado > limite) return { ok: false, status: 413, erro: 'Corpo grande demais.' }
  if (!req.body) return { ok: false, status: 400, erro: 'Corpo vazio.' }

  const leitor = req.body.getReader()
  const pedacos: Uint8Array[] = []
  let total = 0
  for (;;) {
    const { done, value } = await leitor.read()
    if (done) break
    total += value.byteLength
    if (total > limite) {
      await leitor.cancel()
      return { ok: false, status: 413, erro: 'Corpo grande demais.' }
    }
    pedacos.push(value)
  }
  const bytes = new Uint8Array(total)
  let pos = 0
  for (const p of pedacos) {
    bytes.set(p, pos)
    pos += p.byteLength
  }
  try {
    return { ok: true, corpo: JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)) }
  } catch {
    return { ok: false, status: 400, erro: 'JSON inválido.' }
  }
}

export interface RespostaDeNegocio {
  status: number
  corpo: unknown
}

// Fluxo padrão: OPTIONS -> POST -> login -> corpo -> regra de negócio. Qualquer exceção vira 500 genérico.
export async function atenderComLogin(
  req: Request,
  opcoes: OpcoesHttp,
  regra: (identidade: IdentidadeVerificada & { organizacaoId: string }, corpo: unknown) => Promise<RespostaDeNegocio>,
): Promise<Response> {
  const origem = req.headers.get('origin')
  const permitidas = opcoes.origensPermitidas
  const resp = (status: number, corpo: unknown) => responder(status, corpo, origem, permitidas)

  if (req.method === 'OPTIONS') {
    // Pré-voo: só responde bem para origem permitida.
    return new Response(null, { status: origemPermitida(origem, permitidas) ? 204 : 403, headers: cabecalhos(origem, permitidas) })
  }
  if (req.method !== 'POST') return resp(405, { ok: false, erro: 'Método não permitido.' })

  const tipo = (req.headers.get('content-type') ?? '').toLowerCase()
  if (!tipo.startsWith('application/json')) return resp(415, { ok: false, erro: 'Envie application/json.' })

  const autorizacao = req.headers.get('authorization') ?? ''
  const token = /^Bearer ([A-Za-z0-9._~+/=-]{20,4096})$/.exec(autorizacao)?.[1]
  if (!token) return resp(401, { ok: false, erro: 'Entre na sua conta para continuar.' })

  try {
    const identidade = await opcoes.autenticar(token)
    if (!identidade) return resp(401, { ok: false, erro: 'Sessão inválida ou expirada. Entre de novo.' })
    if (!identidade.organizacaoId) return resp(403, { ok: false, erro: 'Seu usuário não está ligado a uma organização.' })

    const lido = await lerCorpoJson(req, opcoes.limiteBytes ?? 16 * 1024)
    if (!lido.ok) return resp(lido.status, { ok: false, erro: lido.erro })

    const r = await regra({ ...identidade, organizacaoId: identidade.organizacaoId }, lido.corpo)
    return resp(r.status, r.corpo)
  } catch (e) {
    // Nada de dados da requisição no log, só o tipo do erro.
    console.error('erro interno', e instanceof Error ? e.name : typeof e)
    return resp(500, { ok: false, erro: 'Algo deu errado do nosso lado. Tente de novo em instantes.' })
  }
}
