// npm run dev:simulado
//
// Sobe um "Supabase de mentira" na sua máquina (dados dos CSVs do desafio, só em memória) e o Vite apontando para ele.
// Serve para testar login, telas e botões SEM o banco real. Não substitui o `npm run dev`.
//
// - Qualquer e-mail e senha entram (menos senha vazia). Nada é enviado para a internet.
// - O que você edita fica só na memória: ao parar (Ctrl+C) e subir de novo, volta ao início.
// - A geração do rascunho usa o modelo de texto das regras (sem IA). O Telegram só devolve um link de exemplo.
// - Não lê o frontend/.env: define as variáveis VITE_* só para este processo.

import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import {
  analisarOportunidade,
  AVISO_SEM_IA,
  checklistCompleto,
  gerarChecklist,
  gerarRascunho,
  lerCsv,
  listarPreencher,
  montarCarga,
  regerarSecao,
  textoCompleto,
  validarOrcamento,
  validarTransicao,
  type Rascunho,
  type SecaoId,
  type StatusProposta,
} from '../src/regras/index.ts'
import {
  atividadeDe,
  documentoDe,
  evidenciaDe,
  indicadorDe,
  oportunidadeDe,
  perfilDe,
  projetoDe,
} from '../../supabase/functions/_shared/linhas.ts'

const PORTA_FALSA = 54399
const HOJE = '2026-12-12'
const ORG = '00000000-0000-4000-8000-00000000de30'
const USUARIO = '11111111-1111-4111-8111-111111111111'

type Linha = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any

// ---------- Dados ----------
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
  { organizacaoId: ORG, usuarioId: USUARIO },
)
const tabelas: Record<string, Linha[]> = {
  perfil_osc: carga.perfil_osc,
  documentos: carga.documentos,
  oportunidades: carga.oportunidades,
  propostas: carga.propostas.map((p) => ({ rascunho: {}, rascunho_revisado: false, rascunho_sem_ia: false, ...p })),
  evidencias: carga.evidencias,
  historico_projetos: carga.historico_projetos,
  indicadores_atendimento: carga.indicadores_atendimento,
  avisos_config: carga.avisos_config,
  atividades_orcamento: [],
  historico_status: [],
}
const novoId = () => crypto.randomUUID()

// ---------- Mini PostgREST ----------
function filtrar(linhas: Linha[], params: URLSearchParams): Linha[] {
  let r = linhas
  for (const [campo, valor] of params) {
    if (['select', 'order', 'limit', 'offset', 'columns'].includes(campo)) continue
    if (valor.startsWith('eq.')) r = r.filter((l) => String(l[campo]) === valor.slice(3))
  }
  const ordem = params.get('order')
  if (ordem) {
    const [col, dir] = ordem.split('.')
    r = [...r].sort((a, b) => String(a[col] ?? '').localeCompare(String(b[col] ?? ''), 'pt-BR', { numeric: true }) * (dir === 'desc' ? -1 : 1))
  }
  return r
}

// ---------- Funções (cópia enxuta das Edge Functions, com as MESMAS regras) ----------
const propostaPorId = (id: string) => tabelas.propostas.find((p) => p.id === id)
const opPorId = (id: string) => tabelas.oportunidades.find((o) => o.id === id)

function dadosDoRascunho(p: Linha) {
  const op = opPorId(p.oportunidade_id)
  return {
    perfil: perfilDe(tabelas.perfil_osc[0] as never),
    oportunidade: oportunidadeDe(op as never),
    atividades: tabelas.atividades_orcamento.filter((a) => a.proposta_id === p.id).map((a) => atividadeDe(a as never)),
    indicadores: tabelas.indicadores_atendimento.map((i) => indicadorDe(i as never)),
    historico: tabelas.historico_projetos.map((h) => projetoDe(h as never)),
    hoje: HOJE,
  }
}

