// Funções pequenas de texto e de data, sem dependências.

export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

function paraUtc(iso: string): number {
  const [a, m, d] = iso.split('-').map(Number)
  return Date.UTC(a, m - 1, d)
}

// Dias de "de" até "ate" (negativo se "ate" for antes de "de").
export function diasEntre(de: string, ate: string): number {
  return Math.round((paraUtc(ate) - paraUtc(de)) / 86_400_000)
}

export function somarDias(iso: string, dias: number): string {
  return new Date(paraUtc(iso) + dias * 86_400_000).toISOString().slice(0, 10)
}

export function formatarData(iso: string): string {
  const [a, m, d] = iso.split('-')
  return `${d}/${m}/${a}`
}

export function formatarDiaMes(iso: string): string {
  const [, m, d] = iso.split('-')
  return `${d}/${m}`
}

export function anoDe(iso: string): number {
  return Number(iso.slice(0, 4))
}

export function formatarReais(valor: number): string {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }).replace(/\u00a0/g, ' ')
}

export function arredondar(n: number): number {
  return Math.round(n + 1e-9) // 0,5 sobe
}
