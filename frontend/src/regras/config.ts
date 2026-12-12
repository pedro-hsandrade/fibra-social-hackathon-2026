// Tudo o que pode mudar sem mexer na lógica fica aqui (RNF-07).

import type { ChaveDocumento } from './tipos.ts'

// "Hoje" do cenário. Na demo e nos testes é 12/12/2026; em produção, passe a data real.
export const DATA_REFERENCIA = '2026-12-12'

export const CONFIG = {
  limiteUrgenteDias: 7,
  diasSemPrazo: 30, // data de referência quando o prazo é "sempre aberta" ou não informado
  anoRelatorios: 2025, // último ano fechado (balanço e relatório de atividades)
  faixaAlta: 70,
  faixaMedia: 40,
  pesos: { publico: 40, area: 30, abrangencia: 20, contrapartida: 10 },
  publicoGeralPontos: 20,
  areaSoGeralPontos: 15,
  abrangenciaNacionalPontos: 15,
  contrapartidaAteDezPontos: 5,
  contrapartidaNaoInformadaPontos: 5,
}

// Faixas etárias legais (ECA, Estatuto da Juventude e da Pessoa Idosa).
export const FAIXAS_LEGAIS = [
  { palavra: 'crianca', min: 0, max: 11 },
  { palavra: 'adolescente', min: 12, max: 17 },
  { palavra: 'joven', min: 15, max: 29 },
  { palavra: 'idos', min: 60, max: 120 },
]

export const AREAS = [
  'Educação',
  'Esporte',
  'Cultura',
  'Assistência',
  'Saúde',
  'Leitura',
  'Proteção',
  'Tecnologia',
  'Empregabilidade',
  'Geral',
]

// Nomes que aparecem nos dados e viram uma área da lista acima (texto já sem acento).
export const AREAS_APELIDOS: Record<string, string> = {
  'educacao complementar': 'Educação',
  'convivencia familiar': 'Assistência',
}

export const REGIOES = ['norte', 'nordeste', 'sul', 'sudeste', 'centro-oeste']

// Palavras-chave que transformam o texto do edital em exigência (RN-03).
export const PALAVRAS_FORMAIS = ['registro', 'aprovad', 'aprovacao previa', 'credenciad', 'habilitad']
export const PALAVRAS_PROPOSTA = [
  'proposta',
  'plano de trabalho',
  'orcamento',
  'ficha',
  'fotos',
  'portfolio',
  'relato',
  'indicadores',
  'formulario',
  'pagina de doacao',
  'plano de captacao',
]

export const CERTIDOES_NEGATIVAS: ChaveDocumento[] = ['federal', 'fgts', 'estadual', 'municipal']

// Palavras que identificam cada documento pelo nome no arquivo de certidões (sem acento).
export const NOMES_DOCUMENTOS: { chave: ChaveDocumento | 'cmdca'; palavra: string }[] = [
  { chave: 'federal', palavra: 'federais' },
  { chave: 'fgts', palavra: 'fgts' },
  { chave: 'estadual', palavra: 'estaduais' },
  { chave: 'municipal', palavra: 'municipais' },
  { chave: 'cmdca', palavra: 'cmdca' },
  { chave: 'balanco', palavra: 'balanco' },
  { chave: 'relatorio', palavra: 'relatorio de atividades' },
]

// Como o documento aparece nas mensagens e nas ações para destravar.
export const ROTULOS_DOCUMENTOS: Record<ChaveDocumento, { motivo: string; acao: string }> = {
  federal: { motivo: 'Certidão Federal', acao: 'a Certidão Federal' },
  fgts: { motivo: 'FGTS', acao: 'a certidão do FGTS' },
  estadual: { motivo: 'Certidão Estadual', acao: 'a Certidão Estadual' },
  municipal: { motivo: 'Certidão Municipal', acao: 'a Certidão Municipal' },
  balanco: { motivo: `Balanço patrimonial ${CONFIG.anoRelatorios}`, acao: `o Balanço ${CONFIG.anoRelatorios}` },
  relatorio: {
    motivo: `Relatório de atividades ${CONFIG.anoRelatorios}`,
    acao: `o Relatório de atividades ${CONFIG.anoRelatorios}`,
  },
}
