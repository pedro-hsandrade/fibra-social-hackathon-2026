// mudar-status (RN-09): a palavra final sobre o status de uma proposta.
// Este arquivo é o núcleo: não acessa rede nem banco diretamente (recebe tudo por "deps"), então
// roda igual no Deno (Edge Function) e no Vitest. Quem chama já autenticou o usuário e descobriu
// a organização dele pelo servidor: a organização NUNCA vem do corpo da requisição.

import { analisarOportunidade } from '../../../frontend/src/regras/elegibilidade.ts'
import { checklistCompleto, gerarChecklist } from '../../../frontend/src/regras/evidencias.ts'
import { sugerirOportunidades } from '../../../frontend/src/regras/sugestoes.ts'
import { validarOrcamento } from '../../../frontend/src/regras/orcamento.ts'
import { SECOES } from '../../../frontend/src/regras/rascunho.ts'
import {
  geraEmailDeFormalizacao,
  STATUS_PROPOSTA,
  validarTransicao,
  type ContextoTransicao,
  type StatusProposta,
} from '../../../frontend/src/regras/status.ts'
import type { Resultado } from '../../../frontend/src/regras/tipos.ts'
import { camposDesconhecidos, ehDataIso, ehObjeto, ehUuid, escaparHtml, linhaUnica } from './entrada.ts'
import {
  atividadeDe,
  documentoDe,
  evidenciaDe,
  oportunidadeDe,
  perfilDe,
  prazoDe,
  type LinhaAtividade,
  type LinhaDocumento,
  type LinhaEvidencia,
  type LinhaOportunidade,
  type LinhaPerfil,
} from './linhas.ts'

export interface LinhaProposta {
  id: string
  codigo: string
  titulo: string
  status: string
  oportunidade_id: string | null
  rascunho: unknown
  rascunho_revisado: boolean
  data_submissao: string | null
  prazo_prestacao_contas: string | null
  data_entrega_prestacao: string | null
}

export interface AplicarMudanca {
  organizacaoId: string
  propostaId: string
  de: StatusProposta
  para: StatusProposta
  motivo: string | null
  usuarioId: string
  dataSubmissao: string | null
  prazoPrestacaoContas: string | null
  dataEntregaPrestacao: string | null
  evidencias: { chave: string; escopo: string; atividade: string | null; descricao: string; obrigatorio: boolean }[] | null
}

export interface RegistroEnvio {
  organizacaoId: string
  chave: string
  canal: 'email'
  status: 'enviado' | 'falhou'
  tentativas: number
  erro: string | null
}

// Todo acesso a dados passa por aqui e SEMPRE recebe a organização (filtro duplo: nunca só pelo id).
export interface BancoMudarStatus {
  proposta(org: string, id: string): Promise<LinhaProposta | null>
  oportunidade(org: string, id: string): Promise<LinhaOportunidade | null>
  oportunidadesDaOrganizacao(org: string): Promise<(LinhaOportunidade & { codigo: string })[]>
  perfil(org: string): Promise<LinhaPerfil | null>
  documentos(org: string): Promise<LinhaDocumento[]>
  atividades(org: string, propostaId: string): Promise<LinhaAtividade[]>
  evidencias(org: string, propostaId: string): Promise<LinhaEvidencia[]>
  // Devolve o id do histórico, ou null se a proposta mudou de status no meio tempo.
  aplicar(m: AplicarMudanca): Promise<string | null>
  emailDeAviso(org: string, usuarioId: string): Promise<string | null>
  registrarEnvio(r: RegistroEnvio): Promise<void>
}

export interface EmailFormalizacao {
  para: string
  assunto: string
  texto: string
  html: string
}

export interface DepsMudarStatus {
  banco: BancoMudarStatus
  // null = sem chave de e-mail configurada no servidor.
  enviarEmail: ((e: EmailFormalizacao) => Promise<void>) | null
  hoje: string // AAAA-MM-DD (Recife)
  agora: Date
  emailDoUsuario: string | null // do JWT já verificado
}

export interface Sessao {
  usuarioId: string
  organizacaoId: string
}

export interface EntradaMudarStatus {
  propostaId: string
  para: StatusProposta
  motivo: string | null
  confirmouVoltar: boolean
  dataSubmissao: string | null
  prazoPrestacaoContas: string | null
  dataEntregaPrestacao: string | null
}

const CAMPOS = [
  'proposta_id',
  'para',
  'motivo',
  'confirmou_voltar',
  'data_submissao',
  'prazo_prestacao_contas',
  'data_entrega_prestacao',
] as const

