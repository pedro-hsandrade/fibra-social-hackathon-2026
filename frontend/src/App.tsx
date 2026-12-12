import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './componentes/Layout.tsx'
import { ProvedorDados } from './contexto/Dados.tsx'
import { ProvedorSessao, useSessao } from './contexto/Sessao.tsx'
import { Avisos } from './paginas/Avisos.tsx'
import { Destravar } from './paginas/Destravar.tsx'
import { Hoje } from './paginas/Hoje.tsx'
import { Login } from './paginas/Login.tsx'
import { Perfil } from './paginas/Perfil.tsx'
import { Propostas } from './paginas/Propostas.tsx'
import { Rascunho } from './paginas/Rascunho.tsx'

function Rotas() {
  const { carregando, usuario } = useSessao()
  if (carregando) return <p className="carregando" role="status" style={{ padding: '1rem' }}>Carregando…</p>
  if (!usuario) return <Login />
  return (
    <ProvedorDados key={usuario.id}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/hoje" element={<Hoje />} />
          <Route path="/hoje/:codigo" element={<Hoje />} />
          <Route path="/destravar" element={<Destravar />} />
          <Route path="/propostas" element={<Propostas />} />
          <Route path="/propostas/:codigo/rascunho" element={<Rascunho />} />
          <Route path="/avisos" element={<Avisos />} />
          <Route path="/perfil" element={<Perfil />} />
          <Route path="*" element={<Navigate to="/hoje" replace />} />
        </Route>
      </Routes>
    </ProvedorDados>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <ProvedorSessao>
        <Rotas />
      </ProvedorSessao>
    </BrowserRouter>
  )
}
