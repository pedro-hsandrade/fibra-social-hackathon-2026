// gerar-rascunho (RN-07): redige o rascunho da proposta. Núcleo sem rede nem banco direto (tudo por "deps").
//
// Como a IA entra, e como ela é contida:
//  - Só as seções de texto (carta, objetivos, público, justificativa, atividades, indicadores) passam pela IA.
//    Orçamento, cronograma e roteiro de evidências saem sempre do modelo de texto: são números e listas exatos.
//  - A IA não tem ferramentas: ela só devolve texto. Não consegue mudar status, enviar nada nem ler outros dados.
//  - O texto da IA só vale se passar em validarSaidaIA (nenhum número inventado, nenhuma frase proibida).
//    Se falhar, ou se a IA estiver indisponível, sem chave, lenta (60 s) ou no limite diário, a seção sai pelo
//    modelo de texto, com o aviso "Rascunho gerado sem IA". Nenhum status de proposta muda por causa disso.
//  - O texto do edital vai dentro de <dados>, como dado e nunca como instrução (proteção contra prompt injection).

import { analisarOportunidade } from '../../../frontend/src/regras/elegibilidade.ts'
import {
  AVISO_SEM_IA,
  bloqueioDoRascunho,
  gerarRascunho,
  gerarSecao,
  listarPreencher,
  SECOES,
  textoCompleto,
  type DadosRascunho,
  type Rascunho,
  type SecaoId,
} from '../../../frontend/src/regras/rascunho.ts'
import { aplicarSecaoDaIA, montarPromptIA } from '../../../frontend/src/regras/rascunho-ia.ts'
import { atividadeDe, documentoDe, indicadorDe, oportunidadeDe, perfilDe, projetoDe, type LinhaHistorico, type LinhaIndicador } from './linhas.ts'
import { camposDesconhecidos, ehObjeto, ehUuid } from './entrada.ts'
import type { BancoMudarStatus } from './mudar-status.ts'

export const SECOES_COM_IA: SecaoId[] = ['carta', 'objetivos', 'publico', 'justificativa', 'atividades', 'indicadores']
const IDS = SECOES.map((s) => s.id)
const STATUS_EDITAVEIS = ['Ideia', 'Em preparação']
const TAMANHO_MAXIMO_DO_PROMPT = 150_000

export interface BancoRascunho extends Pick<BancoMudarStatus, 'proposta' | 'oportunidade' | 'perfil' | 'documentos' | 'atividades'> {
  indicadores(org: string): Promise<LinhaIndicador[]>
  historico(org: string): Promise<LinhaHistorico[]>
  criarOuObterProposta(org: string, oportunidadeId: string, titulo: string, usuarioId: string): Promise<{ id: string; codigo: string; criada: boolean }>
  reservarGeracaoIA(org: string, dia: string, limite: number): Promise<boolean>
  salvarRascunho(org: string, propostaId: string, rascunho: Rascunho, semIA: boolean): Promise<boolean>
}

export type GeradorDeTexto = (prompt: { sistema: string; usuario: string }, sinal: AbortSignal) => Promise<string>

export interface DepsRascunho {
  banco: BancoRascunho
  gerarTexto: GeradorDeTexto | null // null = sem chave de IA no servidor
  hoje: string
  limiteDiario?: number // gerações com IA por organização por dia
  limiteMs?: number // tempo máximo para a IA (spec: 60 s)
}

export interface EntradaRascunho {
  propostaId: string | null
  oportunidadeId: string | null
  secao: SecaoId | null
  semIA: boolean
}

const CAMPOS = ['proposta_id', 'oportunidade_id', 'secao', 'sem_ia'] as const

export function lerEntradaRascunho(corpo: unknown): { ok: true; entrada: EntradaRascunho } | { ok: false; erro: string } {
  if (!ehObjeto(corpo)) return { ok: false, erro: 'Envie um objeto JSON.' }
  if (camposDesconhecidos(corpo, CAMPOS).length > 0) return { ok: false, erro: 'Há campos que esta função não aceita.' }
  const temProposta = corpo.proposta_id !== undefined
  const temOportunidade = corpo.oportunidade_id !== undefined
  if (temProposta === temOportunidade) return { ok: false, erro: 'Informe proposta_id ou oportunidade_id (um dos dois).' }
  if (temProposta && !ehUuid(corpo.proposta_id)) return { ok: false, erro: 'proposta_id inválido.' }
  if (temOportunidade && !ehUuid(corpo.oportunidade_id)) return { ok: false, erro: 'oportunidade_id inválido.' }
  if (corpo.secao !== undefined && (typeof corpo.secao !== 'string' || !IDS.includes(corpo.secao as SecaoId))) {
    return { ok: false, erro: 'Seção inválida.' }
  }
  if (corpo.sem_ia !== undefined && typeof corpo.sem_ia !== 'boolean') return { ok: false, erro: 'sem_ia deve ser verdadeiro ou falso.' }
  return {
    ok: true,
    entrada: {
      propostaId: temProposta ? (corpo.proposta_id as string) : null,
      oportunidadeId: temOportunidade ? (corpo.oportunidade_id as string) : null,
      secao: (corpo.secao as SecaoId | undefined) ?? null,
      semIA: corpo.sem_ia === true,
    },
  }
}

