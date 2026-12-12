import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AvisoSemNomes } from '../componentes/Avisos.tsx'
import { SeloVeredito } from '../componentes/Selos.tsx'
import { useDados } from '../contexto/Dados.tsx'
import type { AtividadeBanco } from '../lib/banco.ts'
import { atividadeDe } from '../lib/banco.ts'
import { chamarFuncao } from '../lib/funcoes.ts'
import { formatarData, formatarReais } from '../lib/formatar.ts'
import { supabase } from '../lib/supabase.ts'
import { SECOES, temPreencher, validarOrcamento, type SecaoId } from '../regras/index.ts'

// Destaca [PREENCHER: ...] no texto, para a usuária ver o que a IA não sabia.
function Texto({ texto }: { texto: string }): ReactNode {
  const partes = texto.split(/(\[PREENCHER[^\]]*\])/g)
  return partes.map((t, i) => (t.startsWith('[PREENCHER') ? <span key={i} className="preencher">{t}</span> : <span key={i}>{t}</span>))
}

function Secao({ id, titulo, numero, texto, editavel, aoSalvar, aoGerar }: {
  id: SecaoId
  titulo: string
  numero: number
  texto: string
  editavel: boolean
  aoSalvar: (id: SecaoId, texto: string) => Promise<void>
  aoGerar: (id: SecaoId) => Promise<void>
}) {
  const [editando, setEditando] = useState(false)
  const [rascunho, setRascunho] = useState(texto)
  const [ocupado, setOcupado] = useState(false)

  return (
    <details className="secao" open={numero === 1}>
      <summary>
        {numero}. {titulo}
      </summary>
      <div className="corpo">
        {editando ? (
          <>
            <textarea value={rascunho} onChange={(e) => setRascunho(e.target.value)} maxLength={20000} aria-label={`Editar ${titulo}`} />
            <AvisoSemNomes />
          </>
        ) : (
          <p><Texto texto={texto || '—'} /></p>
        )}
        {editavel && (
          <div className="row" style={{ marginTop: '.7rem' }}>
            {editando ? (
              <>
                <button
                  type="button"
                  className="btn sm"
                  disabled={ocupado}
                  onClick={() => {
                    setOcupado(true)
                    void aoSalvar(id, rascunho).then(() => {
                      setOcupado(false)
                      setEditando(false)
                    })
                  }}
                >
                  Salvar
                </button>
                <button type="button" className="btn sec sm" onClick={() => { setRascunho(texto); setEditando(false) }}>Cancelar</button>
              </>
            ) : (
              <button type="button" className="btn sec sm" onClick={() => { setRascunho(texto); setEditando(true) }}>Editar</button>
            )}
            <button
              type="button"
              className="btn sec sm"
              disabled={ocupado}
              onClick={() => {
                setOcupado(true)
                void aoGerar(id).then(() => setOcupado(false))
              }}
            >
              Gerar de novo
            </button>
          </div>
        )}
      </div>
    </details>
  )
}

