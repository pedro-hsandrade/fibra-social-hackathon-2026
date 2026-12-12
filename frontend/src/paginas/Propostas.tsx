import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AvisoSemNomes } from '../componentes/Avisos.tsx'
import { useDados } from '../contexto/Dados.tsx'
import { chamarFuncao } from '../lib/funcoes.ts'
import type { EvidenciaBanco, PropostaBanco } from '../lib/banco.ts'
import { supabase } from '../lib/supabase.ts'
import { diasEntre, formatarData } from '../lib/formatar.ts'
import { STATUS_PROPOSTA, type StatusProposta } from '../regras/index.ts'

// Cor do selo por etapa: cinza/rosa no início, azul em andamento, verde quando avança.
const CLASSE_STATUS: Record<string, string> = {
  Ideia: 'nao',
  'Em preparação': 'nsei',
  'Pronta para envio': 'nsei',
  Submetida: 'acao',
  'Aprovada - em execução': 'ok',
  Concluída: 'ok',
  Reprovada: 'nao',
  Arquivada: 'nao',
}

const PROXIMO: Partial<Record<StatusProposta, StatusProposta>> = {
  Ideia: 'Em preparação',
  'Em preparação': 'Pronta para envio',
  'Pronta para envio': 'Submetida',
  Submetida: 'Aprovada - em execução',
  'Aprovada - em execução': 'Concluída',
}

function Evidencias({ proposta }: { proposta: PropostaBanco }) {
  const [itens, setItens] = useState<EvidenciaBanco[] | null>(null)
  const [erro, setErro] = useState<string | null>(null)

  useEffect(() => {
    let vivo = true
    void supabase
      .from('evidencias')
      .select('*')
      .eq('proposta_id', proposta.id)
      .order('chave')
      .then(({ data, error }) => {
        if (!vivo) return
        if (error) setErro('Não foi possível carregar o roteiro de evidências.')
        else setItens((data ?? []) as EvidenciaBanco[])
      })
    return () => {
      vivo = false
    }
  }, [proposta.id])

  async function alternar(item: EvidenciaBanco) {
    const novo = !item.coletado
    setItens((l) => l?.map((i) => (i.id === item.id ? { ...i, coletado: novo } : i)) ?? null)
    const { error } = await supabase.from('evidencias').update({ coletado: novo }).eq('id', item.id)
    if (error) {
      setItens((l) => l?.map((i) => (i.id === item.id ? { ...i, coletado: !novo } : i)) ?? null)
      setErro('Não foi possível salvar. Tente de novo.')
    }
  }

  if (erro) return <div className="aviso erro" role="alert">{erro}</div>
  if (!itens) return <p className="carregando">Carregando evidências…</p>
  if (itens.length === 0) return <p className="muted small">O roteiro de evidências é criado quando a proposta entra em execução.</p>
  return (
    <div>
      {itens.map((i) => (
        <label key={i.id} className="opcao">
          <input type="checkbox" checked={i.coletado} onChange={() => void alternar(i)} />
          <span>{i.descricao}</span>
        </label>
      ))}
    </div>
  )
}

