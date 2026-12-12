import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  acoesParaDestravar,
  analisarOportunidade,
  ordenarRecomendadas,
  resumoDoDia,
  type AcaoDestravar,
  type Analise,
  type Oportunidade,
  type PerfilOsc,
  type ResumoDoDia,
} from '../regras/index.ts'
import {
  documentoDe,
  oportunidadeDe,
  perfilDe,
  type DocumentoBanco,
  type OportunidadeBanco,
  type PerfilBanco,
  type PropostaBanco,
} from '../lib/banco.ts'
import { hojeIso } from '../lib/formatar.ts'
import { supabase } from '../lib/supabase.ts'

export interface ItemOportunidade {
  linha: OportunidadeBanco
  op: Oportunidade
  analise: Analise
}

interface ValorDados {
  estado: 'carregando' | 'pronto' | 'erro'
  erro: string | null
  hoje: string
  perfil: PerfilBanco | null
  perfilRegras: PerfilOsc | null
  documentos: DocumentoBanco[]
  propostas: PropostaBanco[]
  recomendadas: ItemOportunidade[]
  descartadas: ItemOportunidade[]
  duplicatas: OportunidadeBanco[]
  campanhas: OportunidadeBanco[]
  acoes: AcaoDestravar[]
  resumo: ResumoDoDia
  porId: (id: string) => ItemOportunidade | undefined
  porCodigo: (codigo: string) => ItemOportunidade | undefined
  recarregar: () => Promise<void>
  alternarAcompanhar: (linha: OportunidadeBanco) => Promise<void>
  marcarDocumentoFeito: (acao: AcaoDestravar, validoAte: string | null) => Promise<string | null>
  desfazerDocumento: (chave: string) => Promise<string | null>
  // Ações marcadas como feitas nesta sessão (somem de "acoes" porque o documento passa a valer).
  acoesFeitas: AcaoDestravar[]
}

const Contexto = createContext<ValorDados | null>(null)
const RESUMO_VAZIO: ResumoDoDia = { atendem: 0, dependemDeAcao: 0, naoSei: 0, urgentes: 0, documentosARegularizar: 0 }

