import { createClient } from '@supabase/supabase-js'

// Chaves PÚBLICAS (protegidas pelas regras RLS do banco). Nunca coloque chave secreta aqui.
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const chave = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabaseConfigurado = Boolean(url && chave)

export const supabase = createClient(url ?? 'http://127.0.0.1:54321', chave ?? 'sem-chave', {
  auth: { persistSession: true, autoRefreshToken: true },
})