export type RespostaRascunho =
  | {
      status: 200
      corpo: {
        ok: true
        proposta: { id: string; codigo: string; criada: boolean }
        rascunho: Rascunho
        secoes_ia: SecaoId[]
        secoes_modelo: { id: SecaoId; motivo: string }[]
        pendencias: string[]
      }
    }
  | { status: 404 | 409 | 422; corpo: { ok: false; erro: string } }

const recusa = (status: 404 | 409 | 422, erro: string): RespostaRascunho => ({ status, corpo: { ok: false, erro } })

// Só aproveita o rascunho que já existe se tiver as 9 seções preenchidas.
function rascunhoCompleto(v: unknown): Rascunho | null {
  if (!ehObjeto(v) || !ehObjeto(v.secoes)) return null
  const secoes = v.secoes
  for (const id of IDS) if (typeof secoes[id] !== 'string' || (secoes[id] as string).trim() === '') return null
  return {
    secoes: Object.fromEntries(IDS.map((id) => [id, secoes[id] as string])) as Record<SecaoId, string>,
    semIA: v.semIA === true,
    aviso: typeof v.aviso === 'string' ? v.aviso : null,
  }
}

// Devolve a resposta da IA, ou rejeita se passar do tempo (mesmo que o provedor ignore o cancelamento).
function comLimite<T>(promessa: Promise<T>, ms: number, abortar: () => void): Promise<T> {
  let relogio: ReturnType<typeof setTimeout>
  const limite = new Promise<never>((_, rejeitar) => {
    relogio = setTimeout(() => {
      abortar()
      rejeitar(new Error('tempo esgotado'))
    }, ms)
  })
  return Promise.race([promessa, limite]).finally(() => clearTimeout(relogio))
}