function Orcamento({ propostaId, organizacao, editavel, oportunidade }: {
  propostaId: string
  organizacao: string
  editavel: boolean
  oportunidade: Parameters<typeof validarOrcamento>[1]
}) {
  const [itens, setItens] = useState<AtividadeBanco[] | null>(null)
  const [nome, setNome] = useState('')
  const [valor, setValor] = useState('')
  const [erro, setErro] = useState<string | null>(null)

  const carregar = useCallback(async () => {
    const { data, error } = await supabase.from('atividades_orcamento').select('*').eq('proposta_id', propostaId).order('ordem')
    if (error) setErro('Não foi possível carregar o orçamento.')
    else setItens((data ?? []) as AtividadeBanco[])
  }, [propostaId])
  useEffect(() => {
    void carregar()
  }, [carregar])

  async function adicionar() {
    const v = Number(valor.replace(',', '.'))
    if (!nome.trim() || !(v > 0)) {
      setErro('Informe o nome da atividade e um valor maior que zero.')
      return
    }
    setErro(null)
    const { error } = await supabase.from('atividades_orcamento').insert({
      organizacao_id: organizacao,
      proposta_id: propostaId,
      ordem: (itens?.length ?? 0) + 1,
      nome: nome.trim(),
      valor: v,
    })
    if (error) setErro('Não foi possível salvar a atividade.')
    else {
      setNome('')
      setValor('')
      await carregar()
    }
  }
  async function remover(id: string) {
    const { error } = await supabase.from('atividades_orcamento').delete().eq('id', id)
    if (error) setErro('Não foi possível remover a atividade.')
    else await carregar()
  }

  if (!itens) return <p className="carregando">Carregando orçamento…</p>
  const r = validarOrcamento(itens.map(atividadeDe), oportunidade)
  return (
    <div className="stack">
      {itens.length === 0 && <p className="muted small">Nenhuma atividade ainda.</p>}
      {itens.map((a) => (
        <div key={a.id} className="cert">
          <span>{a.nome}</span>
          <span className="row">
            {formatarReais(Number(a.valor))}
            {editavel && (
              <button type="button" className="btn sec sm" onClick={() => void remover(a.id)} aria-label={`Remover ${a.nome}`}>
                Remover
              </button>
            )}
          </span>
        </div>
      ))}
      <p>
        <strong>Total: {formatarReais(r.total)}</strong>
      </p>
      {[...r.avisos, ...(itens.length ? r.erros : [])].map((m) => (
        <div key={m} className="aviso" role="status">{m}</div>
      ))}
      {editavel && <AvisoSemNomes />}
      {editavel && (
        <div className="pc row">
          <input placeholder="Nome da atividade" aria-label="Nome da atividade" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={300} style={{ font: 'inherit', minHeight: 44, flex: 1, minWidth: '10rem', borderRadius: 10, border: '1px solid var(--line)', padding: '0 .6rem' }} />
          <input placeholder="Valor (R$)" aria-label="Valor em reais" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} style={{ font: 'inherit', minHeight: 44, width: '8rem', borderRadius: 10, border: '1px solid var(--line)', padding: '0 .6rem' }} />
          <button type="button" className="btn sm" onClick={() => void adicionar()}>Adicionar</button>
        </div>
      )}
      {erro && <div className="aviso erro" role="alert">{erro}</div>}
    </div>
  )
}

