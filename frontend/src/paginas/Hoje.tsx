import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Score, SeloVeredito, Urgente } from '../componentes/Selos.tsx'
import { useDados, type ItemOportunidade } from '../contexto/Dados.tsx'
import { chamarFuncao } from '../lib/funcoes.ts'
import { faixaDeValor, formatarData, motivoResumido, NOME_DA_REGRA, quandoPrazo } from '../lib/formatar.ts'
import { prazoDe } from '../../../supabase/functions/_shared/linhas.ts'
import { bloqueioDoRascunho } from '../regras/index.ts'

type Aba = 'rec' | 'ac' | 'desc' | 'camp'
type Filtro = 'ok' | 'acao' | 'nsei' | 'urg' | 'docs'

const FILTROS: Record<Filtro, { rotulo: string; passa: (i: ItemOportunidade) => boolean }> = {
  ok: { rotulo: 'Atendem', passa: (i) => i.analise.veredito === 'atende' },
  acao: { rotulo: 'Dependem de ação', passa: (i) => i.analise.veredito === 'depende_de_acao' },
  nsei: { rotulo: 'Não sei', passa: (i) => i.analise.veredito === 'nao_sei' },
  urg: { rotulo: 'Urgentes', passa: (i) => i.analise.urgente },
  docs: { rotulo: 'Dependem de documentos a regularizar', passa: (i) => i.analise.pendencias.length > 0 },
}

function BotaoAcompanhar({ item }: { item: ItemOportunidade }) {
  const { alternarAcompanhar } = useDados()
  const ligado = item.linha.acompanhando
  return (
    <button type="button" className="acompanhar" aria-pressed={ligado} onClick={() => void alternarAcompanhar(item.linha)}>
      {ligado ? '★ Acompanhando' : '☆ Acompanhar'}
    </button>
  )
}

function Cartao({ item, selecionado }: { item: ItemOportunidade; selecionado: boolean }) {
  const { op, analise, linha } = item
  return (
    <li className={`op-card${selecionado ? ' sel' : ''}`}>
      <Link className="op-link" to={`/hoje/${linha.codigo}`}>
        <div className="direita">
          <SeloVeredito resultado={analise.veredito} />
          <Urgente analise={analise} />
          <Score analise={analise} />
        </div>
        <div className="titulo">{op.nome}</div>
        <div className="meta">
          {op.financiador} · {faixaDeValor(op)}
        </div>
        <div className="porque">{motivoResumido(analise)}</div>
        <div className="quando">{quandoPrazo(op, analise)}</div>
      </Link>
      <div className="op-rodape">
        <BotaoAcompanhar item={item} />
      </div>
    </li>
  )
}

