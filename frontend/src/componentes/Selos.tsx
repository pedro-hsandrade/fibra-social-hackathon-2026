import type { Analise, Resultado } from '../regras/index.ts'
import { VEREDITO } from '../lib/formatar.ts'

export function SeloVeredito({ resultado }: { resultado: Resultado }) {
  const v = VEREDITO[resultado]
  return (
    <span className={`selo-veredito v-${v.classe}`}>
      <i aria-hidden="true">{v.simbolo}</i>
      {v.texto}
    </span>
  )
}

export function Score({ analise }: { analise: Analise }) {
  if (!analise.score) {
    return (
      <span className="score">
        <small>Score —</small>
      </span>
    )
  }
  return (
    <span className="score">
      Score {Math.round(analise.score.total)} <small>· {analise.score.faixa}</small>
    </span>
  )
}

export function Urgente({ analise }: { analise: Analise }) {
  return analise.urgente ? <span className="tag">Urgente</span> : null
}
