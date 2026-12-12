// Envio pelo Bot API do Telegram. O token fica só nos segredos da função: ele vai na URL da API,
// então a URL e o corpo da resposta NUNCA entram em mensagem de erro nem em log.

import type { Fetcher } from './email.ts'

export function criarEnviadorTelegram(token: string, fetcher: Fetcher): (chatId: number, texto: string) => Promise<void> {
  return async (chatId, texto) => {
    const r = await fetcher(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // Sem parse_mode: o texto vai como texto puro, então nada digitado pelo usuário vira formatação/link.
      body: JSON.stringify({ chat_id: chatId, text: texto.slice(0, 4000), disable_web_page_preview: true }),
      signal: AbortSignal.timeout(10_000),
    })
    if (!r.ok) throw new Error(`Telegram respondeu ${r.status}`)
  }
}
