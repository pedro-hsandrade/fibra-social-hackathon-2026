// RN-03: regras de elegibilidade R-01 a R-09 e veredito geral.
// O veredito responde "posso me inscrever?". O Score (score.ts) responde "combina com a gente?".

import { abrangenciaCombina, localCombina, sobreposicao } from './comum.ts'
import {
  CERTIDOES_NEGATIVAS,
  CONFIG,
  PALAVRAS_FORMAIS,
  PALAVRAS_PROPOSTA,
  ROTULOS_DOCUMENTOS,
} from './config.ts'
import { calcularScore } from './score.ts'
import type {
  Analise,
  ChaveDocumento,
  Documento,
  Exigencia,
  MotivoPendencia,
  Oportunidade,
  Pendencia,
  PerfilOsc,
  Resultado,
  ResultadoRegra,
} from './tipos.ts'
import {
  anoDe,
  diasEntre,
  formatarData,
  formatarDiaMes,
  formatarReais,
  normalizar,
  somarDias,
} from './utils.ts'

// ---------- Texto do edital -> exigências ----------

function classificarItem(textoOriginal: string, daColunaDeDocumentos: boolean): Exigencia[] {
  const n = normalizar(textoOriginal)
  if (!n) return []

  if (n.includes('certidao') || n.includes('certidoes')) {
    if (n.includes('estadua')) return [{ tipo: 'documento', chave: 'estadual' }]
    if (n.includes('federa')) return [{ tipo: 'documento', chave: 'federal' }]
    if (n.includes('municipa')) return [{ tipo: 'documento', chave: 'municipal' }]
    return CERTIDOES_NEGATIVAS.map((chave) => ({ tipo: 'documento', chave }))
  }
  if (n.includes('cmdca')) return [{ tipo: 'cmdca' }]
  if (n.includes('balanco')) return [{ tipo: 'documento', chave: 'balanco' }]
  if (n.includes('relatorio anual')) return [{ tipo: 'documento', chave: 'relatorio' }]

  const anos = n.match(/(\d+)\s*anos?\s*de\s*atuacao/)
  if (anos) return [{ tipo: 'anos_atuacao', anos: Number(anos[1]) }]

  const sede = textoOriginal.trim().match(/^sede\s+n[oa]\s+(.+)$/i)
  if (sede) return [{ tipo: 'sede', local: sede[1] }]

  // Requisito formal só conta na coluna de requisitos; na coluna de documentos vira "Confirme".
  if (!daColunaDeDocumentos && PALAVRAS_FORMAIS.some((p) => n.includes(p))) {
    return [{ tipo: 'formal', texto: textoOriginal.trim() }]
  }
  if (PALAVRAS_PROPOSTA.some((p) => n.includes(p))) return [{ tipo: 'proposta', texto: textoOriginal.trim() }]
  return [{ tipo: 'confirme', texto: textoOriginal.trim() }]
}

// R-07 / CA-16 / CA-17: o que a pessoa precisa confirmar. Nunca diz que a OSC atende.
export function orientacaoFormal(texto: string): string {
  const n = normalizar(texto)
  if (n.includes('projeto aprovado')) {
    return 'É preciso ter um projeto aprovado no órgão antes de captar. Confirme se a OSC já tem.'
  }
  if (n.startsWith('registro')) {
    const t = texto.trim()
    return `Confirme se a OSC tem ${t.charAt(0).toLowerCase()}${t.slice(1)}.`
  }
  return 'Confirme se a OSC atende.'
}

export function extrairExigencias(op: Oportunidade): Exigencia[] {
  const itens = [
    ...op.requisitos.split(';').map((texto) => ({ texto, daColunaDeDocumentos: false })),
    ...op.documentosExigidos.split(';').map((texto) => ({ texto, daColunaDeDocumentos: true })),
  ]
  const vistas = new Set<string>()
  const resultado: Exigencia[] = []
  for (const item of itens) {
    for (const e of classificarItem(item.texto, item.daColunaDeDocumentos)) {
      const chave = JSON.stringify(e)
      if (!vistas.has(chave)) {
        vistas.add(chave)
        resultado.push(e)
      }
    }
  }
  return resultado
}

// ---------- Documentos ----------

const SITUACOES_OK = ['valida', 'valido', 'ok']
const MASCULINOS: ChaveDocumento[] = ['balanco', 'relatorio']