export type LeituraEntrada = { ok: true; entrada: EntradaMudarStatus } | { ok: false; erro: string }

export function lerEntrada(corpo: unknown): LeituraEntrada {
  if (!ehObjeto(corpo)) return { ok: false, erro: 'Envie um objeto JSON.' }
  const extras = camposDesconhecidos(corpo, CAMPOS)
  if (extras.length > 0) return { ok: false, erro: 'Há campos que esta função não aceita.' }

  if (!ehUuid(corpo.proposta_id)) return { ok: false, erro: 'proposta_id inválido.' }
  if (typeof corpo.para !== 'string' || !STATUS_PROPOSTA.includes(corpo.para as StatusProposta)) {
    return { ok: false, erro: 'Status de destino inválido.' }
  }

  let motivo: string | null = null
  if (corpo.motivo !== undefined && corpo.motivo !== null) {
    if (typeof corpo.motivo !== 'string' || corpo.motivo.length > 5000) {
      return { ok: false, erro: 'O motivo deve ser um texto de até 5000 caracteres.' }
    }
    motivo = corpo.motivo.trim() || null
  }

  if (corpo.confirmou_voltar !== undefined && typeof corpo.confirmou_voltar !== 'boolean') {
    return { ok: false, erro: 'confirmou_voltar deve ser verdadeiro ou falso.' }
  }

  const datas: Record<string, string | null> = {}
  for (const campo of ['data_submissao', 'prazo_prestacao_contas', 'data_entrega_prestacao'] as const) {
    const v = corpo[campo]
    if (v === undefined || v === null || v === '') datas[campo] = null
    else if (ehDataIso(v)) datas[campo] = v
    else return { ok: false, erro: `${campo} deve ser uma data no formato AAAA-MM-DD.` }
  }

  return {
    ok: true,
    entrada: {
      propostaId: corpo.proposta_id,
      para: corpo.para as StatusProposta,
      motivo,
      confirmouVoltar: corpo.confirmou_voltar === true,
      dataSubmissao: datas.data_submissao ?? null,
      prazoPrestacaoContas: datas.prazo_prestacao_contas ?? null,
      dataEntregaPrestacao: datas.data_entrega_prestacao ?? null,
    },
  }
}

export type EstadoEmail = 'enviado' | 'falhou' | 'sem_destino' | 'nao_configurado' | 'nao_se_aplica'

export type RespostaMudarStatus =
  | { status: 200; corpo: { ok: true; de: StatusProposta; para: StatusProposta; avisos: string[]; email: EstadoEmail } }
  | { status: 404 | 409 | 422; corpo: { ok: false; erro: string; faltas?: string[]; sugestoes?: { codigo: string; nome: string }[] } }

// A tela só vê o rascunho completo (todas as seções preenchidas) como "gerado".
function textoDoRascunho(rascunho: unknown): { texto: string; completo: boolean } {
  const secoes = ehObjeto(rascunho) && ehObjeto(rascunho.secoes) ? rascunho.secoes : {}
  const textos = SECOES.map((s) => secoes[s.id])
  const completo = textos.every((t) => typeof t === 'string' && t.trim() !== '')
  return { texto: textos.filter((t): t is string => typeof t === 'string').join('\n'), completo }
}

