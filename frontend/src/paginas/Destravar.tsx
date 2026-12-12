import { useState } from 'react'
import { Link } from 'react-router-dom'
import { SeloVeredito } from '../componentes/Selos.tsx'
import { useDados } from '../contexto/Dados.tsx'
import { diasEntre, formatarDiaMes } from '../lib/formatar.ts'
import type { AcaoDestravar } from '../regras/index.ts'

function CartaoAcao({ acao, feita }: { acao: AcaoDestravar; feita: boolean }) {
  const { hoje, porId, marcarDocumentoFeito, desfazerDocumento, documentos } = useDados()
  const [validade, setValidade] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)
  const doc = documentos.find((d) => d.chave === acao.chave)
  const dias = diasEntre(hoje, acao.dataLimite)

  async function marcar() {
    setSalvando(true)
    setErro(await marcarDocumentoFeito(acao, validade || null))
    setSalvando(false)
  }
  async function desfazer() {
    setSalvando(true)
    setErro(await desfazerDocumento(acao.chave))
    setSalvando(false)
  }

  return (
    <details className={`card acao${feita ? ' feita' : ''}`}>
      <summary>
        <div className="data">
          {formatarDiaMes(acao.dataLimite)}
          <small>{feita ? 'prazo' : dias < 0 ? 'prazo vencido' : `em ${dias} dias`}</small>
        </div>
        <div className="oque">{acao.acao}</div>
        <div>
          {feita ? (
            <span className="selo-veredito v-ok">
              <i aria-hidden="true">✓</i>Feita em {formatarDiaMes(hoje)}
            </span>
          ) : (
            <>
              {acao.vencido && <span className="tag">Vencido</span>} <span className="muted small">Libera {acao.oportunidades.length} oportunidades</span>
            </>
          )}
        </div>
      </summary>
      <div className="dentro">
        {doc && (
          <p className="muted small">
            {doc.nome}
            {doc.emissor ? ` · ${doc.emissor}` : ''}
          </p>
        )}
        <p className="small" style={{ marginTop: '.7rem' }}>
          <strong>{feita ? 'Liberou:' : 'Vai liberar:'}</strong>
        </p>
        <ul className="alvos">
          {acao.oportunidades.map((id) => {
            const item = porId(id)
            if (!item) return null
            return (
              <li key={id}>
                <Link className="alvo-linha" to={`/hoje/${item.linha.codigo}`}>
                  <span>
                    <strong>{item.linha.codigo}</strong> · {item.op.nome}
                  </span>
                  <SeloVeredito resultado={item.analise.veredito} />
                </Link>
              </li>
            )
          })}
        </ul>
        {erro && <div className="aviso erro" role="alert" style={{ marginTop: '.6rem' }}>{erro}</div>}
        <div className="acao-botoes">
          {feita ? (
            <button type="button" className="btn sec sm" disabled={salvando} onClick={() => void desfazer()}>
              Desfazer
            </button>
          ) : (
            <>
              <label className="small">
                Nova validade (opcional)
                <br />
                <input type="date" value={validade} min={hoje} onChange={(e) => setValidade(e.target.value)} style={{ font: 'inherit', minHeight: 44, borderRadius: 10, border: '1px solid var(--line)', padding: '0 .6rem' }} />
              </label>
              <button type="button" className="btn" disabled={salvando} onClick={() => void marcar()}>
                {salvando ? 'Salvando…' : 'Marcar como feita'}
              </button>
            </>
          )}
        </div>
      </div>
    </details>
  )
}

export function Destravar() {
  const { acoes, acoesFeitas } = useDados()
  const todas = [...acoes.map((a) => ({ a, feita: false })), ...acoesFeitas.map((a) => ({ a, feita: true }))].sort((x, y) =>
    x.a.dataLimite.localeCompare(y.a.dataLimite),
  )
  return (
    <>
      <div className="page-head">
        <h1>Destravar</h1>
        <span className="muted small">toque no cartão para abrir</span>
      </div>
      <div className="stack">
        {todas.map(({ a, feita }) => (
          <CartaoAcao key={a.chave} acao={a} feita={feita} />
        ))}
        {todas.length === 0 && <div className="card muted">Tudo em dia por aqui.</div>}
      </div>
      <p className="src" style={{ marginTop: '1rem' }}>
        Ao marcar como feita, o documento passa a constar como válido no cadastro da OSC (as oportunidades são reavaliadas na hora).
      </p>
    </>
  )
}