function CartaoProposta({ p }: { p: PropostaBanco }) {
  const { porId, recarregar, hoje } = useDados()
  const [aberto, setAberto] = useState(false)
  const [motivo, setMotivo] = useState('')
  const [data, setData] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [faltas, setFaltas] = useState<string[]>([])
  const [avisos, setAvisos] = useState<string[]>([])
  const [evidencias, setEvidencias] = useState(false)
  const status = p.status as StatusProposta
  const proximo = PROXIMO[status]
  const op = p.oportunidade_id ? porId(p.oportunidade_id) : undefined
  const classe = CLASSE_STATUS[p.status] ?? 'nsei'

  // Cada etapa pede um dado: data da submissão, prazo da prestação ou data da entrega.
  const campoData: Record<string, { rotulo: string; campo: string } | undefined> = {
    Submetida: { rotulo: 'Data da submissão', campo: 'data_submissao' },
    'Aprovada - em execução': { rotulo: 'Prazo da prestação de contas', campo: 'prazo_prestacao_contas' },
    Concluída: { rotulo: 'Data de entrega da prestação de contas', campo: 'data_entrega_prestacao' },
  }
  const pedeData = proximo ? campoData[proximo] : undefined

  async function mudar(para: StatusProposta, extras: Record<string, unknown> = {}) {
    setEnviando(true)
    setErro(null)
    setFaltas([])
    setAvisos([])
    const r = await chamarFuncao<{ avisos: string[] }>('mudar-status', { proposta_id: p.id, para, ...extras })
    if (!r.ok) {
      setErro(r.erro)
      setFaltas(r.faltas)
    } else {
      setAvisos(r.dados.avisos ?? [])
      setAberto(false)
      setMotivo('')
      setData('')
      await recarregar()
    }
    setEnviando(false)
  }

  const prestacaoEm = p.status === 'Aprovada - em execução' && p.prazo_prestacao_contas ? diasEntre(hoje, p.prazo_prestacao_contas) : null

  return (
    <div className="card pc">
      <div className="topo-pc">
        <span className="nome">
          {p.codigo} · {p.titulo}
          {op && (
            <>
              <br />
              <span className="muted small" style={{ fontWeight: 400 }}>
                {op.linha.codigo} · {op.op.nome}
              </span>
            </>
          )}
        </span>
        <span className={`selo-veredito v-${classe}`}>
          <i aria-hidden="true">•</i>
          {p.status}
        </span>
      </div>
      {prestacaoEm !== null && p.prazo_prestacao_contas && (
        <div className="aviso">
          <strong>
            Prestação de contas em {prestacaoEm} dias ({formatarData(p.prazo_prestacao_contas)}).
          </strong>
          <div className="row" style={{ marginTop: '.5rem' }}>
            <button type="button" className="btn sm" onClick={() => setEvidencias((v) => !v)}>
              {evidencias ? 'Ocultar evidências' : 'Ver evidências'}
            </button>
          </div>
        </div>
      )}
      {evidencias && <Evidencias proposta={p} />}
      {p.observacao && <p className="muted small">{p.observacao}</p>}
      <div className="row">
        {['Ideia', 'Em preparação'].includes(p.status) || p.rascunho.secoes ? (
          <Link className="btn sm" to={`/propostas/${p.codigo}/rascunho`}>
            Abrir rascunho
          </Link>
        ) : null}
        {proximo && (
          <button type="button" className="btn sec sm" onClick={() => setAberto((a) => !a)} aria-expanded={aberto}>
            Avançar para “{proximo}”
          </button>
        )}
        {status === 'Aprovada - em execução' && !evidencias && prestacaoEm === null && (
          <button type="button" className="btn sec sm" onClick={() => setEvidencias(true)}>
            Ver evidências
          </button>
        )}
      </div>
      {aberto && proximo && (
        <div className="stack">
          {pedeData && (
            <label className="small">
              {pedeData.rotulo}
              <br />
              <input type="date" value={data} onChange={(e) => setData(e.target.value)} />
            </label>
          )}
          <button
            type="button"
            className="btn sm"
            disabled={enviando}
            onClick={() => void mudar(proximo, pedeData && data ? { [pedeData.campo]: data } : {})}
          >
            {enviando ? 'Salvando…' : `Confirmar: ${proximo}`}
          </button>
        </div>
      )}
      {['Ideia', 'Em preparação', 'Pronta para envio', 'Submetida', 'Aprovada - em execução'].includes(p.status) && (
        <details>
          <summary className="sm">Mais opções</summary>
          <div className="stack">
            <label className="small">
              Motivo (obrigatório para arquivar{status === 'Submetida' ? ', reprovar' : ''} ou voltar etapa)
              <br />
              <textarea rows={2} value={motivo} onChange={(e) => setMotivo(e.target.value)} style={{ width: '100%' }} maxLength={5000} />
            </label>
            <AvisoSemNomes />
            <div className="row">
              {status === 'Submetida' && (
                <button type="button" className="btn sec sm" disabled={enviando} onClick={() => void mudar('Reprovada', { motivo })}>
                  Marcar como reprovada
                </button>
              )}
              <button type="button" className="btn sec sm" disabled={enviando} onClick={() => void mudar('Arquivada', { motivo })}>
                Arquivar
              </button>
            </div>
          </div>
        </details>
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
      {avisos.map((a) => (
        <div key={a} className="aviso" role="status">{a}</div>
      ))}
    </div>
  )
}

export function Propostas() {
  const { propostas } = useDados()
  const ordem = (s: string) => STATUS_PROPOSTA.indexOf(s as StatusProposta)
  const lista = [...propostas].sort((a, b) => ordem(a.status) - ordem(b.status) || a.codigo.localeCompare(b.codigo))
  return (
    <>
      <div className="page-head">
        <h1>Propostas</h1>
      </div>
      <div className="stack">
        {lista.map((p) => (
          <CartaoProposta key={p.id} p={p} />
        ))}
        {lista.length === 0 && (
          <div className="card muted">
            Nenhuma proposta ainda. Abra uma oportunidade em <Link to="/hoje">Hoje</Link> e toque em “Gerar rascunho”.
          </div>
        )}
      </div>
    </>
  )
}