function avaliarDocumento(
  chave: ChaveDocumento,
  documentos: Documento[],
  hoje: string,
  dataReferencia: string,
): Pendencia | null {
  const rotulo = ROTULOS_DOCUMENTOS[chave].motivo
  const masc = MASCULINOS.includes(chave)
  const doc = documentos.find((d) => d.chave === chave)
  const montar = (motivo: MotivoPendencia, texto: string): Pendencia => ({
    chave,
    nomeDocumento: rotulo,
    motivo,
    texto,
    validoAte: doc?.validoAte ?? null,
  })

  if (!doc) return montar('ausente', `${rotulo}: não consta nos documentos da OSC. Providencie antes de enviar.`)

  const situacaoOk = SITUACOES_OK.includes(doc.situacao)
  const venceu = doc.validoAte !== null && doc.validoAte < hoje
  if (!situacaoOk || venceu) {
    if (doc.situacao.includes('vencid') || venceu) {
      const desde = doc.validoAte ? ` desde ${formatarDiaMes(doc.validoAte)}` : ''
      return montar('vencido', `${rotulo}: ${masc ? 'vencido' : 'vencida'}${desde}. Renove antes de se inscrever.`)
    }
    return montar('pendente', `${rotulo}: pendente. Providencie antes de enviar.`)
  }
  if (doc.validoAte !== null && doc.validoAte < dataReferencia) {
    return montar(
      'vence_antes_do_prazo',
      `${rotulo}: vence em ${formatarDiaMes(doc.validoAte)}, antes do prazo. Renove antes de enviar.`,
    )
  }
  return null
}

// ---------- Análise de uma oportunidade ----------

