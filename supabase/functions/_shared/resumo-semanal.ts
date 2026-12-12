// enviar-resumo-semanal (RN-11A): e-mail de toda segunda, 8h de Recife, com o que a coordenação precisa ver.
// Núcleo sem rede nem banco direto. Usa as MESMAS regras do relatório da tela (analisarOportunidade,
// acoesParaDestravar, resumoDoDia), então o e-mail nunca discorda do app. Um e-mail por organização por dia.

import { analisarOportunidade } from '../../../frontend/src/regras/elegibilidade.ts'
import { acoesParaDestravar, ordenarRecomendadas, resumoDoDia } from '../../../frontend/src/regras/relatorio.ts'
import { STATUS_PROPOSTA } from '../../../frontend/src/regras/status.ts'
import { diasEntre, formatarData, formatarDiaMes, somarDias } from '../../../frontend/src/regras/utils.ts'
import { escaparHtml, linhaUnica } from './entrada.ts'
import { montarItens, type Destinatario } from './enviar-lembretes.ts'
import { documentoDe, oportunidadeDe, perfilDe, type LinhaDocumento, type LinhaOportunidade, type LinhaPerfil } from './linhas.ts'
import type { EmailFormalizacao } from './mudar-status.ts'

export type LinhaOportunidadeResumo = LinhaOportunidade & { codigo: string; acompanhando: boolean }

export interface PropostaResumo {
  codigo: string
  titulo: string
  status: string
  oportunidade_id: string | null
  prazo_prestacao_contas: string | null
  data_entrega_prestacao: string | null
}

export interface MudancaDaSemana {
  codigo: string
  de: string
  para: string
  quando: string // AAAA-MM-DD
}

export interface BancoResumo {
  organizacoes(somente: string | null): Promise<string[]>
  destinatario(org: string): Promise<Destinatario | null>
  emailDoUsuario(usuarioId: string): Promise<string | null>
  perfil(org: string): Promise<LinhaPerfil | null>
  documentos(org: string): Promise<LinhaDocumento[]>
  oportunidades(org: string): Promise<LinhaOportunidadeResumo[]> // sem duplicatas
  propostas(org: string): Promise<PropostaResumo[]>
  mudancasDesde(org: string, desde: string): Promise<MudancaDaSemana[]>
  reservarEnvio(org: string, chave: string, canal: 'email'): Promise<number | null>
  concluirEnvio(org: string, chave: string, canal: 'email', r: { status: 'enviado' | 'falhou'; erro: string | null }): Promise<void>
}

export interface DepsResumo {
  banco: BancoResumo
  enviarEmail: ((e: EmailFormalizacao) => Promise<void>) | null
  hoje: string
  linkDoApp: string | null
}

export interface ResumoDeEnvio {
  organizacoes: number
  enviados: number
  falhas: number
  jaEnviados: number
  semDestino: number
}

export async function enviarResumoSemanal(somenteOrg: string | null, deps: DepsResumo): Promise<ResumoDeEnvio> {
  const r: ResumoDeEnvio = { organizacoes: 0, enviados: 0, falhas: 0, jaEnviados: 0, semDestino: 0 }
  for (const org of await deps.banco.organizacoes(somenteOrg)) {
    r.organizacoes++
    try {
      await processar(org, deps, r)
    } catch (e) {
      r.falhas++
      console.error('resumo: falha numa organização', e instanceof Error ? e.name : typeof e)
    }
  }
  return r
}

async function processar(org: string, deps: DepsResumo, r: ResumoDeEnvio) {
  const { banco, hoje } = deps
  const dest = await banco.destinatario(org)
  const para = dest ? (dest.emailAviso ?? (await banco.emailDoUsuario(dest.usuarioId))) : null
  if (!dest || !para || !deps.enviarEmail) {
    r.semDestino++
    return
  }
  const perfil = await banco.perfil(org)
  if (!perfil) {
    r.semDestino++
    return
  }

  const chave = `resumo:${hoje}` // um resumo por organização por dia
  const tentativa = await banco.reservarEnvio(org, chave, 'email')
  if (tentativa === null) {
    r.jaEnviados++
    return
  }
  try {
    const [documentos, oportunidades, propostas, mudancas] = await Promise.all([
      banco.documentos(org),
      banco.oportunidades(org),
      banco.propostas(org),
      banco.mudancasDesde(org, somarDias(hoje, -7)),
    ])
    const email = montarResumo({ para, hoje, perfil, documentos, oportunidades, propostas, mudancas, linkDoApp: deps.linkDoApp })
    await deps.enviarEmail(email)
    await banco.concluirEnvio(org, chave, 'email', { status: 'enviado', erro: null })
    r.enviados++
  } catch (e) {
    await banco.concluirEnvio(org, chave, 'email', { status: 'falhou', erro: e instanceof Error ? linhaUnica(e.message, 500) : 'erro desconhecido' })
    r.falhas++
  }
}

