// RNF-09 e CA-57: a IA recebe só o mínimo para redigir o texto. Nenhum dado sensível da OSC sai do servidor.
// Código puro: monta o "pacote" que vai para a IA (pseudonimizado) e recoloca os marcadores no texto que volta.
//
// Vai para a IA: campos do edital (informação pública); áreas, faixa etária e ODS do perfil; anos de atuação e capacidade;
// números agregados por programa e ano; nome e descrição das atividades escritas pela usuária.
// NUNCA vai: nome, cidade e contatos da OSC (viram [NOME_OSC], [CIDADE], [UF]); CNPJ, e-mail, telefone;
// certidões e documentos; orçamento anual, valor de cada atividade, financiador e valor de projetos anteriores.
//
// Limite conhecido: o texto livre que a usuária digita (descrição do público, atividades, resultados) é limpo de
// nome da OSC, cidade, CNPJ, e-mail, telefone e valores em R$, mas o código não adivinha nomes de pessoas escritos ali.
// Por isso o texto livre nunca deve ter nome de criança, de família ou de funcionário (a tela avisa a usuária).

import { nomeDaOsc, type DadosRascunho } from './rascunho.ts'
import type { Oportunidade } from './tipos.ts'
import type { IndicadorAtendimento } from './normalizacao.ts'
import { anoDe } from './utils.ts'

export const MARCADOR_NOME = '[NOME_OSC]'
export const MARCADOR_CIDADE = '[CIDADE]'
export const MARCADOR_UF = '[UF]'
export const MARCADOR_VALOR = '[VALOR]'
export const MARCADOR_CONTATO = '[CONTATO]'

export interface DadosParaIA {
  perfil: {
    nome: string // sempre o marcador
    cidade: string // sempre o marcador
    uf: string // sempre o marcador
    areas: string[]
    idadeMin: number
    idadeMax: number
    ods: string[]
    publicoDescricao: string
    anosDeAtuacao: number | null
    naturezaJuridica: string
    capacidadeAtendimento: number | null
  }
  oportunidade: Oportunidade
  atividades: { nome: string; descricao: string }[]
  indicadores: IndicadorAtendimento[]
  historico: { ano: number; projeto: string; resultado: string | null; criancasAtendidas: number | null }[]
  hoje: string
}

const escaparRegex = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const CNPJ = /\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b/g
const EMAIL = /[^\s@<>"'()[\]]+@[^\s@<>"'()[\]]+\.[^\s@<>"'()[\]]+/g
// Telefone só quando tem cara de telefone (DDD entre parênteses, +55 ou "81 9xxxx-xxxx"); "2025-2026" não pode ser trocado.
const TELEFONES = [/(?:\+55\s?)?\(\d{2}\)\s?9?\d{4}-?\d{4}/g, /\+55\s?\d{2}\s?9?\d{4}-?\d{4}/g, /\b\d{2}\s9\d{4}-?\d{4}\b/g]
const VALOR_EM_REAIS = /R\$\s*\d[\d.,]*/gi

// Tira de um texto livre da usuária tudo que identifica a OSC.
export function limparTexto(texto: string, perfil: { nome: string; cidade: string }): string {
  let t = texto
  const nome = nomeDaOsc(perfil.nome)
  if (nome) t = t.replace(new RegExp(escaparRegex(nome), 'gi'), MARCADOR_NOME)
  if (perfil.nome.trim() && perfil.nome.trim() !== nome) t = t.replace(new RegExp(escaparRegex(perfil.nome.trim()), 'gi'), MARCADOR_NOME)
  if (perfil.cidade.trim()) t = t.replace(new RegExp(`\\b${escaparRegex(perfil.cidade.trim())}\\b`, 'gi'), MARCADOR_CIDADE)
  t = t.replace(EMAIL, MARCADOR_CONTATO).replace(CNPJ, MARCADOR_CONTATO)
  for (const re of TELEFONES) t = t.replace(re, MARCADOR_CONTATO)
  return t.replace(VALOR_EM_REAIS, MARCADOR_VALOR)
}

// O pacote que vai para a IA (CA-57).
export function pseudonimizar(dados: DadosRascunho): DadosParaIA {
  const { perfil } = dados
  const limpar = (t: string) => limparTexto(t, perfil)
  return {
    perfil: {
      nome: MARCADOR_NOME,
      cidade: MARCADOR_CIDADE,
      uf: MARCADOR_UF,
      areas: perfil.areas,
      idadeMin: perfil.idadeMin,
      idadeMax: perfil.idadeMax,
      ods: perfil.ods,
      publicoDescricao: limpar(perfil.publicoDescricao),
      anosDeAtuacao: perfil.anoFundacao ? anoDe(dados.hoje) - perfil.anoFundacao : null,
      naturezaJuridica: perfil.naturezaJuridica,
      capacidadeAtendimento: perfil.capacidadeAtendimento,
    },
    oportunidade: dados.oportunidade, // informação pública do edital
    atividades: dados.atividades.map((a) => ({ nome: limpar(a.nome), descricao: limpar(a.descricao) })),
    indicadores: dados.indicadores.map((i) => ({ ...i, programa: limpar(i.programa) })),
    historico: dados.historico.map((h) => ({
      ano: h.ano,
      projeto: limpar(h.projeto),
      resultado: h.resultado === null ? null : limpar(h.resultado),
      criancasAtendidas: h.criancasAtendidas,
    })),
    hoje: dados.hoje,
  }
}

// Devolve os dados verdadeiros no lugar dos marcadores, no texto que a IA escreveu.
export function recolocarMarcadores(texto: string, perfil: { nome: string; cidade: string; uf: string }): string {
  return texto
    .replace(/\[NOME_OSC\]/g, () => nomeDaOsc(perfil.nome))
    .replace(/\[CIDADE\]/g, () => perfil.cidade)
    .replace(/\[UF\]/g, () => perfil.uf)
}

// Os mesmos dados, sem o que a IA não recebeu: se o texto dela trouxer um valor da OSC, ela só pode ter inventado.
export function dadosSemValores(dados: DadosRascunho): DadosRascunho {
  return {
    ...dados,
    perfil: { ...dados.perfil, orcamentoAnual: null },
    atividades: dados.atividades.map((a) => ({ ...a, valor: 0 })),
    historico: dados.historico.map((h) => ({ ...h, valorBrl: null })),
  }
}
