// RN-08: orçamento por atividade.

import type { Oportunidade } from './tipos.ts'
import { formatarReais } from './utils.ts'

export interface Atividade {
  nome: string
  descricao: string
  valor: number // em reais
}

export interface ResultadoOrcamento {
  total: number
  valido: boolean
  erros: string[] // bloqueiam o "Pronta para envio"
  avisos: string[] // só informam
}

// Soma em centavos para não ter erro de ponto flutuante.
export function somarOrcamento(atividades: Atividade[]): number {
  return atividades.reduce((t, a) => t + Math.round((Number(a.valor) || 0) * 100), 0) / 100
}

export function validarOrcamento(
  atividades: Atividade[],
  oportunidade: Pick<Oportunidade, 'valorMin' | 'valorMax' | 'contrapartidaPct'>,
): ResultadoOrcamento {
  const erros: string[] = []
  const avisos: string[] = []
  const total = somarOrcamento(atividades)

  if (atividades.length === 0) erros.push('Cadastre pelo menos uma atividade no orçamento.')
  atividades.forEach((a, i) => {
    if (!a.nome.trim()) erros.push(`Atividade ${i + 1}: informe o nome.`)
    if (!(Number(a.valor) > 0)) erros.push(`Atividade ${a.nome.trim() || i + 1}: o valor precisa ser maior que zero.`)
  })

  const { valorMin, valorMax } = oportunidade
  if (atividades.length > 0) {
    const abaixo = valorMin !== null && total < valorMin
    const acima = valorMax !== null && total > valorMax
    if (abaixo || acima) {
      const faixa =
        valorMin !== null && valorMax !== null
          ? `${formatarReais(valorMin)} a ${formatarReais(valorMax)}`
          : valorMax !== null
            ? `até ${formatarReais(valorMax)}`
            : `a partir de ${formatarReais(valorMin as number)}`
      erros.push(`O total (${formatarReais(total)}) está fora da faixa do edital (${faixa}).`)
    }
  }

  const pct = oportunidade.contrapartidaPct
  if (pct !== null && pct > 0) {
    avisos.push(
      `Contrapartida exigida: ${pct}% = ${formatarReais((total * pct) / 100)} (valor que a OSC precisa garantir).`,
    )
  }

  return { total, valido: erros.length === 0, erros, avisos }
}
