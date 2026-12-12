import { useState, type FormEvent } from 'react'
import logo from '../assets/logo.png'
import { AvisoDadosFicticios } from '../componentes/Avisos.tsx'
import { useSessao } from '../contexto/Sessao.tsx'
import { supabaseConfigurado } from '../lib/supabase.ts'

export function Login() {
  const { entrar } = useSessao()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setEnviando(true)
    setErro(await entrar(email, senha))
    setEnviando(false)
  }

  return (
    <div className="login">
      <div className="lado">
        <img src={logo} alt="Logo Casa da Criança Marcelo Asfora" />
        <h1>Capta Certo</h1>
        <p>Editais, prazos e documentos da sua OSC em um só lugar.</p>
      </div>
      <div className="formulario">
        <form className="caixa" onSubmit={(e) => void enviar(e)}>
          <h2 style={{ fontSize: '1.3rem' }}>Entrar</h2>
          {!supabaseConfigurado && (
            <p className="aviso erro" role="alert" style={{ marginTop: '.6rem' }}>
              Falta configurar VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no arquivo frontend/.env.
            </p>
          )}
          <label htmlFor="email">E-mail</label>
          <input id="email" type="email" required placeholder="coordenacao@exemplo.org" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <label htmlFor="senha">Senha</label>
          <input id="senha" type="password" required placeholder="Sua senha" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} />
          {erro && (
            <p className="aviso erro" role="alert" style={{ marginTop: '.8rem' }}>
              {erro}
            </p>
          )}
          <div style={{ marginTop: '1rem' }}>
            <AvisoDadosFicticios />
          </div>
          <button type="submit" className="btn bloco" disabled={enviando || !supabaseConfigurado}>
            {enviando ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
      </div>
    </div>
  )
}