export function ProvedorDados({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<ValorDados['estado']>('carregando')
  const [erro, setErro] = useState<string | null>(null)
  const [perfil, setPerfil] = useState<PerfilBanco | null>(null)
  const [documentos, setDocumentos] = useState<DocumentoBanco[]>([])
  const [oportunidades, setOportunidades] = useState<OportunidadeBanco[]>([])
  const [propostas, setPropostas] = useState<PropostaBanco[]>([])
  // Valores de antes de "Marcar como feita", só nesta sessão, para o "Desfazer".
  const anteriores = useRef(new Map<string, { situacao: string; valido_ate: string | null }>())
  const [feitas, setFeitas] = useState<ReadonlyMap<string, AcaoDestravar>>(new Map())
  const hoje = hojeIso()

  const recarregar = useCallback(async () => {
    const [p, d, o, pr] = await Promise.all([
      supabase.from('perfil_osc').select('*').maybeSingle(),
      supabase.from('documentos').select('*').order('nome'),
      supabase.from('oportunidades').select('*').order('codigo'),
      supabase.from('propostas').select('*').order('codigo'),
    ])
    const falha = p.error ?? d.error ?? o.error ?? pr.error
    if (falha) {
      setErro('Não foi possível carregar os dados. Confira a conexão e tente de novo.')
      setEstado('erro')
      return
    }
    setPerfil((p.data as PerfilBanco | null) ?? null)
    setDocumentos((d.data ?? []) as DocumentoBanco[])
    setOportunidades((o.data ?? []) as OportunidadeBanco[])
    setPropostas(((pr.data ?? []) as PropostaBanco[]).map((x) => ({ ...x, rascunho: x.rascunho ?? {} })))
    setErro(null)
    setEstado('pronto')
  }, [])

  useEffect(() => {
    void recarregar()
  }, [recarregar])

  const derivados = useMemo(() => {
    const perfilRegras = perfil ? perfilDe(perfil) : null
    const docsRegras = documentos.map(documentoDe)
    // Campanha própria (pessoa física) não é edital: não tem veredito nem Score e vai para a aba Campanhas.
    const ativas = oportunidades.filter((o) => o.duplicata_de === null && !o.campanha_propria)
    const itens: ItemOportunidade[] = perfilRegras
      ? ativas.map((linha) => {
          const op = oportunidadeDe(linha)
          return { linha, op, analise: analisarOportunidade(op, perfilRegras, docsRegras, hoje) }
        })
      : []
    const mapa = new Map(itens.map((i) => [i.op.id, i]))
    const recomendadas = ordenarRecomendadas(itens.map((i) => i.analise)).map((a) => mapa.get(a.oportunidadeId)!)
    const descartadas = itens.filter((i) => i.analise.veredito === 'nao_atende')
    const acoes = perfilRegras ? acoesParaDestravar(recomendadas.map((i) => i.analise), docsRegras, hoje) : []
    const resumo = itens.length ? resumoDoDia(itens.map((i) => i.analise), acoes) : RESUMO_VAZIO
    return { perfilRegras, itens, mapa, recomendadas, descartadas, acoes, resumo }
  }, [perfil, documentos, oportunidades, hoje])

  const alternarAcompanhar = useCallback(async (linha: OportunidadeBanco) => {
    const novo = !linha.acompanhando
    setOportunidades((l) => l.map((o) => (o.id === linha.id ? { ...o, acompanhando: novo } : o)))
    const { error } = await supabase.from('oportunidades').update({ acompanhando: novo }).eq('id', linha.id)
    if (error) setOportunidades((l) => l.map((o) => (o.id === linha.id ? { ...o, acompanhando: !novo } : o)))
  }, [])

  const gravarDocumento = useCallback(async (chave: string, campos: { situacao: string; valido_ate: string | null }) => {
    const { error } = await supabase.from('documentos').update(campos).eq('chave', chave)
    if (error) return 'Não foi possível salvar o documento. Tente de novo.'
    setDocumentos((l) => l.map((d) => (d.chave === chave ? { ...d, ...campos } : d)))
    return null
  }, [])

  const marcarDocumentoFeito = useCallback(
    async (acao: AcaoDestravar, validoAte: string | null) => {
      const chave = acao.chave
      const atual = documentos.find((d) => d.chave === chave)
      if (!atual) return 'Documento não encontrado.'
      const falha = await gravarDocumento(chave, { situacao: 'válida', valido_ate: validoAte })
      if (falha) return falha
      anteriores.current.set(chave, { situacao: atual.situacao, valido_ate: atual.valido_ate })
      setFeitas((m) => new Map(m).set(chave, acao))
      return null
    },
    [documentos, gravarDocumento],
  )

  const desfazerDocumento = useCallback(
    async (chave: string) => {
      const antes = anteriores.current.get(chave)
      if (!antes) return 'Só é possível desfazer na mesma sessão.'
      const falha = await gravarDocumento(chave, antes)
      if (falha) return falha
      anteriores.current.delete(chave)
      setFeitas((m) => {
        const n = new Map(m)
        n.delete(chave)
        return n
      })
      return null
    },
    [gravarDocumento],
  )

  const valor: ValorDados = {
    estado,
    erro,
    hoje,
    perfil,
    perfilRegras: derivados.perfilRegras,
    documentos,
    propostas,
    recomendadas: derivados.recomendadas,
    descartadas: derivados.descartadas,
    duplicatas: oportunidades.filter((o) => o.duplicata_de !== null),
    campanhas: oportunidades.filter((o) => o.campanha_propria && o.duplicata_de === null),
    acoes: derivados.acoes,
    resumo: derivados.resumo,
    porId: (id) => derivados.mapa.get(id),
    porCodigo: (codigo) => derivados.itens.find((i) => i.linha.codigo === codigo),
    recarregar,
    alternarAcompanhar,
    marcarDocumentoFeito,
    desfazerDocumento,
    acoesFeitas: [...feitas.values()],
  }
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

export function useDados(): ValorDados {
  const v = useContext(Contexto)
  if (!v) throw new Error('useDados fora do ProvedorDados')
  return v
}
