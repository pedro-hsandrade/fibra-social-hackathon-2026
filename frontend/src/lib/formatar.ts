import type { Analise, Oportunidade, Resultado } from '../regras/index.ts'
import { diasEntre, formatarData, formatarDiaMes, formatarReais } from '../regras/utils.ts'

export { diasEntre, formatarData, formatarDiaMes, formatarReais }

export const VEREDITO: Record<Resultado, { classe: 'ok' | 'acao' | 'nsei' | 'nao'; simbolo: string; texto: string }> = {
  atende: { classe: 'ok', simbolo: '✓', texto: 'Atende' },
  depende_de_acao: { classe: 'acao', simbolo: '!', texto: 'Depende de ação' },
  nao_sei: { classe: 'nsei', simbolo: '?', texto: 'Não sei' },
  nao_atende: { classe: 'nao', simbolo: '✕', texto: 'Não atende' },
}

export const NOME_DA_REGRA: Record<string, string> = {
  'R-01': 'Prazo',
  'R-02': 'Público',
  'R-03': 'Abrangência',
  'R-04': 'Área',
  'R-05': 'Documentos',
  'R-06': 'Registro (CMDCA)',
  'R-07': 'Requisito formal',
  'R-08': 'Tempo de atuação',
  'R-09': 'Contrapartida',
}

export function faixaDeValor(op: Pick<Oportunidade, 'valorMin' | 'valorMax'>): string {
  const { valorMin: min, valorMax: max } = op
  if (min !== null && max !== null) return `${formatarReais(min)} a ${formatarReais(max)}`
  if (max !== null) return `até ${formatarReais(max)}`
  if (min !== null) return `a partir de ${formatarReais(min)}`
  return 'Valor não informado'
}

export function quandoPrazo(op: Pick<Oportunidade, 'prazo'>, analise: Pick<Analise, 'diasParaPrazo'>): string {
  if (op.prazo.tipo === 'sempre_aberta') return 'Sempre aberta'
  if (op.prazo.tipo === 'nao_informado') return 'Prazo não informado'
  const d = analise.diasParaPrazo
  const resto = d === null ? '' : d < 0 ? ' · encerrado' : d === 0 ? ' · vence hoje' : ` · em ${d} ${d === 1 ? 'dia' : 'dias'}`
  return `Até ${formatarData(op.prazo.data)}${resto}`
}

// Uma frase que explica o veredito no cartão.
export function motivoResumido(a: Analise): string {
  if (a.veredito === 'atende') return a.confirme[0] ?? 'Atende às regras de elegibilidade.'
  return a.regras.find((r) => r.resultado === a.veredito)?.motivo ?? ''
}

export const hojeIso = (): string => {
  const fixa = import.meta.env.VITE_DATA_REFERENCIA as string | undefined
  if (fixa && /^\d{4}-\d{2}-\d{2}$/.test(fixa)) return fixa
  // Data de hoje em Recife (a OSC é de lá), não a do servidor.
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Recife' }).format(new Date())
}
