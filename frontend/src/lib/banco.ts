// Linhas do banco usadas pelas telas. Os campos comuns vêm dos mapeadores da Edge Function (mesma regra nos dois lados).
import type { LinhaDocumento, LinhaOportunidade, LinhaPerfil } from '../../../supabase/functions/_shared/linhas.ts'

export type { LinhaAtividade, LinhaEvidencia } from '../../../supabase/functions/_shared/linhas.ts'
export {
  atividadeDe,
  documentoDe,
  evidenciaDe,
  oportunidadeDe,
  perfilDe,
} from '../../../supabase/functions/_shared/linhas.ts'

export interface OportunidadeBanco extends LinhaOportunidade {
  codigo: string
  duplicata_de: string | null
  acompanhando: boolean
}

export interface DocumentoBanco extends LinhaDocumento {
  id: string
  emissor: string | null
}

export interface PerfilBanco extends LinhaPerfil {
  organizacao_id: string
  equipe: string | null
  tempo_captacao: string | null
}

export interface RascunhoBanco {
  secoes?: Record<string, string>
  semIA?: boolean
  aviso?: string | null
}

export interface PropostaBanco {
  id: string
  codigo: string
  oportunidade_id: string | null
  titulo: string
  status: string
  responsavel: string | null
  observacao: string | null
  data_submissao: string | null
  resultado_previsto_em: string | null
  prazo_prestacao_contas: string | null
  data_entrega_prestacao: string | null
  rascunho: RascunhoBanco
  rascunho_sem_ia: boolean
  rascunho_revisado: boolean
}

export interface AtividadeBanco {
  id: string
  proposta_id: string
  ordem: number
  nome: string
  descricao: string
  valor: number | string
}

export interface EvidenciaBanco {
  id: string
  proposta_id: string
  chave: string
  escopo: string
  atividade: string | null
  descricao: string
  obrigatorio: boolean
  coletado: boolean
  observacao: string
}

export interface AvisosBanco {
  telegram_chat_id: number | null
  telegram_conectado_em: string | null
  tipos_ligados: Record<string, boolean>
  email_resumo: string | null
}
