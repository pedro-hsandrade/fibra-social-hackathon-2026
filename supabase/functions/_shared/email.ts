// Envio de e-mail pelo Resend (API HTTP). A chave vem só dos segredos da função e nunca é registrada.

export interface MensagemEmail {
  para: string
  assunto: string
  texto: string
  html: string
}

export type Fetcher = (url: string, init: { method: string; headers: Record<string, string>; body: string; signal?: AbortSignal }) => Promise<{
  ok: boolean
  status: number
}>

export function criarEnviadorResend(chaveApi: string, remetente: string, fetcher: Fetcher): (m: MensagemEmail) => Promise<void> {
  return async (m) => {
    const limite = AbortSignal.timeout(10_000)
    const r = await fetcher('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${chaveApi}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: remetente, to: [m.para], subject: m.assunto, text: m.texto, html: m.html }),
      signal: limite,
    })
    // A mensagem de erro não inclui o corpo da resposta nem cabeçalhos: só o código.
    if (!r.ok) throw new Error(`Resend respondeu ${r.status}`)
  }
}