function gerarRascunhoFn(corpo: Linha): { status: number; corpo: Linha } {
  let p = corpo.proposta_id ? propostaPorId(corpo.proposta_id) : undefined
  let criada = false
  if (!p) {
    const op = opPorId(corpo.oportunidade_id)
    if (!op) return { status: 404, corpo: { ok: false, erro: 'Oportunidade não encontrada.' } }
    p = tabelas.propostas.find((x) => x.oportunidade_id === op.id && !['Reprovada', 'Concluída', 'Arquivada'].includes(x.status))
    if (!p) {
      const n = Math.max(0, ...tabelas.propostas.map((x) => Number(String(x.codigo).slice(1)) || 0)) + 1
      p = {
        id: novoId(), organizacao_id: ORG, codigo: `P${String(n).padStart(2, '0')}`, oportunidade_id: op.id, titulo: op.nome, status: 'Em preparação',
        responsavel: null, observacao: null, data_submissao: null, resultado_previsto_em: null, prazo_prestacao_contas: null, data_entrega_prestacao: null,
        rascunho: {}, rascunho_sem_ia: false, rascunho_revisado: false,
      }
      tabelas.propostas.push(p)
      criada = true
    }
  }
  if (!['Ideia', 'Em preparação'].includes(p.status)) return { status: 409, corpo: { ok: false, erro: 'A proposta não está mais em preparação.' } }
  const dados = dadosDoRascunho(p)
  const base = (p.rascunho?.secoes ? p.rascunho : gerarRascunho(dados)) as Rascunho
  const rascunho = corpo.secao ? regerarSecao(base, corpo.secao as SecaoId, dados) : gerarRascunho(dados)
  p.rascunho = { ...rascunho, aviso: rascunho.aviso ?? AVISO_SEM_IA }
  p.rascunho_sem_ia = true
  p.rascunho_revisado = false
  return {
    status: 200,
    corpo: { ok: true, proposta: { id: p.id, codigo: p.codigo, criada }, rascunho: p.rascunho, secoes_ia: [], secoes_modelo: [], pendencias: listarPreencher(textoCompleto(rascunho)) },
  }
}

function mudarStatusFn(corpo: Linha): { status: number; corpo: Linha } {
  const p = propostaPorId(corpo.proposta_id)
  if (!p) return { status: 404, corpo: { ok: false, erro: 'Proposta não encontrada.' } }
  const de = p.status as StatusProposta
  const para = corpo.para as StatusProposta
  const op = p.oportunidade_id ? opPorId(p.oportunidade_id) : undefined
  const atividades = tabelas.atividades_orcamento.filter((a) => a.proposta_id === p.id)
  const evidencias = tabelas.evidencias.filter((e) => e.proposta_id === p.id)
  const dataSubmissao = corpo.data_submissao || p.data_submissao
  const prazoPrestacao = corpo.prazo_prestacao_contas || p.prazo_prestacao_contas
  const dataEntrega = corpo.data_entrega_prestacao || p.data_entrega_prestacao
  const opRegras = op ? oportunidadeDe(op as never) : null
  const secoes = (p.rascunho?.secoes ?? {}) as Record<string, string>
  const veredito =
    opRegras && para === 'Pronta para envio'
      ? analisarOportunidade(opRegras, perfilDe(tabelas.perfil_osc[0] as never), tabelas.documentos.map((d) => documentoDe(d as never)), HOJE).veredito
      : undefined
  const decisao = validarTransicao({
    de,
    para,
    hoje: HOJE,
    oportunidadeId: p.oportunidade_id,
    motivo: corpo.motivo,
    confirmouVoltar: corpo.confirmou_voltar === true,
    rascunhoTexto: Object.values(secoes).join('\n'),
    rascunhoRevisado: p.rascunho_revisado,
    vereditoOportunidade: veredito,
    orcamento: validarOrcamento(atividades.map((a) => atividadeDe(a as never)), opRegras ?? { valorMin: null, valorMax: null, contrapartidaPct: null }),
    dataSubmissao,
    prazoInscricao: opRegras?.prazo.tipo === 'data' ? opRegras.prazo.data : null,
    prazoPrestacaoContas: prazoPrestacao,
    dataEntregaPrestacao: dataEntrega,
    checklistCompleto: checklistCompleto(evidencias.map((e) => evidenciaDe(e as never))),
  })
  if (!decisao.ok) return { status: 422, corpo: { ok: false, erro: 'A mudança não passou nas regras.', faltas: decisao.faltas } }
  Object.assign(p, { status: para, data_submissao: dataSubmissao ?? null, prazo_prestacao_contas: prazoPrestacao ?? null, data_entrega_prestacao: dataEntrega ?? null })
  tabelas.historico_status.push({ id: novoId(), proposta_id: p.id, de, para, motivo: corpo.motivo ?? null, criado_em: new Date().toISOString() })
  if (para === 'Aprovada - em execução') {
    for (const i of gerarChecklist(atividades.map((a) => a.nome))) {
      tabelas.evidencias.push({ id: novoId(), organizacao_id: ORG, proposta_id: p.id, chave: i.id, escopo: i.escopo, atividade: i.atividade, descricao: i.descricao, obrigatorio: i.obrigatorio, coletado: false, observacao: '' })
    }
  }
  return { status: 200, corpo: { ok: true, de, para, avisos: decisao.avisos, email: 'nao_configurado' } }
}

