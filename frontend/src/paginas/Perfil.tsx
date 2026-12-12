import { useState } from 'react'
import { useDados } from '../contexto/Dados.tsx'
import type { DocumentoBanco } from '../lib/banco.ts'
import { diasEntre, formatarData, formatarReais } from '../lib/formatar.ts'
import { supabase } from '../lib/supabase.ts'
import { normalizar } from '../regras/utils.ts'

function SeloDocumento({ d, hoje }: { d: DocumentoBanco; hoje: string }) {
  const situacao = normalizar(d.situacao)
  const venceu = d.valido_ate !== null && d.valido_ate < hoje
  if (venceu || situacao.includes('vencid')) return <span className="selo-veredito v-acao"><i aria-hidden="true">!</i>Vencido</span>
  if (situacao.includes('pendent')) return <span className="selo-veredito v-acao"><i aria-hidden="true">!</i>Pendente</span>
  if (d.valido_ate !== null && diasEntre(hoje, d.valido_ate) <= 30) {
    return <span className="selo-veredito v-alerta"><i aria-hidden="true">!</i>Vence em {diasEntre(hoje, d.valido_ate)} dias</span>
  }
  return <span className="selo-veredito v-ok"><i aria-hidden="true">✓</i>Em dia</span>
}

export function Perfil() {
  const { perfil, documentos, hoje, recarregar } = useDados()
  const [erro, setErro] = useState<string | null>(null)
  if (!perfil) return null

  async function alternarIa(ligado: boolean) {
    const { error } = await supabase.from('perfil_osc').update({ usar_ia: ligado }).eq('organizacao_id', perfil!.organizacao_id)
    if (error) setErro('Não foi possível salvar. Tente de novo.')
    else {
      setErro(null)
      await recarregar()
    }
  }

  return (
    <>
      <div className="page-head">
        <h1>Perfil da OSC</h1>
      </div>
      <div className="stack">
        <div className="card">
          <h2 style={{ marginBottom: '.2rem' }}>Certidões e documentos</h2>
          {documentos.map((d) => (
            <div key={d.id} className="cert">
              <div>
                {d.nome}
                {d.emissor && <div className="muted small">{d.emissor}</div>}
              </div>
              <div className="r">
                <SeloDocumento d={d} hoje={hoje} />
                <span className="muted small">{d.valido_ate ? formatarData(d.valido_ate) : '—'}</span>
              </div>
            </div>
          ))}
        </div>
        <div className="card">
          <dl className="kv">
            <dt>Nome</dt>
            <dd>{perfil.nome}</dd>
            <dt>Cidade</dt>
            <dd>
              {perfil.cidade}/{perfil.uf} · fundada em {perfil.ano_fundacao}
            </dd>
            <dt>Público</dt>
            <dd>
              {perfil.idade_min} a {perfil.idade_max} anos{perfil.publico_descricao ? ` · ${perfil.publico_descricao}` : ''}
              {perfil.capacidade_atendimento ? ` · ${perfil.capacidade_atendimento} por ano` : ''}
            </dd>
            <dt>Áreas</dt>
            <dd>{(perfil.areas ?? []).join(', ') || '—'}</dd>
            <dt>ODS</dt>
            <dd>{(perfil.ods ?? []).join(', ') || '—'}</dd>
            <dt>Orçamento</dt>
            <dd>{perfil.orcamento_anual ? `cerca de ${formatarReais(Number(perfil.orcamento_anual))} por ano` : '—'}</dd>
            <dt>Equipe</dt>
            <dd>{perfil.equipe ?? '—'}</dd>
          </dl>
        </div>
        <div className="card">
          <h2>Inteligência artificial</h2>
          <label className="opcao" style={{ border: 0 }}>
            <input type="checkbox" checked={perfil.usar_ia !== false} onChange={(e) => void alternarIa(e.target.checked)} />
            <span>Usar IA para redigir os rascunhos</span>
          </label>
          <p className="muted small">Desligado, o rascunho sai por um modelo de texto, sem enviar nada para fora. A IA nunca recebe nome, CNPJ, e-mail, certidões nem valores da OSC.</p>
          {erro && <div className="aviso erro" role="alert">{erro}</div>}
        </div>
      </div>
    </>
  )
}