export function analisarOportunidade(
  op: Oportunidade,
  perfil: PerfilOsc,
  documentos: Documento[],
  hoje: string,
): Analise {
  const regras: ResultadoRegra[] = []
  const selos: string[] = []
  const alertas: string[] = []
  const confirme: string[] = []
  const pendencias: Pendencia[] = []
  const regra = (r: ResultadoRegra) => regras.push(r)

  // Data de referência: o prazo; sem prazo, hoje + 30 dias.
  const prazoDefinido = op.prazo.tipo === 'data'
  const dataReferencia = op.prazo.tipo === 'data' ? op.prazo.data : somarDias(hoje, CONFIG.diasSemPrazo)
  const diasParaPrazo = op.prazo.tipo === 'data' ? diasEntre(hoje, op.prazo.data) : null
  let urgente = false

  // R-01 Prazo
  if (op.prazo.tipo === 'data') {
    if (op.prazo.data < hoje) {
      regra({ regra: 'R-01', resultado: 'nao_atende', motivo: `Prazo encerrado em ${formatarData(op.prazo.data)} (campo prazo de inscrição).` })
    } else {
      urgente = (diasParaPrazo as number) <= CONFIG.limiteUrgenteDias
      const dias = diasParaPrazo as number
      if (urgente) selos.push(dias === 0 ? 'Urgente (vence hoje)' : `Urgente (${dias} ${dias === 1 ? 'dia' : 'dias'})`)
      regra({ regra: 'R-01', resultado: 'atende', motivo: `Prazo até ${formatarData(op.prazo.data)}, faltam ${dias} dias (campo prazo de inscrição).` })
    }
  } else if (op.prazo.tipo === 'sempre_aberta') {
    selos.push('Sempre aberta')
    regra({ regra: 'R-01', resultado: 'atende', motivo: 'Inscrições sempre abertas (campo prazo de inscrição: fluxo contínuo).' })
  } else {
    regra({ regra: 'R-01', resultado: 'nao_sei', motivo: 'Prazo não informado: confirme na fonte (campo prazo de inscrição).' })
  }

  // R-02 Público
  const idades = `${perfil.idadeMin} a ${perfil.idadeMax} anos`
  if (op.publicoGeral) {
    regra({ regra: 'R-02', resultado: 'atende', motivo: 'O edital não limita a idade (campo público-alvo: Geral).' })
  } else {
    const s = sobreposicao(op, perfil)
    if (!s) {
      regra({ regra: 'R-02', resultado: 'nao_sei', motivo: 'Público não informado: confirme na fonte (campo público-alvo).' })
    } else if (s.anos === 0) {
      regra({ regra: 'R-02', resultado: 'nao_atende', motivo: `Público sem idade em comum com ${idades} (campo público-alvo).` })
    } else {
      const coberturaTotalOsc = s.de === perfil.idadeMin && s.ate === perfil.idadeMax
      const coberturaTotalEdital = s.de === op.idadeMin && s.ate === op.idadeMax
      if (!coberturaTotalOsc && !coberturaTotalEdital) {
        selos.push(`Atende parte do público: ${s.de === s.ate ? `${s.de} anos` : `${s.de} a ${s.ate} anos`}`)
      }
      regra({ regra: 'R-02', resultado: 'atende', motivo: `Há idade em comum com ${idades} (campo público-alvo).` })
    }
  }

  // R-03 Abrangência
  const cobre = abrangenciaCombina(op.abrangencia, perfil)
  if (cobre === null) {
    regra({ regra: 'R-03', resultado: 'nao_sei', motivo: 'Abrangência não informada: confirme na fonte (campo abrangência).' })
  } else if (cobre) {
    regra({ regra: 'R-03', resultado: 'atende', motivo: 'O território do edital inclui a OSC (campo abrangência).' })
  } else {
    regra({ regra: 'R-03', resultado: 'nao_atende', motivo: `O edital é para outro território, a OSC fica em ${perfil.cidade}/${perfil.uf} (campo abrangência).` })
  }

  // R-04 Área (não elimina: só alerta)
  const areaEmComum = op.areas.some((a) => a !== 'Geral' && perfil.areas.includes(a))
  const soGeral = op.areas.length > 0 && op.areas.every((a) => a === 'Geral')
  if (!areaEmComum && !soGeral) alertas.push(`Área diferente da atuação da OSC (${op.areas.join(', ') || 'não informada'}).`)

  // Exigências extraídas do texto
  const exigencias = extrairExigencias(op)

  // R-05 Documentos
  const chavesDocs = exigencias.filter((e): e is Extract<Exigencia, { tipo: 'documento' }> => e.tipo === 'documento')
  if (chavesDocs.length > 0) {
    for (const e of chavesDocs) {
      const p = avaliarDocumento(e.chave, documentos, hoje, dataReferencia)
      if (p) pendencias.push(p)
    }
    if (pendencias.length > 0) {
      regra({ regra: 'R-05', resultado: 'depende_de_acao', motivo: pendencias.map((p) => p.texto).join(' ') })
    } else {
      regra({ regra: 'R-05', resultado: 'atende', motivo: 'Documentos exigidos em dia (certidões e documentos da OSC).' })
    }
  }

  for (const e of exigencias) {
    if (e.tipo === 'cmdca') {
      // R-06 Registro no CMDCA
      regra(
        perfil.registroCmdca
          ? { regra: 'R-06', resultado: 'atende', motivo: 'A OSC tem registro no CMDCA (perfil: registro_cmdca).' }
          : { regra: 'R-06', resultado: 'depende_de_acao', motivo: 'A OSC não tem registro no CMDCA: providencie antes de se inscrever (perfil: registro_cmdca).' },
      )
    } else if (e.tipo === 'formal') {
      // R-07 Requisito formal que não consta nos dados: nunca afirma que a OSC atende
      regra({ regra: 'R-07', resultado: 'nao_sei', motivo: `Requisito formal não comprovado: ${e.texto}. ${orientacaoFormal(e.texto)}` })
    } else if (e.tipo === 'anos_atuacao') {
      // R-08 Tempo de atuação
      const anos = anoDe(hoje) - perfil.anoFundacao
      regra(
        anos >= e.anos
          ? { regra: 'R-08', resultado: 'atende', motivo: `A OSC atua há ${anos} anos e o edital pede ${e.anos} (perfil: ano de fundação).` }
          : { regra: 'R-08', resultado: 'nao_atende', motivo: `A OSC atua há ${anos} anos e o edital pede ${e.anos} (perfil: ano de fundação).` },
      )
    } else if (e.tipo === 'sede') {
      // R-03 (sede exigida)
      const local = e.local
      regra(
        localCombina(e.local, perfil)
          ? { regra: 'R-03', resultado: 'atende', motivo: `A sede da OSC atende ao local exigido: ${local} (campo requisitos).` }
          : { regra: 'R-03', resultado: 'nao_atende', motivo: `Exige sede em ${local}; a OSC fica em ${perfil.cidade}/${perfil.uf} (campo requisitos).` },
      )
    } else if (e.tipo === 'confirme') {
      if (!confirme.includes(e.texto)) confirme.push(e.texto)
    }
  }

  // R-09 Contrapartida (alerta, não bloqueia)
  if (op.contrapartidaPct !== null && op.contrapartidaPct > 0) {
    const pct = op.contrapartidaPct / 100
    const faixa =
      op.valorMin !== null && op.valorMax !== null
        ? `${formatarReais(op.valorMin * pct)} a ${formatarReais(op.valorMax * pct)}`
        : op.valorMin !== null
          ? `a partir de ${formatarReais(op.valorMin * pct)}`
          : 'valor a confirmar'
    alertas.push(`Exige contrapartida de ${op.contrapartidaPct}% (${faixa}).`)
  }

  // Veredito geral
  const tem = (r: Resultado) => regras.some((x) => x.resultado === r)
  const veredito: Resultado = tem('nao_atende')
    ? 'nao_atende'
    : tem('depende_de_acao')
      ? 'depende_de_acao'
      : tem('nao_sei')
        ? 'nao_sei'
        : 'atende'

  return {
    oportunidadeId: op.id,
    veredito,
    regras,
    score: veredito === 'nao_atende' ? null : calcularScore(op, perfil),
    selos,
    alertas,
    confirme,
    pendencias,
    dataReferencia,
    urgente,
    diasParaPrazo,
    prazoDefinido,
  }
}
