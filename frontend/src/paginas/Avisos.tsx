import { useCallback, useEffect, useState } from 'react'
import { useSessao } from '../contexto/Sessao.tsx'
import type { AvisosBanco } from '../lib/banco.ts'
import { chamarFuncao } from '../lib/funcoes.ts'
import { supabase } from '../lib/supabase.ts'

const TIPOS: { chave: string; texto: string }[] = [
  { chave: 'inscricao', texto: 'Prazo de inscrição' },
  { chave: 'documento', texto: 'Certidão a vencer' },
  { chave: 'prestacao', texto: 'Prestação de contas' },
]

export function Avisos() {
  const { usuario } = useSessao()
  const [config, setConfig] = useState<AvisosBanco | null>(null)
  const [carregado, setCarregado] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [link, setLink] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [email, setEmail] = useState('')

  const carregar = useCallback(async () => {
    const { data, error } = await supabase.from('avisos_config').select('*').maybeSingle()
    if (error) setErro('Não foi possível carregar os avisos.')
    else {
      setConfig((data as AvisosBanco | null) ?? null)
      setEmail((data as AvisosBanco | null)?.email_resumo ?? usuario?.email ?? '')
    }
    setCarregado(true)
  }, [usuario?.email])
  useEffect(() => {
    void carregar()
  }, [carregar])

  const conectado = Boolean(config?.telegram_chat_id)

  async function conectar() {
    setOcupado(true)
    setErro(null)
    const r = await chamarFuncao<{ link: string }>('conectar-telegram', { acao: 'conectar' })
    if (!r.ok) setErro(r.erro)
    else setLink(r.dados.link)
    setOcupado(false)
  }
  async function desconectar() {
    setOcupado(true)
    setErro(null)
    const r = await chamarFuncao('conectar-telegram', { acao: 'desconectar' })
    if (!r.ok) setErro(r.erro)
    else {
      setLink(null)
      await carregar()
    }
    setOcupado(false)
  }
  async function alternar(chave: string, ligado: boolean) {
    if (!config) return
    const tipos = { ...config.tipos_ligados, [chave]: ligado }
    setConfig({ ...config, tipos_ligados: tipos })
    const { error } = await supabase.from('avisos_config').update({ tipos_ligados: tipos }).eq('usuario_id', usuario?.id ?? '')
    if (error) {
      setErro('Não foi possível salvar. Tente de novo.')
      await carregar()
    }
  }
  async function salvarEmail() {
    const { error } = await supabase.from('avisos_config').update({ email_resumo: email.trim() || null }).eq('usuario_id', usuario?.id ?? '')
    setErro(error ? 'E-mail inválido ou não foi possível salvar.' : null)
  }

  if (!carregado) return <p className="carregando">Carregando…</p>
  return (
    <>
      <div className="page-head">
        <h1>Avisos</h1>
      </div>
      <div className="stack">
        <div className="card">
          <h2>Telegram</h2>
          <p className="muted small" style={{ margin: '.2rem 0 .6rem' }}>Os lembretes de prazo chegam por aqui.</p>
          <span className={`selo-veredito v-${conectado ? 'ok' : 'nao'}`}>
            <i aria-hidden="true">•</i>
            {conectado ? 'Conectado' : 'Não conectado'}
          </span>
          {link && !conectado && (
            <p className="small" style={{ marginTop: '.6rem' }}>
              Abra o link, toque em “Iniciar” no Telegram e volte aqui (vale por 15 minutos):{' '}
              <a href={link} target="_blank" rel="noopener noreferrer">Abrir o Telegram</a>
            </p>
          )}
          {conectado ? (
            <button type="button" className="btn sec bloco" style={{ marginTop: '.75rem' }} disabled={ocupado} onClick={() => void desconectar()}>
              Desconectar Telegram
            </button>
          ) : (
            <>
              <button type="button" className="btn bloco" style={{ marginTop: '.75rem' }} disabled={ocupado} onClick={() => void conectar()}>
                {link ? 'Gerar novo link' : 'Conectar Telegram'}
              </button>
              {link && (
                <button type="button" className="btn sec bloco" style={{ marginTop: '.5rem' }} onClick={() => void carregar()}>
                  Já iniciei no Telegram
                </button>
              )}
            </>
          )}
        </div>
        <div className="card">
          <h2>Quais lembretes receber</h2>
          {!config && <p className="muted small">Conecte o Telegram para escolher os lembretes. Enquanto isso, só os críticos vão por e-mail.</p>}
          <div style={{ marginTop: '.3rem' }}>
            {TIPOS.map((t) => (
              <label key={t.chave} className="opcao">
                <input type="checkbox" disabled={!config} checked={config?.tipos_ligados?.[t.chave] ?? true} onChange={(e) => void alternar(t.chave, e.target.checked)} />
                <span>{t.texto}</span>
              </label>
            ))}
          </div>
        </div>
        <div className="card">
          <h2>E-mail do resumo semanal</h2>
          <p className="muted small">Toda segunda-feira, às 8h.</p>
          <div className="pc row" style={{ marginTop: '.5rem' }}>
            <input type="email" aria-label="E-mail do resumo semanal" disabled={!config} value={email} onChange={(e) => setEmail(e.target.value)} style={{ flex: 1, minWidth: '12rem' }} />
            <button type="button" className="btn sm" disabled={!config} onClick={() => void salvarEmail()}>Salvar</button>
          </div>
        </div>
        {erro && <div className="aviso erro" role="alert">{erro}</div>}
      </div>
    </>
  )
}
