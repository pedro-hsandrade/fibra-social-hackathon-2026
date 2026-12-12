import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { supabase } from '../lib/supabase.ts'

interface Usuario {
  id: string
  email: string
}

interface ValorSessao {
  carregando: boolean
  usuario: Usuario | null
  entrar: (email: string, senha: string) => Promise<string | null>
  sair: () => Promise<void>
}

const Contexto = createContext<ValorSessao | null>(null)

export function ProvedorSessao({ children }: { children: ReactNode }) {
  const [carregando, setCarregando] = useState(true)
  const [usuario, setUsuario] = useState<Usuario | null>(null)

  useEffect(() => {
    const aplicar = (u: { id: string; email?: string } | null | undefined) =>
      setUsuario(u ? { id: u.id, email: u.email ?? '' } : null)
    void supabase.auth.getSession().then(({ data }) => {
      aplicar(data.session?.user)
      setCarregando(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_evento, sessao) => aplicar(sessao?.user))
    return () => data.subscription.unsubscribe()
  }, [])

  const entrar = useCallback(async (email: string, senha: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha })
    // Mensagem única: não diz se foi o e-mail ou a senha que errou.
    return error ? 'E-mail ou senha incorretos.' : null
  }, [])

  const sair = useCallback(async () => {
    await supabase.auth.signOut()
  }, [])

  const valor = useMemo(() => ({ carregando, usuario, entrar, sair }), [carregando, usuario, entrar, sair])
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

export function useSessao(): ValorSessao {
  const v = useContext(Contexto)
  if (!v) throw new Error('useSessao fora do ProvedorSessao')
  return v
}