export async function mudarStatus(sessao: Sessao, entrada: EntradaMudarStatus, deps: DepsMudarStatus): Promise<RespostaMudarStatus> {
  const { banco, hoje } = deps
  const org = sessao.organizacaoId

  // A busca é sempre filtrada pela organização do usuário: proposta de outra OSC "não existe".
  const proposta = await banco.proposta(org, entrada.propostaId)
  if (!proposta) return { status: 404, corpo: { ok: false, erro: 'Proposta não encontrada.' } }
  if (!STATUS_PROPOSTA.includes(proposta.status as StatusProposta)) {
    return { status: 409, corpo: { ok: false, erro: 'A proposta está num status desconhecido.' } }
  }

  const de = proposta.status as StatusProposta
  const para = entrada.para
  const ctx: ContextoTransicao = {
    de,
    para,
    hoje,
    oportunidadeId: proposta.oportunidade_id,
    motivo: entrada.motivo ?? undefined,
    confirmouVoltar: entrada.confirmouVoltar,
  }
  const extras: string[] = []
  let sugestoes: { codigo: string; nome: string }[] | undefined

  // CA-38: Ideia sem oportunidade -> "Em preparação" é barrado e a tela recebe as oportunidades da área ainda no páreo.
  if (de === 'Ideia' && para === 'Em preparação' && !proposta.oportunidade_id) {
    const [linhas, linhaPerfil, documentos] = await Promise.all([
      banco.oportunidadesDaOrganizacao(org),
      banco.perfil(org),
      banco.documentos(org),
    ])
    if (linhaPerfil) {
      const perfil = perfilDe(linhaPerfil)
      const docs = documentos.map(documentoDe)
      const oportunidades = linhas.map(oportunidadeDe)
      const analises = oportunidades.map((o) => analisarOportunidade(o, perfil, docs, hoje))
      const r = sugerirOportunidades(proposta.titulo, oportunidades, analises)
      if (r) {
        const porId = new Map(linhas.map((l) => [l.id, l]))
        sugestoes = r.sugestoes.map((s) => ({ codigo: (porId.get(s.id) as { codigo: string }).codigo, nome: s.nome }))
        ctx.sugestaoOportunidades = { area: r.area, codigos: sugestoes.map((s) => s.codigo) }
      }
    }
  }

  const precisaOportunidade = (para === 'Pronta para envio' || para === 'Submetida') && proposta.oportunidade_id
  const linhaOp = precisaOportunidade ? await banco.oportunidade(org, proposta.oportunidade_id as string) : null
  const oportunidade = linhaOp ? oportunidadeDe(linhaOp) : null

  if (para === 'Pronta para envio') {
    const r = textoDoRascunho(proposta.rascunho)
    if (!r.completo) extras.push('Gere o rascunho da proposta antes de marcar como pronta para envio.')
    ctx.rascunhoTexto = r.texto
    ctx.rascunhoRevisado = proposta.rascunho_revisado

    const atividades = (await banco.atividades(org, proposta.id)).map(atividadeDe)
    ctx.orcamento = validarOrcamento(
      atividades,
      oportunidade ?? { valorMin: null, valorMax: null, contrapartidaPct: null },
    )

    if (oportunidade) {
      const [perfil, documentos] = await Promise.all([banco.perfil(org), banco.documentos(org)])
      if (!perfil) extras.push('O perfil da OSC não está cadastrado.')
      else {
        const veredito: Resultado = analisarOportunidade(oportunidade, perfilDe(perfil), documentos.map(documentoDe), hoje).veredito
        ctx.vereditoOportunidade = veredito
      }
    }
  }

  if (para === 'Submetida') {
    ctx.dataSubmissao = entrada.dataSubmissao ?? proposta.data_submissao
    if (linhaOp) {
      const prazo = prazoDe(linhaOp)
      ctx.prazoInscricao = prazo.tipo === 'data' ? prazo.data : null
    }
  }

  if (para === 'Aprovada - em execução') {
    ctx.prazoPrestacaoContas = entrada.prazoPrestacaoContas ?? proposta.prazo_prestacao_contas
  }

  if (para === 'Concluída') {
    ctx.dataEntregaPrestacao = entrada.dataEntregaPrestacao ?? proposta.data_entrega_prestacao
    ctx.checklistCompleto = checklistCompleto((await banco.evidencias(org, proposta.id)).map(evidenciaDe))
  }

  const decisao = validarTransicao(ctx)
  const faltas = decisao.ok ? extras : [...decisao.faltas, ...extras]
  if (faltas.length > 0) {
    return { status: 422, corpo: { ok: false, erro: 'A mudança não passou nas regras.', faltas, ...(sugestoes ? { sugestoes } : {}) } }
  }
  const avisos = decisao.ok ? decisao.avisos : []

  // Entrando em execução: cria o roteiro de evidências (RN-10). Se a proposta já teve um, o banco ignora os repetidos.
  let evidencias: AplicarMudanca['evidencias'] = null
  if (para === 'Aprovada - em execução') {
    const atividades = await banco.atividades(org, proposta.id)
    evidencias = gerarChecklist(atividades.map((a) => a.nome)).map((i) => ({
      chave: i.id,
      escopo: i.escopo,
      atividade: i.atividade,
      descricao: i.descricao,
      obrigatorio: i.obrigatorio,
    }))
  }

  const historicoId = await banco.aplicar({
    organizacaoId: org,
    propostaId: proposta.id,
    de,
    para,
    motivo: entrada.motivo,
    usuarioId: sessao.usuarioId,
    dataSubmissao: para === 'Submetida' ? ctx.dataSubmissao ?? null : null,
    prazoPrestacaoContas: para === 'Aprovada - em execução' ? ctx.prazoPrestacaoContas ?? null : null,
    dataEntregaPrestacao: para === 'Concluída' ? ctx.dataEntregaPrestacao ?? null : null,
    evidencias,
  })
  if (historicoId === null) {
    return { status: 409, corpo: { ok: false, erro: 'A proposta mudou de status enquanto você enviava. Atualize a página e tente de novo.' } }
  }

  // A mudança já está gravada. Falha de e-mail NUNCA desfaz o status (fica registrada e visível).
  const email = geraEmailDeFormalizacao(para)
    ? await enviarFormalizacao({ sessao, proposta, oportunidadeNome: linhaOp?.nome ?? null, de, para, motivo: entrada.motivo, historicoId }, deps)
    : 'nao_se_aplica'

  return { status: 200, corpo: { ok: true, de, para, avisos, email } }
}

