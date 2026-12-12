// Tipos do módulo de regras. Aqui não há React nem Supabase: só dados e funções puras.

export type Resultado = 'atende' | 'nao_atende' | 'nao_sei' | 'depende_de_acao'

export type ChaveDocumento =
  | 'federal'
  | 'fgts'
  | 'estadual'
  | 'municipal'
  | 'balanco'
  | 'relatorio'

export type Prazo =
  | { tipo: 'data'; data: string } // AAAA-MM-DD
  | { tipo: 'sempre_aberta' }
  | { tipo: 'nao_informado' }

export type Abrangencia =
  | { nivel: 'municipio'; valor: string }
  | { nivel: 'estado'; valor: string }
  | { nivel: 'regiao'; valor: string }
  | { nivel: 'nacional' }
  | { nivel: 'online' }
  | { nivel: 'nao_informada' }

export interface Oportunidade {
  id: string
  nome: string
  financiador: string
  tipo: string
  campanhaPropria: boolean // tipo "Pessoa física": não é edital
  areas: string[]
  publicoGeral: boolean
  idadeMin: number | null
  idadeMax: number | null
  abrangencia: Abrangencia
  valorMin: number | null
  valorMax: number | null
  prazo: Prazo
  requisitos: string
  documentosExigidos: string
  contrapartidaPct: number | null
  linkFonte: string
  camposPreenchidos: number
}

export interface PerfilOsc {
  nome: string
  cidade: string
  uf: string
  regiao: string
  anoFundacao: number
  idadeMin: number
  idadeMax: number
  areas: string[]
  registroCmdca: boolean
  orcamentoAnual: number | null
  naturezaJuridica: string
  publicoDescricao: string
  ods: string[]
  capacidadeAtendimento: number | null
}

export interface Documento {
  chave: ChaveDocumento | 'cmdca' | null
  nome: string
  situacao: string
  validoAte: string | null
}

export type Exigencia =
  | { tipo: 'documento'; chave: ChaveDocumento }
  | { tipo: 'cmdca' }
  | { tipo: 'anos_atuacao'; anos: number }
  | { tipo: 'sede'; local: string }
  | { tipo: 'formal'; texto: string }
  | { tipo: 'confirme'; texto: string }
  | { tipo: 'proposta'; texto: string }

export type CodigoRegra =
  | 'R-01'
  | 'R-02'
  | 'R-03'
  | 'R-04'
  | 'R-05'
  | 'R-06'
  | 'R-07'
  | 'R-08'
  | 'R-09'

export interface ResultadoRegra {
  regra: CodigoRegra
  resultado: Resultado
  motivo: string // sempre diz a regra e o campo usados
}

export type MotivoPendencia = 'vencido' | 'pendente' | 'vence_antes_do_prazo' | 'ausente'

export interface Pendencia {
  chave: ChaveDocumento
  nomeDocumento: string
  motivo: MotivoPendencia
  texto: string
  validoAte: string | null
}

export interface CriterioScore {
  nome: 'Público' | 'Área' | 'Abrangência' | 'Contrapartida'
  pontos: number
  maximo: number
  frase: string
}

export type FaixaScore = 'Alta' | 'Média' | 'Baixa'

export interface Score {
  total: number
  faixa: FaixaScore
  criterios: CriterioScore[]
}

export interface Analise {
  oportunidadeId: string
  veredito: Resultado
  regras: ResultadoRegra[]
  score: Score | null // null quando "Não atende" (a tela mostra "—")
  selos: string[]
  alertas: string[]
  confirme: string[]
  pendencias: Pendencia[]
  dataReferencia: string
  urgente: boolean
  diasParaPrazo: number | null
  prazoDefinido: boolean // false para "sempre aberta" e "não informado"
}

export interface AcaoDestravar {
  chave: ChaveDocumento
  acao: string
  dataLimite: string
  oportunidades: string[]
  vencido: boolean
}

export interface ResumoDoDia {
  atendem: number
  dependemDeAcao: number
  naoSei: number
  urgentes: number
  documentosARegularizar: number
}
