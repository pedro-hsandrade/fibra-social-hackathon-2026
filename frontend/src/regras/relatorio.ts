// RN-06: relatório da coordenação (ordem da lista, ações para destravar e resumo do dia).

import { ROTULOS_DOCUMENTOS } from './config.ts'
import type { AcaoDestravar, Analise, ChaveDocumento, Documento, ResumoDoDia } from './tipos.ts'

const ORDEM_VEREDITO: Record<string, number> = { atende: 0, depende_de_acao: 1, nao_sei: 2 }

// Aba "Recomendadas": Atende → Depende de ação → Não sei. Dentro de cada veredito, Score maior
// primeiro; depois prazo mais próximo ("sempre aberta" e "não informado" ficam por último).
// "Não atende" fica de fora (vai para "Descartadas").
export function ordenarRecomendadas(analises: Analise[]): Analise[] {
  return analises
    .filter((a) => a.veredito !== 'nao_atende')
    .sort((a, b) => {
      const porVeredito = ORDEM_VEREDITO[a.veredito] - ORDEM_VEREDITO[b.veredito]
      if (porVeredito !== 0) return porVeredito
      const porScore = (b.score?.total ?? 0) - (a.score?.total ?? 0)
      if (porScore !== 0) return porScore
      if (a.prazoDefinido !== b.prazoDefinido) return a.prazoDefinido ? -1 : 1
      return a.dataReferencia.localeCompare(b.dataReferencia)
    })
}

// "Ações para destravar": uma linha por documento, com a data limite e as oportunidades que dependem dele.
// A ordem das oportunidades segue a ordem da lista recebida (passe a lista já priorizada).
export function acoesParaDestravar(analises: Analise[], documentos: Documento[], hoje: string): AcaoDestravar[] {
  const porDocumento = new Map<ChaveDocumento, Analise[]>()
  for (const a of analises) {
    if (a.veredito === 'nao_atende') continue
    for (const p of a.pendencias) porDocumento.set(p.chave, [...(porDocumento.get(p.chave) ?? []), a])
  }

  const acoes: AcaoDestravar[] = []
  for (const [chave, lista] of porDocumento) {
    const pendencias = lista.flatMap((a) => a.pendencias.filter((p) => p.chave === chave))
    const doc = documentos.find((d) => d.chave === chave)
    const renovar = pendencias.some((p) => p.motivo === 'vencido' || p.motivo === 'vence_antes_do_prazo')

    // Data limite = a menor entre a validade atual (se o documento ainda vale) e o prazo mais próximo.
    const candidatas = lista.map((a) => a.dataReferencia)
    if (doc && doc.validoAte && doc.validoAte >= hoje && ['valida', 'valido', 'ok'].includes(doc.situacao)) {
      candidatas.push(doc.validoAte)
    }
    acoes.push({
      chave,
      acao: `${renovar ? 'Renovar' : 'Providenciar'} ${ROTULOS_DOCUMENTOS[chave].acao}`,
      dataLimite: candidatas.sort()[0],
      oportunidades: lista.map((a) => a.oportunidadeId),
      vencido: pendencias.some((p) => p.motivo === 'vencido'),
    })
  }
  return acoes.sort((a, b) => a.dataLimite.localeCompare(b.dataLimite) || a.chave.localeCompare(b.chave))
}

export function resumoDoDia(analises: Analise[], acoes: AcaoDestravar[]): ResumoDoDia {
  const conta = (v: string) => analises.filter((a) => a.veredito === v).length
  return {
    atendem: conta('atende'),
    dependemDeAcao: conta('depende_de_acao'),
    naoSei: conta('nao_sei'),
    urgentes: analises.filter((a) => a.urgente && a.veredito !== 'nao_atende').length,
    documentosARegularizar: acoes.length,
  }
}