function Detalhe({ item }: { item: ItemOportunidade }) {
  const { op, analise, linha } = item
  const { acoes, recarregar, propostas } = useDados()
  const navegar = useNavigate()
  const [gerando, setGerando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const bloqueio = bloqueioDoRascunho(analise)
  const problemas = analise.regras.filter((r) => r.resultado !== 'atende')
  const certas = analise.regras.filter((r) => r.resultado === 'atende')
  const propostaExistente = propostas.find((p) => p.oportunidade_id === linha.id && !['Reprovada', 'Concluída', 'Arquivada'].includes(p.status))

  async function gerar() {
    setGerando(true)
    setErro(null)
    const r = await chamarFuncao<{ proposta: { codigo: string } }>('gerar-rascunho', { oportunidade_id: linha.id })
    if (!r.ok) {
      setErro(r.erro)
      setGerando(false)
      return
    }
    await recarregar()
    navegar(`/propostas/${r.dados.proposta.codigo}/rascunho`)
  }

  let aFazer: React.ReactNode
  if (analise.veredito === 'atende') {
    aFazer = <p>Pode gerar o rascunho. {analise.confirme.length ? 'Confira os itens "Confirme" abaixo.' : 'Nada a regularizar.'}</p>
  } else if (analise.veredito === 'nao_atende') {
    aFazer = <p>Nada a fazer: não serve para a OSC.</p>
  } else if (analise.pendencias.length) {
    aFazer = (
      <ol className="afazer">
        {analise.pendencias.map((p) => {
          const acao = acoes.find((a) => a.chave === p.chave)
          return (
            <li key={p.chave}>
              <strong>{acao?.acao ?? p.nomeDocumento}</strong>
              {acao ? ` até ${formatarData(acao.dataLimite)}.` : '.'}
              <br />
              <span className="muted small">{p.texto}</span>
            </li>
          )
        })}
      </ol>
    )
  } else {
    aFazer = <p>Confirmar: {motivoResumido(analise)}</p>
  }

  return (
    <div className="stack">
      <div className="card veredito-box">
        <div className="grande">
          <SeloVeredito resultado={analise.veredito} />
          <Urgente analise={analise} />
          <Score analise={analise} />
        </div>
        <h1>{op.nome}</h1>
        <p className="muted small">{op.financiador}</p>
        <dl className="fatos">
          <div>
            <dt>Prazo</dt>
            <dd>{quandoPrazo(op, analise)}</dd>
          </div>
          <div>
            <dt>Valor</dt>
            <dd>{faixaDeValor(op)}</dd>
          </div>
        </dl>
        {analise.selos.length > 0 && (
          <p className="small muted" style={{ marginTop: '.5rem' }}>
            {analise.selos.join(' · ')}
          </p>
        )}
        <div style={{ marginTop: '.6rem' }}>
          <BotaoAcompanhar item={item} />
        </div>
      </div>

      <div className="card">
        <h2>O que fazer</h2>
        {aFazer}
      </div>

      {(problemas.length > 0 || analise.alertas.length > 0 || analise.confirme.length > 0) && (
        <div className="card">
          <h2>Atenção</h2>
          <ul className="regras">
            {problemas.map((r) => (
              <li key={r.regra + r.motivo}>
                <div className="regra-nome">{NOME_DA_REGRA[r.regra] ?? r.regra}</div>
                <div>
                  <SeloVeredito resultado={r.resultado} /> <span>{r.motivo}</span>
                </div>
              </li>
            ))}
            {analise.alertas.map((a) => (
              <li key={a}>
                <div className="regra-nome">Alerta</div>
                <div>{a}</div>
              </li>
            ))}
            {analise.confirme.map((c) => (
              <li key={c}>
                <div className="regra-nome">Confirme</div>
                <div>{c}</div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <details className="card">
        <summary className="sm">O que está certo ({certas.length})</summary>
        <ul className="regras">
          {certas.map((r) => (
            <li key={r.regra + r.motivo}>
              <div className="regra-nome">{NOME_DA_REGRA[r.regra] ?? r.regra}</div>
              <div>
                <SeloVeredito resultado={r.resultado} /> <span>{r.motivo}</span>
              </div>
            </li>
          ))}
        </ul>
      </details>

      {analise.score && (
        <details className="card">
          <summary className="sm">Por que esta nota?</summary>
          <ul className="regras">
            {analise.score.criterios.map((c) => (
              <li key={c.nome}>
                <div className="regra-nome">{c.nome}</div>
                <div>{c.frase}</div>
              </li>
            ))}
          </ul>
        </details>
      )}

      {linha.link_fonte && (
        <p className="src">
          Fonte:{' '}
          <a href={linha.link_fonte} target="_blank" rel="noopener noreferrer">
            {linha.codigo} no edital original
          </a>
        </p>
      )}

      {erro && <div className="aviso erro" role="alert">{erro}</div>}
      {bloqueio && <div className="aviso" role="status">{bloqueio}</div>}
      {analise.veredito !== 'nao_atende' && (
        <div className="barra-fixa">
          {propostaExistente ? (
            <Link className="btn" to={`/propostas/${propostaExistente.codigo}/rascunho`}>
              Abrir rascunho ({propostaExistente.codigo})
            </Link>
          ) : (
            <button type="button" className="btn" disabled={gerando || bloqueio !== null} onClick={() => void gerar()}>
              {gerando ? 'Gerando o rascunho… (pode levar até 1 minuto)' : 'Gerar rascunho'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function Resumo({ k, n, texto, filtro, aoEscolher }: { k: Filtro; n: number; texto: string; filtro: Filtro | null; aoEscolher: (f: Filtro | null) => void }) {
  return (
    <button type="button" className="stat" aria-pressed={filtro === k} onClick={() => aoEscolher(filtro === k ? null : k)}>
      <b>{n}</b>
      <span>{texto}</span>
    </button>
  )
}

function Aba({ k, texto, n, aba, aoEscolher }: { k: Aba; texto: string; n: number; aba: Aba; aoEscolher: (a: Aba) => void }) {
  return (
    <button type="button" aria-pressed={aba === k} onClick={() => aoEscolher(k)}>
      {texto} {n}
    </button>
  )
}

export function Hoje() {
  const { codigo } = useParams()
  const { recomendadas, descartadas, resumo, duplicatas, campanhas, porCodigo, hoje } = useDados()
  const [aba, setAba] = useState<Aba>('rec')
  const [filtro, setFiltro] = useState<Filtro | null>(null)

  const acompanhando = recomendadas.concat(descartadas).filter((i) => i.linha.acompanhando)
  const lista = { rec: recomendadas, ac: acompanhando, desc: descartadas, camp: [] as ItemOportunidade[] }[aba]
  const visiveis = filtro ? lista.filter(FILTROS[filtro].passa) : lista
  const atual = codigo ? porCodigo(codigo) : undefined

  return (
    <div className="split" data-view={codigo ? 'detail' : 'list'}>
      <div className="col-lista">
        <div className="page-head">
          <h1>Hoje</h1>
          <span className="muted small">{formatarData(hoje)}</span>
        </div>
        <div className="resumo" role="group" aria-label="Filtrar por categoria">
          <Resumo filtro={filtro} aoEscolher={setFiltro} k="ok" n={resumo.atendem} texto="atendem" />
          <Resumo filtro={filtro} aoEscolher={setFiltro} k="acao" n={resumo.dependemDeAcao} texto="dependem de ação" />
          <Resumo filtro={filtro} aoEscolher={setFiltro} k="nsei" n={resumo.naoSei} texto="não sei" />
          <Resumo filtro={filtro} aoEscolher={setFiltro} k="urg" n={resumo.urgentes} texto="urgentes" />
          <Resumo filtro={filtro} aoEscolher={setFiltro} k="docs" n={resumo.documentosARegularizar} texto="documentos a regularizar" />
        </div>
        {filtro && (
          <div className="filtro-ativo" role="status">
            <span>
              Filtrando: <b>{FILTROS[filtro].rotulo}</b>
            </span>
            <button type="button" onClick={() => setFiltro(null)}>
              Limpar filtro
            </button>
          </div>
        )}
        <div className="abas" role="group" aria-label="Lista">
          <Aba aba={aba} aoEscolher={setAba} k="rec" texto="Recomendadas" n={recomendadas.length} />
          <Aba aba={aba} aoEscolher={setAba} k="ac" texto="Acompanhando" n={acompanhando.length} />
          <Aba aba={aba} aoEscolher={setAba} k="desc" texto="Descartadas" n={descartadas.length} />
          <Aba aba={aba} aoEscolher={setAba} k="camp" texto="Campanhas" n={campanhas.length} />
        </div>
        <ul className="oportunidades">
          {visiveis.map((i) => (
            <Cartao key={i.linha.id} item={i} selecionado={i.linha.codigo === codigo} />
          ))}
          {aba === 'camp' &&
            campanhas.map((c) => {
              const prazo = prazoDe(c)
              return (
                <li key={c.id} className="op-card">
                  <div className="op-link">
                    <div className="direita">
                      <span className="selo-veredito v-nsei">
                        <i aria-hidden="true">•</i>Campanha própria
                      </span>
                    </div>
                    <div className="titulo">{c.nome}</div>
                    <div className="meta">{c.financiador}</div>
                    <div className="quando">{prazo.tipo === 'data' ? `Até ${formatarData(prazo.data)}` : prazo.tipo === 'sempre_aberta' ? 'Sempre aberta' : 'Prazo não informado'}</div>
                  </div>
                </li>
              )
            })}
          {aba !== 'camp' && visiveis.length === 0 && (
            <li className="card muted">
              {filtro
                ? 'Nenhuma oportunidade nesta lista com o filtro escolhido.'
                : aba === 'ac'
                  ? 'Toque em "Acompanhar" em uma oportunidade para vê-la aqui.'
                  : 'Nenhuma oportunidade nesta lista.'}
            </li>
          )}
          {aba === 'rec' && !filtro && duplicatas.map((d) => (
            <li key={d.id} className="muted small" style={{ padding: '.3rem .2rem' }}>
              {d.codigo} agrupada em outra oportunidade (possível duplicata).
            </li>
          ))}
        </ul>
      </div>
      <div className="painel" aria-live="polite">
        {atual ? (
          <>
            <Link className="voltar so-celular" to="/hoje">
              ← Voltar
            </Link>
            <Detalhe key={atual.linha.id} item={atual} />
          </>
        ) : codigo ? (
          <div className="card muted">Oportunidade não encontrada.</div>
        ) : (
          <div className="card muted">Escolha uma oportunidade para ver o detalhe.</div>
        )}
      </div>
    </div>
  )
}