export function Rascunho() {
  const { codigo } = useParams()
  const { propostas, porId, recarregar, perfil } = useDados()
  const proposta = propostas.find((p) => p.codigo === codigo)
  const item = proposta?.oportunidade_id ? porId(proposta.oportunidade_id) : undefined
  const [erro, setErro] = useState<string | null>(null)
  const [faltas, setFaltas] = useState<string[]>([])
  const [enviando, setEnviando] = useState(false)

  if (!proposta) return <div className="card muted">Proposta não encontrada. <Link to="/propostas">Voltar às propostas</Link></div>

  const secoes = proposta.rascunho.secoes ?? {}
  const editavel = ['Ideia', 'Em preparação'].includes(proposta.status)
  const texto = SECOES.map((s) => secoes[s.id] ?? '').join('\n')
  const pendentes = (texto.match(/\[PREENCHER/g) ?? []).length

  async function salvarSecao(id: SecaoId, novo: string) {
    if (!proposta) return
    const rascunho = { ...proposta.rascunho, secoes: { ...secoes, [id]: novo } }
    const { error } = await supabase.from('propostas').update({ rascunho, rascunho_revisado: false }).eq('id', proposta.id)
    if (error) setErro('Não foi possível salvar a seção.')
    else {
      setErro(null)
      await recarregar()
    }
  }
  async function gerarSecao(id: SecaoId) {
    if (!proposta) return
    const r = await chamarFuncao('gerar-rascunho', { proposta_id: proposta.id, secao: id })
    if (!r.ok) setErro(r.erro)
    else {
      setErro(null)
      await recarregar()
    }
  }
  async function revisado(v: boolean) {
    if (!proposta) return
    const { error } = await supabase.from('propostas').update({ rascunho_revisado: v }).eq('id', proposta.id)
    if (error) setErro('Não foi possível salvar.')
    else await recarregar()
  }
  async function marcarPronta() {
    if (!proposta) return
    setEnviando(true)
    setErro(null)
    setFaltas([])
    const r = await chamarFuncao('mudar-status', { proposta_id: proposta.id, para: 'Pronta para envio' })
    if (!r.ok) {
      setErro(r.erro)
      setFaltas(r.faltas)
    } else await recarregar()
    setEnviando(false)
  }

  return (
    <>
      <Link className="voltar" to={item ? `/hoje/${item.linha.codigo}` : '/propostas'}>
        ← Voltar
      </Link>
      <div className="page-head">
        <h1>Rascunho · {proposta.codigo}</h1>
        <span className="selo-rascunho">{proposta.status === 'Em preparação' || proposta.status === 'Ideia' ? 'RASCUNHO' : proposta.status.toUpperCase()}</span>
      </div>
      <div className="stack">
        <p className="muted small">
          {proposta.titulo}
          {item && ` · ${item.linha.codigo}`}
          {item?.op.prazo.tipo === 'data' && ` · até ${formatarData(item.op.prazo.data)}`}
          {item && (
            <>
              {' '}
              <SeloVeredito resultado={item.analise.veredito} />
            </>
          )}
        </p>
        {proposta.rascunho_sem_ia && <div className="aviso" role="status">{proposta.rascunho.aviso ?? 'Rascunho gerado sem IA.'}</div>}
        <div className="aviso">
          <strong>Revise antes de enviar.</strong> <span className="preencher">[PREENCHER: o que falta]</span> marca o que a IA não sabe.
        </div>
        {SECOES.every((s) => !secoes[s.id]) ? (
          <div className="card muted">Esta proposta ainda não tem rascunho. Abra a oportunidade e toque em “Gerar rascunho”.</div>
        ) : (
          <div>
            {SECOES.map((s, i) => (
              <Secao key={`${s.id}-${secoes[s.id]}`} id={s.id} titulo={s.titulo} numero={i + 1} texto={secoes[s.id] ?? ''} editavel={editavel} aoSalvar={salvarSecao} aoGerar={gerarSecao} />
            ))}
          </div>
        )}
        <div className="card">
          <h2>Orçamento por atividade</h2>
          {perfil && (
            <Orcamento
              propostaId={proposta.id}
              organizacao={perfil.organizacao_id}
              editavel={editavel}
              oportunidade={item?.op ?? { valorMin: null, valorMax: null, contrapartidaPct: null }}
            />
          )}
        </div>
        {editavel && (
          <>
            <label className="opcao" style={{ border: 0 }}>
              <input type="checkbox" checked={proposta.rascunho_revisado} onChange={(e) => void revisado(e.target.checked)} />
              <span>Revisei o rascunho</span>
            </label>
            <div className="barra-fixa">
              <button type="button" className="btn" disabled={enviando || proposta.status !== 'Em preparação'} onClick={() => void marcarPronta()} style={{ flex: 1 }}>
                {enviando ? 'Verificando…' : 'Marcar “Pronta para envio”'}
              </button>
              {(pendentes > 0 || !proposta.rascunho_revisado || (item && item.analise.veredito !== 'atende')) && (
                <p className="small muted" style={{ marginTop: '.35rem' }}>
                  {pendentes > 0 && `Faltam ${pendentes} campos [PREENCHER]. `}
                  {item && item.analise.veredito !== 'atende' && `A ${item.linha.codigo} ainda não está como “Atende”. `}
                  {!proposta.rascunho_revisado && 'Falta marcar “Revisei o rascunho”.'}
                </p>
              )}
              {proposta.status === 'Ideia' && <p className="small muted">Em “Propostas”, avance a proposta para “Em preparação” antes.</p>}
            </div>
          </>
        )}
        {erro && (
          <div className="aviso erro" role="alert">
            {erro}
            {faltas.length > 0 && (
              <ul className="faltas">
                {faltas.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            )}
          </div>
        )}
        {!temPreencher(texto) && texto.trim() !== '' && <p className="src">Nenhum trecho [PREENCHER] pendente.</p>}
      </div>
    </>
  )
}
