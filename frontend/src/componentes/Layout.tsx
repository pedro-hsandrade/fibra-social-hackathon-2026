import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import logo from '../assets/logo.png'
import { useDados } from '../contexto/Dados.tsx'
import { AvisoDadosFicticios } from './Avisos.tsx'
import { useSessao } from '../contexto/Sessao.tsx'

const ITENS = [
  { para: '/hoje', texto: 'Hoje', icone: 'M3 11l9-8 9 8M5 10v10h14V10' },
  { para: '/destravar', texto: 'Destravar', icone: 'M8 12.5l3 3 5-6M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
  { para: '/propostas', texto: 'Propostas', icone: 'M6 3h9l4 4v14H6zM14 3v5h5' },
  { para: '/avisos', texto: 'Avisos', icone: 'M6 17V11a6 6 0 0112 0v6l2 2H4zM10 21h4' },
  { para: '/perfil', texto: 'Perfil', icone: 'M16 8a4 4 0 11-8 0 4 4 0 018 0zM4 21c1-5 15-5 16 0' },
]

export function Layout() {
  const [aberto, setAberto] = useState(false)
  const { sair } = useSessao()
  const { estado, erro, perfil } = useDados()

  return (
    <div className="shell">
      <header className="topo">
        <button type="button" className="menu-btn" aria-label="Abrir menu" aria-expanded={aberto} aria-controls="menu" onClick={() => setAberto((a) => !a)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <div className="marca">
          <img src={logo} alt="Logo Casa da Criança Marcelo Asfora" />
          <div>
            Capta Certo
            <small>{perfil?.nome ?? 'Casa da Criança Marcelo Asfora'}</small>
          </div>
        </div>
        <nav id="menu" className={`menu${aberto ? ' aberto' : ''}`} aria-label="Principal">
          {ITENS.map((i) => (
            <NavLink key={i.para} to={i.para} onClick={() => setAberto(false)}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={i.icone} />
              </svg>
              <span>{i.texto}</span>
            </NavLink>
          ))}
        </nav>
        <button type="button" className="sair" onClick={() => void sair()}>
          Sair
        </button>
      </header>
      {aberto && <div className="cortina" onClick={() => setAberto(false)} />}
      <main tabIndex={-1}>
        <AvisoDadosFicticios />
        {estado === 'carregando' && <p className="carregando" role="status">Carregando…</p>}
        {estado === 'erro' && <div className="aviso erro" role="alert">{erro}</div>}
        {estado === 'pronto' && !perfil && (
          <div className="aviso" role="alert">
            O perfil da OSC ainda não foi cadastrado para este usuário. Peça para carregar os dados da organização.
          </div>
        )}
        {estado === 'pronto' && perfil && <Outlet />}
      </main>
    </div>
  )
}
