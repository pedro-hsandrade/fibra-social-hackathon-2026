// enviar-lembretes (RN-11): verificação diária de prazos. Núcleo sem rede nem banco direto (tudo por "deps").
// Pode rodar quantas vezes quiser: o mesmo item + limiar + canal nunca recebe dois envios.
// MVP (RN-13): um destinatário por organização. Com mais usuários, a chave de envio precisa incluir o usuário.

import { canaisDoLembrete, lembretesDevidos, type Canal, type ItemComPrazo, type Lembrete } from '../../../frontend/src/regras/lembretes.ts'
import { normalizar } from '../../../frontend/src/regras/utils.ts'
import { escaparHtml, linhaUnica } from './entrada.ts'
import type { EmailFormalizacao as MensagemEmail } from './mudar-status.ts'

export interface Destinatario {
  usuarioId: string
  telegramChatId: number | null
  tiposLigados: Record<string, unknown>
  emailAviso: string | null
}

export interface EnvioFeito {
  chave: string
  canal: Canal
  status: 'enviado' | 'falhou'
  tentativas: number
}

export interface BancoLembretes {
  organizacoes(somente: string | null): Promise<string[]>
  destinatario(org: string): Promise<Destinatario | null>
  emailDoUsuario(usuarioId: string): Promise<string | null>
  documentos(org: string): Promise<{ chave: string | null; nome: string; valido_ate: string | null }[]>
  oportunidades(org: string): Promise<{ id: string; codigo: string; nome: string; prazo_data: string | null; acompanhando: boolean }[]>
  propostas(org: string): Promise<
    { codigo: string; status: string; oportunidade_id: string | null; prazo_prestacao_contas: string | null; data_entrega_prestacao: string | null }[]
  >
  enviosFeitos(org: string): Promise<EnvioFeito[]>
  reservarEnvio(org: string, chave: string, canal: Canal): Promise<number | null>
  concluirEnvio(org: string, chave: string, canal: Canal, resultado: { status: 'enviado' | 'falhou'; erro: string | null }): Promise<void>
}

export interface DepsLembretes {
  banco: BancoLembretes
  enviarTelegram: ((chatId: number, texto: string) => Promise<void>) | null
  enviarEmail: ((m: MensagemEmail) => Promise<void>) | null
  hoje: string
}

export interface ResumoLembretes {
  organizacoes: number
  devidos: number
  enviados: number
  falhas: number
  jaEnviados: number // reservado por outra execução ou tentativas esgotadas
  semCanal: number // devido, mas sem canal disponível agora (ex.: Telegram desligado e não crítico)
  semDestinatario: number
}

const FINAIS = ['Reprovada', 'Concluída', 'Arquivada']
const INSCRICAO_FEITA = ['Submetida', 'Aprovada - em execução', 'Concluída']
const TENTATIVAS_MAX = 3

export async function enviarLembretes(somenteOrg: string | null, deps: DepsLembretes): Promise<ResumoLembretes> {
  const resumo: ResumoLembretes = { organizacoes: 0, devidos: 0, enviados: 0, falhas: 0, jaEnviados: 0, semCanal: 0, semDestinatario: 0 }
  for (const org of await deps.banco.organizacoes(somenteOrg)) {
    resumo.organizacoes++
    // Uma organização com problema não pode impedir o aviso das outras.
    try {
      await processarOrganizacao(org, deps, resumo)
    } catch (e) {
      resumo.falhas++
      console.error('lembretes: falha numa organização', e instanceof Error ? e.name : typeof e)
    }
  }
  return resumo
}

