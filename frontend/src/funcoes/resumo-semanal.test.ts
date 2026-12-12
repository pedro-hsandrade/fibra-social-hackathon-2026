// Testa o resumo semanal por e-mail contra o banco real (PGlite) com envio falso.
// Não cobre o Deno, o pg_cron nem a entrega real pelo Resend.

import type { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { documentoDe, oportunidadeDe, perfilDe } from '../../../supabase/functions/_shared/linhas.ts'
import { enviarResumoSemanal, montarResumo, type DepsResumo } from '../../../supabase/functions/_shared/resumo-semanal.ts'
import { analisarOportunidade, lerCsv, montarCarga, ORDEM_DE_CARGA } from '../regras/index.ts'
import { bancoResumoPgliteDe, criarBancoDeTeste, raiz } from './banco-pglite.ts'

const ORG = '00000000-0000-4000-8000-0000000000d0'
const OUTRA_ORG = '00000000-0000-4000-8000-0000000000d1'
const USUARIO = '00000000-0000-4000-8000-0000000000e0'
const OUTRO_USUARIO = '00000000-0000-4000-8000-0000000000e1'
let n = 0
const novoId = () => `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`
const csv = (f: string) => lerCsv(readFileSync(raiz(`data/${f}`), 'utf-8'))

let db: PGlite
const enviados: { para: string; assunto: string; texto: string; html: string }[] = []
const deps = (extra: Partial<DepsResumo> = {}): DepsResumo => ({
  banco: bancoResumoPgliteDe(db, { [USUARIO]: 'usuaria@exemplo.org', [OUTRO_USUARIO]: 'outra@exemplo.org' }),
  enviarEmail: async (e) => void enviados.push(e),
  hoje: '2026-12-12',
  linkDoApp: 'https://capta-certo.exemplo.app',
  ...extra,
})
const envios = async () => (await db.query<{ chave: string; status: string; tentativas: number }>('select chave, status, tentativas from public.envios order by chave')).rows

beforeAll(async () => {
  db = await criarBancoDeTeste()
  const carga = montarCarga(
    {
      perfil: csv('perfil_osc.csv'),
      documentos: csv('certidoes_documentos.csv'),
      oportunidades: csv('oportunidades_financiamento.csv'),
      propostas: csv('propostas_acompanhamento.csv'),
      historico: csv('historico_projetos.csv'),
      indicadores: csv('indicadores_atendimento.csv'),
    },
    { organizacaoId: ORG, usuarioId: USUARIO, novoId },
  )
  await db.exec(`insert into auth.users values ('${USUARIO}'), ('${OUTRO_USUARIO}')`)
  for (const tabela of ORDEM_DE_CARGA) {
    for (const l of carga[tabela] as Record<string, unknown>[]) {
      const cols = Object.keys(l)
      await db.query(`insert into public.${tabela} (${cols.join(',')}) values (${cols.map((_, i) => `$${i + 1}`).join(',')})`, cols.map((c) => l[c]))
    }
  }
  await db.exec(`
    insert into public.organizacoes (id, nome) values ('${OUTRA_ORG}', 'Zeta OSC');
    insert into public.membros (usuario_id, organizacao_id) values ('${OUTRO_USUARIO}', '${OUTRA_ORG}');
    insert into public.perfil_osc (organizacao_id, nome, cidade, uf, regiao, ano_fundacao, idade_min, idade_max) values ('${OUTRA_ORG}', 'Zeta', 'Recife', 'PE', 'Nordeste', 2000, 6, 17);
    insert into public.avisos_config (usuario_id, organizacao_id) values ('${OUTRO_USUARIO}', '${OUTRA_ORG}');
  `)
})

beforeEach(async () => {
  await db.exec('delete from public.envios; delete from public.historico_status')
  enviados.length = 0
})

describe('enviar-resumo-semanal', () => {
  it('manda um e-mail com assunto, seções na ordem da spec e link do app', async () => {
    const r = await enviarResumoSemanal(ORG, deps())
    expect(r).toMatchObject({ organizacoes: 1, enviados: 1, falhas: 0 })
    const [e] = enviados
    expect(e.para).toBe('usuaria@exemplo.org')
    expect(e.assunto).toBe('[Capta Certo] Resumo da semana · 12/12')
    const ordem = ['RESUMO DO DIA', 'AÇÕES PARA DESTRAVAR', 'PRAZOS DOS PRÓXIMOS 30 DIAS', 'PROPOSTAS POR STATUS', 'O QUE MUDOU NA SEMANA'].map((t) => e.texto.indexOf(t))
    expect(ordem.every((i) => i >= 0)).toBe(true)
    expect([...ordem].sort((a, b) => a - b)).toEqual(ordem)
    expect(e.texto).toContain('Abrir o app: https://capta-certo.exemplo.app')
  })

  it('os números são os mesmos do relatório da tela (mesmas regras)', async () => {
    const [perfil] = (await db.query<never>('select * from public.perfil_osc where organizacao_id = $1', [ORG])).rows
    const docs = (await db.query<never>('select chave, nome, situacao, valido_ate::text as valido_ate from public.documentos where organizacao_id = $1', [ORG])).rows
    const ops = (
      await db.query<never>(
        `select id, nome, financiador, tipo, campanha_propria, areas, publico_geral, idade_min, idade_max, abrangencia_nivel, abrangencia_valor, valor_min, valor_max,
                prazo_tipo, prazo_data::text as prazo_data, requisitos, documentos_exigidos, contrapartida_pct, link_fonte, campos_preenchidos
           from public.oportunidades where organizacao_id = $1 and duplicata_de is null`,
        [ORG],
      )
    ).rows
    const analises = ops.map((o) => analisarOportunidade(oportunidadeDe(o), perfilDe(perfil), docs.map(documentoDe), '2026-12-12'))
    const conta = (v: string) => analises.filter((a) => a.veredito === v).length

    await enviarResumoSemanal(ORG, deps())
    const t = enviados[0].texto
    expect(t).toContain(`Atendem: ${conta('atende')}`)
    expect(t).toContain(`Dependem de ação: ${conta('depende_de_acao')}`)
    expect(t).toContain(`Não sei: ${conta('nao_sei')}`)
    expect(conta('atende')).toBeGreaterThan(0)
  })

  it('traz ações para destravar com data limite, prazos de 30 dias, propostas por status e mudanças da semana', async () => {
    const p03 = (await db.query<{ id: string }>(`select id from public.propostas where codigo = 'P03'`)).rows[0].id
    await db.query(`insert into public.historico_status (organizacao_id, proposta_id, de, para, usuario_id, criado_em) values ($1,$2,'Submetida','Aprovada - em execução',$3, '2026-12-10T12:00:00Z')`, [ORG, p03, USUARIO])
    await db.query(`insert into public.historico_status (organizacao_id, proposta_id, de, para, usuario_id, criado_em) values ($1,$2,'Pronta para envio','Submetida',$3, '2026-11-20T12:00:00Z')`, [ORG, p03, USUARIO])

    await enviarResumoSemanal(ORG, deps())
    const t = enviados[0].texto
    // Data limite = prazo da oportunidade mais próxima que depende do documento (mesma regra da tela).
    expect(t).toContain('Renovar a Certidão Estadual — até 20/01 (já vencido)')
    expect(t).toContain('Renovar a certidão do FGTS — até 20/12')
    expect(t).toContain('20/12 — Documento "Certidão de Regularidade do FGTS" (em 8 dias)')
    expect(t).toContain('31/12 — Prestação de contas da proposta P03 (em 19 dias)')
    expect(t).toContain('Aprovada - em execução: 1 (P03)')
    expect(t).toContain('10/12 — P03: Submetida → Aprovada - em execução')
    expect(t).not.toContain('Pronta para envio → Submetida') // fora da janela de 7 dias
    expect(t).not.toContain('Tudo em dia')
  })

  it('sem pendência nenhuma, diz "Tudo em dia por aqui." e sai mesmo assim', async () => {
    const perfil = (await db.query<never>('select * from public.perfil_osc where organizacao_id = $1', [OUTRA_ORG])).rows[0]
    const e = montarResumo({ para: 'a@b.org', hoje: '2026-12-12', perfil, documentos: [], oportunidades: [], propostas: [], mudancas: [], linkDoApp: null })
    expect(e.texto).toContain('Tudo em dia por aqui.')
    expect(e.texto).not.toContain('Abrir o app')
  })

  it('rodar de novo no mesmo dia não manda outro e-mail; no dia seguinte, manda', async () => {
    await enviarResumoSemanal(ORG, deps())
    const segunda = await enviarResumoSemanal(ORG, deps())
    expect(segunda).toMatchObject({ enviados: 0, jaEnviados: 1 })
    expect(enviados).toHaveLength(1)
    await enviarResumoSemanal(ORG, deps({ hoje: '2026-12-13' }))
    expect(enviados).toHaveLength(2)
  })

  it('duas execuções simultâneas mandam um único e-mail', async () => {
    await Promise.all([enviarResumoSemanal(ORG, deps()), enviarResumoSemanal(ORG, deps())])
    expect(enviados).toHaveLength(1)
  })

  it('cada organização recebe só o resumo dos próprios dados', async () => {
    const r = await enviarResumoSemanal(null, deps())
    expect(r).toMatchObject({ organizacoes: 2, enviados: 2 })
    const dela = enviados.find((e) => e.para === 'outra@exemplo.org')!
    expect(dela.texto).not.toContain('FGTS')
    expect(dela.texto).not.toContain('P03')
    expect(dela.texto).toContain('Tudo em dia por aqui.')
  })

  it('usa o e-mail do resumo configurado antes do e-mail da conta', async () => {
    await db.query(`update public.avisos_config set email_resumo = 'diretoria@exemplo.org' where usuario_id = $1`, [USUARIO])
    await enviarResumoSemanal(ORG, deps())
    expect(enviados[0].para).toBe('diretoria@exemplo.org')
    await db.query('update public.avisos_config set email_resumo = null where usuario_id = $1', [USUARIO])
  })

  it('falha no envio fica registrada e é tentada de novo, no máximo 3 vezes', async () => {
    let chamadas = 0
    const falho = deps({
      enviarEmail: async () => {
        chamadas++
        throw new Error('Resend respondeu 500')
      },
    })
    expect((await enviarResumoSemanal(ORG, falho)).falhas).toBe(1)
    expect(await envios()).toEqual([{ chave: 'resumo:2026-12-12', status: 'falhou', tentativas: 1 }])
    await enviarResumoSemanal(ORG, falho)
    await enviarResumoSemanal(ORG, falho)
    await enviarResumoSemanal(ORG, falho)
    expect(chamadas).toBe(3)
    expect((await envios())[0].tentativas).toBe(3)
  })

  it('sem chave de e-mail no servidor: não envia e não "queima" o dia', async () => {
    expect((await enviarResumoSemanal(ORG, deps({ enviarEmail: null }))).semDestino).toBe(1)
    expect(await envios()).toEqual([])
    expect((await enviarResumoSemanal(ORG, deps())).enviados).toBe(1)
  })

  it('texto digitado pelo usuário não vira HTML nem quebra linha do e-mail', async () => {
    const perfil = (await db.query<never>('select * from public.perfil_osc where organizacao_id = $1', [OUTRA_ORG])).rows[0]
    const e = montarResumo({
      para: 'a@b.org',
      hoje: '2026-12-12',
      perfil,
      documentos: [{ chave: null, nome: '<img src=x onerror=alert(1)>\r\nBcc: x@y.z', situacao: 'válida', valido_ate: '2026-12-20' }],
      oportunidades: [],
      propostas: [],
      mudancas: [],
      linkDoApp: 'javascript:alert(1)',
    })
    expect(e.html).not.toContain('<img')
    expect(e.html).toContain('&lt;img')
    expect(e.texto.split('\n').some((l) => l.startsWith('Bcc:'))).toBe(false)
    expect(e.html).not.toContain('javascript:') // link fora de http(s) é descartado
    expect(e.texto).not.toContain('javascript:')
  })
})
