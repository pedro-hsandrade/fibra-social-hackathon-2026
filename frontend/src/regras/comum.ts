// Comparações usadas por mais de uma regra (elegibilidade e score).

import type { Abrangencia, Oportunidade, PerfilOsc } from './tipos.ts'
import { normalizar } from './utils.ts'

export interface Sobreposicao {
  de: number
  ate: number
  anos: number // 0 quando não há idade em comum
}

// Idades em comum entre o público do edital e o da OSC. null se o edital não informa a faixa.
export function sobreposicao(op: Oportunidade, perfil: PerfilOsc): Sobreposicao | null {
  if (op.idadeMin === null || op.idadeMax === null) return null
  const de = Math.max(op.idadeMin, perfil.idadeMin)
  const ate = Math.min(op.idadeMax, perfil.idadeMax)
  return ate >= de ? { de, ate, anos: ate - de + 1 } : { de, ate, anos: 0 }
}

// true = o território do edital inclui a OSC; false = não inclui; null = não informado.
export function abrangenciaCombina(a: Abrangencia, perfil: PerfilOsc): boolean | null {
  switch (a.nivel) {
    case 'nacional':
    case 'online':
      return true
    case 'municipio':
      return a.valor === normalizar(perfil.cidade)
    case 'estado':
      return a.valor === normalizar(perfil.uf)
    case 'regiao':
      return a.valor === normalizar(perfil.regiao)
    default:
      return null
  }
}

// "Sede no Recife", "Sede na Região Sul": a localização da OSC é compatível com o local exigido?
export function localCombina(local: string, perfil: PerfilOsc): boolean {
  const n = normalizar(local).replace(/^regiao\s+/, '')
  return [perfil.cidade, perfil.uf, perfil.regiao].some((v) => normalizar(v) === n)
}