function telegramFn(corpo: Linha): { status: number; corpo: Linha } {
  const cfg = tabelas.avisos_config[0]
  if (corpo.acao === 'desconectar' && cfg) Object.assign(cfg, { telegram_chat_id: null, telegram_conectado_em: null })
  return { status: 200, corpo: { ok: true, link: 'https://t.me/exemplo_bot?start=simulado', expira_em: new Date(Date.now() + 15 * 60000).toISOString() } }
}

// ---------- Servidor ----------
const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url')
const jwt = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: USUARIO, role: 'authenticated', exp: 4102444800, aud: 'authenticated' })}.simulado`
const usuario = { id: USUARIO, aud: 'authenticated', role: 'authenticated', email: 'demo@exemplo.org', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' }
const sessao = { access_token: jwt, token_type: 'bearer', expires_in: 3600, expires_at: 4102444800, refresh_token: 'simulado', user: usuario }

createServer((req, res) => {
  const h = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*', 'Content-Type': 'application/json' }
  const responder = (status: number, dados?: unknown) => {
    res.writeHead(status, h)
    res.end(dados === undefined ? undefined : JSON.stringify(dados))
  }
  if (req.method === 'OPTIONS') return responder(204)
  let texto = ''
  req.on('data', (c) => (texto += c))
  req.on('end', () => {
    const u = new URL(req.url ?? '/', 'http://simulado')
    let corpo: Linha = {}
    try {
      corpo = texto ? JSON.parse(texto) : {}
    } catch {
      return responder(400, { message: 'JSON inválido' })
    }

    if (u.pathname.startsWith('/auth/v1/token')) {
      return corpo.password ? responder(200, sessao) : responder(400, { error: 'invalid_grant', error_description: 'Senha vazia' })
    }
    if (u.pathname === '/auth/v1/user') return responder(200, usuario)
    if (u.pathname === '/auth/v1/logout') return responder(204)

    if (u.pathname.startsWith('/rest/v1/')) {
      const nome = u.pathname.split('/').pop() ?? ''
      const tabela = tabelas[nome]
      if (!tabela) return responder(404, { message: `Tabela ${nome} não existe no simulado` })
      if (req.method === 'GET') {
        const linhas = filtrar(tabela, u.searchParams)
        if ((req.headers.accept ?? '').includes('pgrst.object')) {
          if (linhas.length === 1) return responder(200, linhas[0])
          return responder(406, { code: 'PGRST116', details: `The result contains ${linhas.length} rows`, message: 'JSON object requested, multiple (or no) rows returned' })
        }
        return responder(200, linhas)
      }
      if (req.method === 'PATCH') {
        for (const l of filtrar(tabela, u.searchParams)) Object.assign(l, corpo)
        return responder(204)
      }
      if (req.method === 'DELETE') {
        const fora = new Set(filtrar(tabela, u.searchParams))
        tabelas[nome] = tabela.filter((l) => !fora.has(l))
        return responder(204)
      }
      if (req.method === 'POST') {
        for (const l of Array.isArray(corpo) ? corpo : [corpo]) tabela.push({ id: novoId(), ...l })
        return responder(201)
      }
    }

    if (u.pathname.startsWith('/functions/v1/')) {
      const fn = u.pathname.split('/').pop()
      const r = fn === 'gerar-rascunho' ? gerarRascunhoFn(corpo) : fn === 'mudar-status' ? mudarStatusFn(corpo) : fn === 'conectar-telegram' ? telegramFn(corpo) : null
      return r ? responder(r.status, r.corpo) : responder(404, { ok: false, erro: 'Função não existe no simulado.' })
    }
    responder(404, { message: 'Rota não existe no simulado' })
  })
}).listen(PORTA_FALSA, '127.0.0.1', () => {
  console.log(`\n[simulado] Supabase de mentira em http://127.0.0.1:${PORTA_FALSA} (dados dos CSVs, só em memória)`)
  console.log('[simulado] Entre com qualquer e-mail e senha. Ao parar, tudo volta ao início.\n')
  const vite = spawn('npx', ['vite', ...process.argv.slice(2)], {
    stdio: 'inherit',
    env: {
      ...process.env,
      VITE_SUPABASE_URL: `http://127.0.0.1:${PORTA_FALSA}`,
      VITE_SUPABASE_ANON_KEY: 'chave-simulada',
      VITE_DATA_REFERENCIA: HOJE,
    },
  })
  const sair = () => {
    vite.kill()
    process.exit(0)
  }
  vite.on('exit', sair)
  process.on('SIGINT', sair)
  process.on('SIGTERM', sair)
})
