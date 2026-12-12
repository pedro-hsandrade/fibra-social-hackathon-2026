// Testa a carga dos CSVs: monta as linhas e grava num Postgres em memória com as migrações do Supabase.

import { PGlite } from '@electric-sql/pglite'
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { lerCsv, montarCarga, ORDEM_DE_CARGA, type Carga } from '../regras/index.ts'

const raiz = (caminho: string) => fileURLToPath(new URL(`../../../${caminho}`, import.meta.url))
const csv = (nome: string) => lerCsv(readFileSync(raiz(`data/${nome}`), 'utf-8'))

const ORG = '00000000-0000-4000-8000-0000000000d0'
const USUARIO = '00000000-0000-4000-8000-0000000000e0'
let contador = 0
const novoId = () => `00000000-0000-4000-8000-${String(++contador).padStart(12, '0')}`

const carga: Carga = montarCarga(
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

const db = new PGlite()

async function inserir(tabela: string, linhas: Record<string, unknown>[]) {
  for (const linha of linhas) {
    const colunas = Object.keys(linha)
    await db.query(
      `insert into public.${tabela} (${colunas.join(', ')}) values (${colunas.map((_, i) => `$${i + 1}`).join(', ')})`,
      colunas.map((c) => linha[c]),
    )
  }
}

beforeAll(async () => {
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated, service_role;
    grant execute on function auth.uid() to anon, authenticated, service_role;
    grant usage on schema public to anon, authenticated, service_role;
  `)
  const pasta = raiz('supabase/migrations/')
  for (const f of readdirSync(pasta).filter((x) => x.endsWith('.sql')).sort()) await db.exec(readFileSync(pasta + f, 'utf-8'))
  await db.exec(`insert into auth.users values ('${USUARIO}')`)
  // Na ordem da carga: se alguma coluna ou restrição não bater com o banco, este passo falha.
  for (const tabela of ORDEM_DE_CARGA) await inserir(tabela, carga[tabela] as Record<string, unknown>[])
})

const contar = async (tabela: string) =>
  Number((await db.query<{ n: string }>(`select count(*) as n from public.${tabela}`)).rows[0].n)
const pegar = async <T>(sql: string) => (await db.query<T>(sql)).rows

describe('carga dos CSVs', () => {
  it('grava tudo no banco respeitando as migrações', async () => {
    expect(await contar('oportunidades')).toBe(18)
    expect(await contar('documentos')).toBe(9)
    expect(await contar('propostas')).toBe(4)
    expect(await contar('historico_projetos')).toBe(6)
    expect(await contar('indicadores_atendimento')).toBe(9)
    expect(await contar('perfil_osc')).toBe(1)
  })

  it('perfil: faixa 6 a 17, áreas e capacidade', async () => {
    const [p] = await pegar<{ idade_min: number; idade_max: number; areas: string[]; capacidade_atendimento: number; registro_cmdca: boolean }>(
      'select * from public.perfil_osc',
    )
    expect(p).toMatchObject({ idade_min: 6, idade_max: 17, capacidade_atendimento: 120, registro_cmdca: true })
    expect(p.areas).toEqual(['Educação', 'Esporte', 'Cultura', 'Assistência'])
  })

  it('a duplicata OP11 fica agrupada sob a OP01, sem apagar nada', async () => {
    const r = await pegar<{ codigo: string; principal: string | null }>(
      `select o.codigo, p.codigo as principal from public.oportunidades o left join public.oportunidades p on p.id = o.duplicata_de where o.duplicata_de is not null`,
    )
    expect(r).toEqual([{ codigo: 'OP11', principal: 'OP01' }])
  })

  it('OP13 é campanha própria; OP18 é sempre aberta; OP10 não tem prazo', async () => {
    const r = await pegar<{ codigo: string; campanha_propria: boolean; prazo_tipo: string }>(
      `select codigo, campanha_propria, prazo_tipo from public.oportunidades where codigo in ('OP13', 'OP18', 'OP10', 'OP03') order by codigo`,
    )
    expect(r.find((x) => x.codigo === 'OP13')?.campanha_propria).toBe(true)
    expect(r.find((x) => x.codigo === 'OP18')?.prazo_tipo).toBe('sempre_aberta')
    expect(r.find((x) => x.codigo === 'OP10')?.prazo_tipo).toBe('nao_informado')
    expect(r.find((x) => x.codigo === 'OP03')?.prazo_tipo).toBe('data')
  })

  it('situação inicial das propostas (RN-09): P01 em preparação, P02 ideia, P03 em execução, P04 concluída', async () => {
    const r = await pegar<{ codigo: string; status: string; oportunidade: string | null }>(
      `select p.codigo, p.status, o.codigo as oportunidade from public.propostas p left join public.oportunidades o on o.id = p.oportunidade_id order by p.codigo`,
    )
    expect(r).toEqual([
      { codigo: 'P01', status: 'Em preparação', oportunidade: 'OP01' },
      { codigo: 'P02', status: 'Ideia', oportunidade: null },
      { codigo: 'P03', status: 'Aprovada - em execução', oportunidade: null }, // "(projeto 2025)" não é oportunidade
      { codigo: 'P04', status: 'Concluída', oportunidade: null },
    ])
  })

  it('só a OP01 fica "acompanhando" (tem proposta ativa)', async () => {
    const r = await pegar<{ codigo: string }>(`select codigo from public.oportunidades where acompanhando`)
    expect(r.map((x) => x.codigo)).toEqual(['OP01'])
  })

  it('evidências: checklist geral para a P03 (a fazer) e para a P04 (coletado)', async () => {
    const r = await pegar<{ codigo: string; itens: string; coletados: string }>(
      `select p.codigo, count(*) as itens, count(*) filter (where e.coletado) as coletados from public.evidencias e join public.propostas p on p.id = e.proposta_id group by p.codigo order by p.codigo`,
    )
    expect(r.map((x) => [x.codigo, Number(x.itens), Number(x.coletados)])).toEqual([
      ['P03', 4, 0],
      ['P04', 4, 4],
    ])
  })

  it('indicador vazio fica sem dado (null), nunca zero', async () => {
    const zeros = await pegar<{ n: string }>(
      `select count(*) as n from public.indicadores_atendimento where melhora_desempenho_escolar_pct = 0 or frequencia_media_pct = 0 or criancas_atendidas = 0`,
    )
    expect(Number(zeros[0].n)).toBe(0)
    const vazios = await pegar<{ n: string }>(
      `select count(*) as n from public.indicadores_atendimento where melhora_desempenho_escolar_pct is null`,
    )
    expect(Number(vazios[0].n)).toBeGreaterThan(0)
  })

  it('o usuário da demo enxerga os dados da própria organização pela RLS', async () => {
    await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${USUARIO}', false);`)
    const r = await pegar<{ n: string }>('select count(*) as n from public.oportunidades')
    await db.exec(`reset role`)
    expect(Number(r[0].n)).toBe(18)
  })

  it('nenhum dado individual de criança: só números agregados', () => {
    const colunas = [...carga.historico_projetos, ...carga.indicadores_atendimento].flatMap((l) => Object.keys(l))
    expect(colunas.some((c) => /nome_crianca|foto|cpf|nascimento/i.test(c))).toBe(false)
  })

  it('não precisou ajustar nada nos CSVs', () => {
    expect(carga.avisos).toEqual([])
  })
})
