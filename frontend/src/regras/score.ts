// RN-04: Score de compatibilidade (0 a 100). Não usa documentos: eles já estão no veredito.

import { abrangenciaCombina, sobreposicao } from './comum.ts'
import { CONFIG } from './config.ts'
import type { CriterioScore, FaixaScore, Oportunidade, PerfilOsc, Score } from './tipos.ts'
import { arredondar } from './utils.ts'

const fmt = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',')

function criterioPublico(op: Oportunidade, perfil: PerfilOsc): CriterioScore {
  const max = CONFIG.pesos.publico
  if (op.publicoGeral) {
    return {
      nome: 'Público',
      pontos: CONFIG.publicoGeralPontos,
      maximo: max,
      frase: `Público: ${CONFIG.publicoGeralPontos} de ${max}, o edital não limita a idade.`,
    }
  }
  const s = sobreposicao(op, perfil)
  if (!s || s.anos === 0) {
    return {
      nome: 'Público',
      pontos: 0,
      maximo: max,
      frase: s ? `Público: 0 de ${max}, nenhuma idade em comum com a faixa de vocês.` : `Público: 0 de ${max}, o edital não informa a faixa de idade.`,
    }
  }
  const tamanhoEdital = (op.idadeMax as number) - (op.idadeMin as number) + 1
  const tamanhoOsc = perfil.idadeMax - perfil.idadeMin + 1
  const pontos = Math.min(max, (max * s.anos) / Math.min(tamanhoEdital, tamanhoOsc))
  return {
    nome: 'Público',
    pontos,
    maximo: max,
    frase: `Público: ${fmt(pontos)} de ${max}, ${s.anos} ${s.anos === 1 ? 'ano' : 'anos'} de idade em comum com o público de vocês.`,
  }
}

function criterioArea(op: Oportunidade, perfil: PerfilOsc): CriterioScore {
  const max = CONFIG.pesos.area
  const emComum = op.areas.filter((a) => a !== 'Geral' && perfil.areas.includes(a))
  if (emComum.length > 0) {
    return { nome: 'Área', pontos: max, maximo: max, frase: `Área: ${max} de ${max}, em comum: ${emComum.join(', ')}.` }
  }
  if (op.areas.length > 0 && op.areas.every((a) => a === 'Geral')) {
    const p = CONFIG.areaSoGeralPontos
    return { nome: 'Área', pontos: p, maximo: max, frase: `Área: ${p} de ${max}, o edital é para qualquer área.` }
  }
  return { nome: 'Área', pontos: 0, maximo: max, frase: `Área: 0 de ${max}, a área do edital é diferente da atuação da OSC.` }
}

function criterioAbrangencia(op: Oportunidade, perfil: PerfilOsc): CriterioScore {
  const max = CONFIG.pesos.abrangencia
  const a = op.abrangencia
  if (a.nivel === 'nacional' || a.nivel === 'online') {
    const p = CONFIG.abrangenciaNacionalPontos
    return { nome: 'Abrangência', pontos: p, maximo: max, frase: `Abrangência: ${p} de ${max}, o edital é ${a.nivel === 'nacional' ? 'nacional' : 'online'}.` }
  }
  if (abrangenciaCombina(a, perfil)) {
    return { nome: 'Abrangência', pontos: max, maximo: max, frase: `Abrangência: ${max} de ${max}, o edital cobre o território da OSC.` }
  }
  return { nome: 'Abrangência', pontos: 0, maximo: max, frase: `Abrangência: 0 de ${max}, o edital não cobre o território da OSC.` }
}

function criterioContrapartida(op: Oportunidade): CriterioScore {
  const max = CONFIG.pesos.contrapartida
  const c = op.contrapartidaPct
  if (c === null) {
    const p = CONFIG.contrapartidaNaoInformadaPontos
    return { nome: 'Contrapartida', pontos: p, maximo: max, frase: `Contrapartida: ${p} de ${max}, o edital não informa se exige contrapartida.` }
  }
  if (c === 0) return { nome: 'Contrapartida', pontos: max, maximo: max, frase: `Contrapartida: ${max} de ${max}, não exige contrapartida.` }
  if (c <= 10) {
    const p = CONFIG.contrapartidaAteDezPontos
    return { nome: 'Contrapartida', pontos: p, maximo: max, frase: `Contrapartida: ${p} de ${max}, exige ${c}% de contrapartida.` }
  }
  return { nome: 'Contrapartida', pontos: 0, maximo: max, frase: `Contrapartida: 0 de ${max}, exige ${c}% de contrapartida.` }
}

export function faixaDoScore(total: number): FaixaScore {
  if (total >= CONFIG.faixaAlta) return 'Alta'
  if (total >= CONFIG.faixaMedia) return 'Média'
  return 'Baixa'
}

export function calcularScore(op: Oportunidade, perfil: PerfilOsc): Score {
  const criterios = [
    criterioPublico(op, perfil),
    criterioArea(op, perfil),
    criterioAbrangencia(op, perfil),
    criterioContrapartida(op),
  ]
  const total = arredondar(criterios.reduce((soma, c) => soma + c.pontos, 0))
  return { total, faixa: faixaDoScore(total), criterios }
}
