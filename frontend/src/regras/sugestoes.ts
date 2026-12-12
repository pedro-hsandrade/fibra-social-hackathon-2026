// CA-38: proposta em "Ideia" sem oportunidade não vai para "Em preparação".
// O sistema bloqueia e sugere as oportunidades da mesma área que ainda não foram descartadas.

import { AREAS } from './config.ts'
import { ordenarRecomendadas } from './relatorio.ts'
import type { Analise, Oportunidade } from './tipos.ts'
import { normalizar } from './utils.ts'

// A proposta não tem coluna de área: a área vem do título ("Esporte e cidadania 2027" -> Esporte).
// "Geral" não conta (todo edital geral apareceria para qualquer ideia).
export function areaDaProposta(titulo: string): string | null {
  const n = normalizar(titulo)
  if (!n) return null
  return AREAS.filter((a) => a !== 'Geral').find((a) => n.includes(normalizar(a))) ?? null
}

export interface SugestaoOportunidade {
  id: string
  nome: string
  veredito: Analise['veredito']
}

// Mesma ordem da aba "Recomendadas": Atende, Depende de ação, Não sei; Score maior primeiro.
// "Não atende" (descartada) e campanha própria de doação ficam de fora.
export function sugerirOportunidades(
  tituloProposta: string,
  oportunidades: Oportunidade[],
  analises: Analise[],
): { area: string; sugestoes: SugestaoOportunidade[] } | null {
  const area = areaDaProposta(tituloProposta)
  if (!area) return null
  const daArea = new Map(oportunidades.filter((o) => !o.campanhaPropria && o.areas.includes(area)).map((o) => [o.id, o]))
  const sugestoes = ordenarRecomendadas(analises.filter((a) => daArea.has(a.oportunidadeId))).map((a) => ({
    id: a.oportunidadeId,
    nome: (daArea.get(a.oportunidadeId) as Oportunidade).nome,
    veredito: a.veredito,
  }))
  return { area, sugestoes }
}
