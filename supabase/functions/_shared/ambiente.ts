// Configuração lida dos segredos da função. Funções puras: recebem o "env" e não leem nada global.

import { ehDataIso } from './entrada.ts'

// "Hoje" em Recife. No hackathon, DATA_REFERENCIA fixa o dia (2026-12-12) para a demo ser reproduzível.
export function hojeEmRecife(agora: Date, referencia?: string | null): string {
  if (referencia) {
    if (!ehDataIso(referencia)) throw new Error('DATA_REFERENCIA inválida (use AAAA-MM-DD).')
    return referencia
  }
  const partes = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Recife', year: 'numeric', month: '2-digit', day: '2-digit' }).format(agora)
  return partes // en-CA já formata como AAAA-MM-DD
}

// ORIGENS_PERMITIDAS = "https://meu-app.vercel.app,http://localhost:5173". Só http/https, sem coringa.
export function lerOrigens(valor: string | undefined): string[] {
  return (valor ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter((o) => /^https?:\/\/[^\s*/]+$/.test(o))
}