// ---------- E-mail de formalização (RN-11A) ----------

const TENTATIVAS = 3

export function montarEmailFormalizacao(d: {
  para: string
  proposta: Pick<LinhaProposta, 'codigo' | 'titulo'>
  oportunidadeNome: string | null
  de: StatusProposta
  paraStatus: StatusProposta
  motivo: string | null
  agora: Date
}): EmailFormalizacao {
  const quando = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Recife', dateStyle: 'short', timeStyle: 'short' }).format(d.agora)
  const titulo = linhaUnica(d.proposta.titulo, 300)
  const op = d.oportunidadeNome ? linhaUnica(d.oportunidadeNome, 300) : 'Sem oportunidade vinculada'
  const motivo = d.motivo ? linhaUnica(d.motivo, 1000) : null
  const linhas = [
    ['Proposta', `${d.proposta.codigo} — ${titulo}`],
    ['Oportunidade', op],
    ['De', d.de],
    ['Para', d.paraStatus],
    ['Quando', quando],
    ...(motivo ? [['Motivo', motivo]] : []),
  ] as [string, string][]
  return {
    para: d.para,
    assunto: linhaUnica(`[Capta Certo] ${d.proposta.codigo}: ${d.paraStatus}`, 200),
    texto: `${linhas.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\nRegistro automático do Capta Certo (dados fictícios no ambiente de demonstração).`,
    html:
      `<p>Registro de mudança de status:</p><ul>${linhas.map(([k, v]) => `<li><strong>${escaparHtml(k)}:</strong> ${escaparHtml(v)}</li>`).join('')}</ul>` +
      `<p style="color:#555">Registro automático do Capta Certo (dados fictícios no ambiente de demonstração).</p>`,
  }
}

async function enviarFormalizacao(
  c: {
    sessao: Sessao
    proposta: LinhaProposta
    oportunidadeNome: string | null
    de: StatusProposta
    para: StatusProposta
    motivo: string | null
    historicoId: string
  },
  deps: DepsMudarStatus,
): Promise<EstadoEmail> {
  if (!deps.enviarEmail) return 'nao_configurado'
  const destino = (await deps.banco.emailDeAviso(c.sessao.organizacaoId, c.sessao.usuarioId)) ?? deps.emailDoUsuario
  if (!destino) return 'sem_destino'

  const mensagem = montarEmailFormalizacao({
    para: destino,
    proposta: c.proposta,
    oportunidadeNome: c.oportunidadeNome,
    de: c.de,
    paraStatus: c.para,
    motivo: c.motivo,
    agora: deps.agora,
  })

  let ultimoErro = ''
  for (let tentativa = 1; tentativa <= TENTATIVAS; tentativa++) {
    try {
      await deps.enviarEmail(mensagem)
      await registrar(deps, c, 'enviado', tentativa, null)
      return 'enviado'
    } catch (e) {
      ultimoErro = e instanceof Error ? e.message : 'erro desconhecido'
    }
  }
  await registrar(deps, c, 'falhou', TENTATIVAS, ultimoErro)
  return 'falhou'
}

async function registrar(
  deps: DepsMudarStatus,
  c: { sessao: Sessao; historicoId: string },
  status: 'enviado' | 'falhou',
  tentativas: number,
  erro: string | null,
) {
  try {
    await deps.banco.registrarEnvio({
      organizacaoId: c.sessao.organizacaoId,
      chave: `status:${c.historicoId}`,
      canal: 'email',
      status,
      tentativas,
      erro: erro ? linhaUnica(erro, 500) : null,
    })
  } catch {
    // O registro do envio não pode derrubar uma mudança que já foi gravada.
  }
}