export async function gerarRascunhoDaProposta(
  sessao: { usuarioId: string; organizacaoId: string },
  entrada: EntradaRascunho,
  deps: DepsRascunho,
): Promise<RespostaRascunho> {
  const { banco, hoje } = deps
  const org = sessao.organizacaoId

  // 1. A oportunidade (sempre filtrada pela organização do usuário).
  let oportunidadeId = entrada.oportunidadeId
  if (entrada.propostaId) {
    const p = await banco.proposta(org, entrada.propostaId)
    if (!p) return recusa(404, 'Proposta não encontrada.')
    if (!STATUS_EDITAVEIS.includes(p.status)) {
      return recusa(409, 'O rascunho só pode ser gerado enquanto a proposta está em "Ideia" ou "Em preparação". Volte a proposta uma etapa para editar.')
    }
    if (!p.oportunidade_id) return recusa(422, 'Vincule uma oportunidade à proposta para gerar o rascunho.')
    oportunidadeId = p.oportunidade_id
  }
  const linhaOp = await banco.oportunidade(org, oportunidadeId as string)
  if (!linhaOp) return recusa(404, 'Oportunidade não encontrada.')
  const oportunidade = oportunidadeDe(linhaOp)

  // 2. Perfil e regras: prazo encerrado bloqueia (nada é criado nem gasto com IA).
  const linhaPerfil = await banco.perfil(org)
  if (!linhaPerfil) return recusa(422, 'O perfil da OSC não está cadastrado.')
  const perfil = perfilDe(linhaPerfil)
  const analise = analisarOportunidade(oportunidade, perfil, (await banco.documentos(org)).map(documentoDe), hoje)
  const bloqueio = bloqueioDoRascunho(analise)
  if (bloqueio) return recusa(422, bloqueio)

  // 3. A proposta: a informada, a ativa da oportunidade, ou uma nova "Em preparação" (CA-27 e CA-28).
  const proposta = entrada.propostaId
    ? { id: entrada.propostaId, codigo: '', criada: false }
    : await banco.criarOuObterProposta(org, linhaOp.id, linhaOp.nome, sessao.usuarioId)
  const atual = await banco.proposta(org, proposta.id)
  if (!atual) return recusa(404, 'Proposta não encontrada.')
  if (!STATUS_EDITAVEIS.includes(atual.status)) {
    return recusa(409, `Esta oportunidade já tem a proposta ${atual.codigo} em "${atual.status}". O rascunho só pode ser gerado em "Ideia" ou "Em preparação".`)
  }
  proposta.codigo = atual.codigo

  // 4. Os dados: só o que é da organização.
  const dados: DadosRascunho = {
    perfil,
    oportunidade,
    atividades: (await banco.atividades(org, atual.id)).map(atividadeDe),
    indicadores: (await banco.indicadores(org)).map(indicadorDe),
    historico: (await banco.historico(org)).map(projetoDe),
    hoje,
  }

  // 5. Base: o modelo de texto (e, numa seção só, o rascunho que já existe, para não perder edições das outras).
  const existente = rascunhoCompleto(atual.rascunho)
  let rascunho: Rascunho = entrada.secao && existente ? existente : gerarRascunho(dados)
  const alvo = entrada.secao ? [entrada.secao] : IDS
  if (entrada.secao) rascunho = { ...rascunho, secoes: { ...rascunho.secoes, [entrada.secao]: gerarSecao(entrada.secao, dados) } }

  // 6. IA, se houver chave, orçamento do dia e tempo.
  const comIA = alvo.filter((id) => SECOES_COM_IA.includes(id))
  const secoesIA: SecaoId[] = []
  const secoesModelo: { id: SecaoId; motivo: string }[] = []
  let motivoGeral: string | null = null

  if (comIA.length > 0) {
    if (entrada.semIA) motivoGeral = 'geração sem IA pedida'
    else if (linhaPerfil.usar_ia === false) motivoGeral = 'a IA está desligada nas configurações da organização'
    else if (!deps.gerarTexto) motivoGeral = 'a IA não está configurada'
    else if (!(await banco.reservarGeracaoIA(org, hoje, deps.limiteDiario ?? 30))) motivoGeral = 'limite diário de gerações com IA atingido'
  }

  if (comIA.length > 0 && motivoGeral === null) {
    const controle = new AbortController()
    const ms = deps.limiteMs ?? 55_000
    const respostas = await Promise.allSettled(
      comIA.map(async (id) => {
        const prompt = montarPromptIA(id, dados)
        if (prompt.usuario.length > TAMANHO_MAXIMO_DO_PROMPT) throw new Error('dados grandes demais')
        return comLimite(deps.gerarTexto!(prompt, controle.signal), ms, () => controle.abort())
      }),
    )
    comIA.forEach((id, i) => {
      const r = respostas[i]
      if (r.status === 'rejected') {
        secoesModelo.push({ id, motivo: 'a IA não respondeu a tempo ou falhou' })
        return
      }
      const aplicada = aplicarSecaoDaIA(rascunho, id, r.value, dados)
      if (aplicada.usouIA) {
        rascunho = aplicada.rascunho
        secoesIA.push(id)
      } else {
        secoesModelo.push({ id, motivo: aplicada.motivo ?? 'a resposta não passou nas verificações' })
      }
    })
  } else {
    for (const id of comIA) secoesModelo.push({ id, motivo: motivoGeral ?? '' })
  }

  // 7. Avisos de origem do texto. Numa seção só, os avisos do rascunho inteiro não mudam.
  if (!entrada.secao) {
    const semIA = secoesIA.length === 0
    rascunho = {
      ...rascunho,
      semIA,
      aviso: semIA ? (motivoGeral === 'limite diário de gerações com IA atingido' ? `${AVISO_SEM_IA} (limite diário de gerações com IA atingido)` : AVISO_SEM_IA) : secoesModelo.length > 0 ? `${secoesModelo.length} seção(ões) geradas sem IA` : null,
    }
  }

  // 8. Salvar (a base garante que o status ainda é editável e zera "Revisei o rascunho").
  const salvou = await banco.salvarRascunho(org, atual.id, rascunho, rascunho.semIA)
  if (!salvou) return recusa(409, 'A proposta mudou de status enquanto o rascunho era gerado. Atualize a página e tente de novo.')

  return {
    status: 200,
    corpo: { ok: true, proposta, rascunho, secoes_ia: secoesIA, secoes_modelo: secoesModelo, pendencias: listarPreencher(textoCompleto(rascunho)) },
  }
}
