import { FunctionsHttpError } from '@supabase/supabase-js'
import { supabase } from './supabase.ts'

export type RespostaFuncao<T> = { ok: true; dados: T } | { ok: false; erro: string; faltas: string[] }

// Chama uma Edge Function com o login da usuária. Erros viram texto simples para a tela.
export async function chamarFuncao<T>(nome: string, corpo: Record<string, unknown>): Promise<RespostaFuncao<T>> {
  const { data, error } = await supabase.functions.invoke(nome, { body: corpo })
  if (!error) return { ok: true, dados: data as T }
  let erro = 'Não foi possível concluir agora. Tente de novo.'
  let faltas: string[] = []
  if (error instanceof FunctionsHttpError) {
    try {
      const detalhe = (await error.context.json()) as { erro?: unknown; faltas?: unknown }
      if (typeof detalhe.erro === 'string') erro = detalhe.erro
      if (Array.isArray(detalhe.faltas)) faltas = detalhe.faltas.filter((f): f is string => typeof f === 'string')
    } catch {
      // resposta sem corpo legível: fica a mensagem padrão
    }
  }
  return { ok: false, erro, faltas }
}