export interface DadosResumo {
  para: string
  hoje: string
  perfil: LinhaPerfil
  documentos: LinhaDocumento[]
  oportunidades: LinhaOportunidadeResumo[]
  propostas: PropostaResumo[]
  mudancas: MudancaDaSemana[]
  linkDoApp: string | null
}

export function montarResumo(d: DadosResumo): EmailFormalizacao {
  const docs = d.documentos.map(documentoDe)
  const analises = d.oportunidades.map((o) => analisarOportunidade(oportunidadeDe(o), perfilDe(d.perfil), docs, d.hoje))
  const ordenadas = ordenarRecomendadas(analises)
  const acoes = acoesParaDestravar(ordenadas, docs, d.hoje)
  const numeros = resumoDoDia(analises, acoes)
  const porId = new Map(d.oportunidades.map((o) => [o.id, o]))
  const nome = (id: string) => {
    const o = porId.get(id)
    return o ? `${o.codigo}` : 'oportunidade'
  }

  // Prazos dos próximos 30 dias (e o que já está atrasado), do mais urgente ao mais distante.
  const prazos = montarItens(
    d.documentos.map((x) => ({ chave: x.chave, nome: x.nome, valido_ate: x.valido_ate })),
    d.oportunidades.map((o) => ({ id: o.id, codigo: o.codigo, nome: o.nome, prazo_data: o.prazo_data, acompanhando: o.acompanhando })),
    d.propostas,
  )
    .filter((i) => i.ativo && diasEntre(d.hoje, i.vencimento) <= 30)
    .sort((a, b) => a.vencimento.localeCompare(b.vencimento))

  const porStatus = STATUS_PROPOSTA.map((s) => ({ status: s, codigos: d.propostas.filter((p) => p.status === s).map((p) => p.codigo) })).filter((x) => x.codigos.length > 0)

  const secoes: { titulo: string; linhas: string[] }[] = [
    {
      titulo: `Resumo do dia (${formatarData(d.hoje)})`,
      linhas: [
        `Atendem: ${numeros.atendem}`,
        `Dependem de ação: ${numeros.dependemDeAcao}`,
        `Não sei: ${numeros.naoSei}`,
        `Urgentes (prazo em até 7 dias): ${numeros.urgentes}`,
      ],
    },
    {
      titulo: 'Ações para destravar',
      linhas: acoes.length
        ? acoes.map((a) => `${a.acao} — até ${formatarDiaMes(a.dataLimite)}${a.vencido ? ' (já vencido)' : ''} — libera: ${a.oportunidades.map(nome).join(', ')}`)
        : ['Nenhuma ação pendente.'],
    },
    {
      titulo: 'Prazos dos próximos 30 dias',
      linhas: prazos.length
        ? prazos.map((i) => {
            const dias = diasEntre(d.hoje, i.vencimento)
            const quando = dias < 0 ? `atrasado há ${-dias} ${-dias === 1 ? 'dia' : 'dias'}` : dias === 0 ? 'hoje' : `em ${dias} ${dias === 1 ? 'dia' : 'dias'}`
            return `${formatarDiaMes(i.vencimento)} — ${i.descricao} (${quando})`
          })
        : ['Nenhum prazo nos próximos 30 dias.'],
    },
    {
      titulo: 'Propostas por status',
      linhas: porStatus.length ? porStatus.map((x) => `${x.status}: ${x.codigos.length} (${x.codigos.join(', ')})`) : ['Nenhuma proposta cadastrada.'],
    },
    {
      titulo: 'O que mudou na semana',
      linhas: d.mudancas.length
        ? d.mudancas.map((m) => `${formatarDiaMes(m.quando)} — ${m.codigo}: ${m.de} → ${m.para}`)
        : ['Nenhuma mudança de status.'],
    },
  ]
  if (acoes.length === 0 && prazos.length === 0) secoes.unshift({ titulo: 'Situação', linhas: ['Tudo em dia por aqui.'] })

  const limpo = secoes.map((s) => ({ titulo: s.titulo, linhas: s.linhas.map((l) => linhaUnica(l, 400)) }))
  const rodape = 'Resumo automático do Capta Certo (dados fictícios no ambiente de demonstração).'
  const link = d.linkDoApp && /^https?:\/\/[^\s"'<>]+$/.test(d.linkDoApp) ? d.linkDoApp : null

  const texto =
    limpo.map((s) => `${s.titulo.toUpperCase()}\n${s.linhas.map((l) => `- ${l}`).join('\n')}`).join('\n\n') +
    (link ? `\n\nAbrir o app: ${link}` : '') +
    `\n\n${rodape}`
  const html =
    limpo.map((s) => `<h3>${escaparHtml(s.titulo)}</h3><ul>${s.linhas.map((l) => `<li>${escaparHtml(l)}</li>`).join('')}</ul>`).join('') +
    (link ? `<p><a href="${escaparHtml(link)}">Abrir o app</a></p>` : '') +
    `<p style="color:#555">${escaparHtml(rodape)}</p>`

  return { para: d.para, assunto: `[Capta Certo] Resumo da semana · ${formatarDiaMes(d.hoje)}`, texto, html }
}