async function processarOrganizacao(org: string, deps: DepsLembretes, resumo: ResumoLembretes) {
  const { banco, hoje } = deps
  const destino = await banco.destinatario(org)
  if (!destino) {
    resumo.semDestinatario++
    return
  }

  const [documentos, oportunidades, propostas, feitos] = await Promise.all([
    banco.documentos(org),
    banco.oportunidades(org),
    banco.propostas(org),
    banco.enviosFeitos(org),
  ])
  const itens = montarItens(documentos, oportunidades, propostas)

  // Já saiu, ou esgotou as tentativas: não volta a tentar.
  const jaEnviados = new Set(
    feitos.filter((f) => f.status === 'enviado' || f.tentativas >= TENTATIVAS_MAX).map((f) => `${f.chave}:${f.canal}`),
  )
  const devidos = lembretesDevidos(itens, hoje, jaEnviados, ['telegram', 'email'])

  const telegramPronto = destino.telegramChatId !== null && deps.enviarTelegram !== null
  let emailDestino: string | null | undefined // busca só se precisar

  for (const l of devidos) {
    resumo.devidos++
    const canais = canaisDoLembrete(l, telegramPronto, destino.tiposLigados[l.tipo] !== false)
    let enviouAlgum = false
    for (const canal of canais) {
      if (jaEnviados.has(`${l.chaveEnvio}:${canal}`)) continue

      if (canal === 'email' && emailDestino === undefined) {
        emailDestino = destino.emailAviso ?? (await banco.emailDoUsuario(destino.usuarioId))
      }
      const enviar = canal === 'telegram' ? deps.enviarTelegram : deps.enviarEmail
      if (!enviar || (canal === 'email' && !emailDestino)) continue // sem como enviar agora: nada é reservado

      const tentativa = await banco.reservarEnvio(org, l.chaveEnvio, canal)
      if (tentativa === null) {
        resumo.jaEnviados++
        continue
      }
      enviouAlgum = true
      try {
        if (canal === 'telegram') await deps.enviarTelegram!(destino.telegramChatId as number, l.mensagem)
        else await deps.enviarEmail!(emailDeLembrete(l, emailDestino as string))
        await banco.concluirEnvio(org, l.chaveEnvio, canal, { status: 'enviado', erro: null })
        resumo.enviados++
      } catch (e) {
        const erro = e instanceof Error ? e.message.slice(0, 500) : 'erro desconhecido'
        await banco.concluirEnvio(org, l.chaveEnvio, canal, { status: 'falhou', erro })
        resumo.falhas++
      }
    }
    if (!enviouAlgum && canais.length === 0) resumo.semCanal++
  }
}

export function montarItens(
  documentos: Awaited<ReturnType<BancoLembretes['documentos']>>,
  oportunidades: Awaited<ReturnType<BancoLembretes['oportunidades']>>,
  propostas: Awaited<ReturnType<BancoLembretes['propostas']>>,
): ItemComPrazo[] {
  const itens: ItemComPrazo[] = []

  for (const d of documentos) {
    if (!d.valido_ate) continue
    itens.push({
      tipo: 'documento',
      id: d.chave ?? normalizar(d.nome).replace(/[^a-z0-9]+/g, '-').slice(0, 40),
      descricao: `Documento "${d.nome}"`,
      vencimento: d.valido_ate,
      ativo: true,
    })
  }

  // Inscrição: oportunidade acompanhada ou com proposta ativa — e só enquanto a proposta não foi submetida.
  for (const o of oportunidades) {
    if (!o.prazo_data) continue
    const doEdital = propostas.filter((p) => p.oportunidade_id === o.id)
    const inscrita = doEdital.some((p) => INSCRICAO_FEITA.includes(p.status))
    const comPropostaAtiva = doEdital.some((p) => !FINAIS.includes(p.status))
    itens.push({
      tipo: 'inscricao',
      id: o.codigo,
      descricao: `Inscrição no edital "${o.nome}"`,
      vencimento: o.prazo_data,
      ativo: !inscrita && (o.acompanhando || comPropostaAtiva),
    })
  }

  // Prestação de contas: proposta em execução, ainda sem entrega.
  for (const p of propostas) {
    if (p.status !== 'Aprovada - em execução' || !p.prazo_prestacao_contas || p.data_entrega_prestacao) continue
    itens.push({
      tipo: 'prestacao',
      id: p.codigo,
      descricao: `Prestação de contas da proposta ${p.codigo}`,
      vencimento: p.prazo_prestacao_contas,
      ativo: true,
    })
  }
  return itens
}

function emailDeLembrete(l: Lembrete, para: string): MensagemEmail {
  const rodape = 'Aviso automático do Capta Certo (dados fictícios no ambiente de demonstração).'
  return {
    para,
    assunto: linhaUnica(l.assunto, 200),
    texto: `${l.mensagem}\n\n${rodape}`,
    html: `<p>${escaparHtml(l.mensagem)}</p><p style="color:#555">${escaparHtml(rodape)}</p>`,
  }
}
