// Testa as migrações do Supabase num Postgres em memória (PGlite).
// O que o Supabase já traz (schema auth, papéis anon/authenticated/service_role, auth.uid()) é simulado aqui.
// Não cobre: Supabase Auth de verdade, Edge Functions, pg_cron. Isso só dá para testar num projeto Supabase.

import { PGlite } from '@electric-sql/pglite'
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'

const pasta = fileURLToPath(new URL('../../../supabase/migrations/', import.meta.url))
const ORG_A = '00000000-0000-0000-0000-00000000000a'
const ORG_B = '00000000-0000-0000-0000-00000000000b'
const USER_A = '00000000-0000-0000-0000-0000000000a1'
const USER_B = '00000000-0000-0000-0000-0000000000b1'

const db = new PGlite()

// Roda como um papel do Supabase. Sem usuario = sem login.
async function como<T>(papel: 'anon' | 'authenticated' | 'service_role', usuario: string | null, fn: () => Promise<T>) {
  await db.exec(`set role ${papel}; select set_config('request.jwt.claim.sub', '${usuario ?? ''}', false);`)
  try {
    return await fn()
  } finally {
    await db.exec('reset role; select set_config(\'request.jwt.claim.sub\', \'\', false);')
  }
}

beforeAll(async () => {
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated, service_role;
    grant execute on function auth.uid() to anon, authenticated, service_role;
    grant usage on schema public to anon, authenticated, service_role;
  `)
  for (const arquivo of readdirSync(pasta).filter((f) => f.endsWith('.sql')).sort()) {
    await db.exec(readFileSync(pasta + arquivo, 'utf-8'))
  }
  // O que o Supabase concede por padrão ao service_role e que o teste precisa para montar os dados.
  await db.exec(`grant all on all tables in schema public to service_role; grant all on all tables in schema auth to service_role;`)
  await db.exec(`
    insert into auth.users values ('${USER_A}'), ('${USER_B}');
    insert into public.organizacoes (id, nome) values ('${ORG_A}', 'OSC A'), ('${ORG_B}', 'OSC B');
    insert into public.membros (usuario_id, organizacao_id) values ('${USER_A}', '${ORG_A}'), ('${USER_B}', '${ORG_B}');
    insert into public.oportunidades (organizacao_id, codigo, nome) values
      ('${ORG_A}', 'OP01', 'Edital da A'), ('${ORG_B}', 'OP01', 'Edital da B');
    insert into public.propostas (organizacao_id, codigo, titulo) values
      ('${ORG_A}', 'P01', 'Proposta da A'), ('${ORG_B}', 'P01', 'Proposta da B');
    insert into public.envios (organizacao_id, chave, canal) values ('${ORG_A}', 'prestacao:P03:30', 'telegram');
    insert into public.telegram_codigos (codigo, usuario_id, organizacao_id, expira_em)
      values ('codigo-de-teste-com-32-caracteres', '${USER_A}', '${ORG_A}', now() + interval '15 minutes');
  `)
})

const nomes = async (tabela: string) =>
  (await db.query<{ nome: string }>(`select nome from public.${tabela} order by nome`)).rows.map((r) => r.nome)

describe('migrações do Supabase', () => {
  it('aplicam sem erro e criam as tabelas', async () => {
    const r = await db.query<{ table_name: string }>(
      `select table_name from information_schema.tables where table_schema = 'public' order by 1`,
    )
    expect(r.rows.map((x) => x.table_name)).toEqual(
      expect.arrayContaining([
        'atividades_orcamento', 'avisos_config', 'documentos', 'envios', 'evidencias', 'historico_status',
        'historico_projetos', 'indicadores_atendimento', 'membros', 'oportunidades', 'organizacoes', 'perfil_osc',
        'propostas', 'telegram_codigos',
      ]),
    )
  })

  it('sem login (anon), nenhuma tabela pode ser lida', async () => {
    for (const t of ['oportunidades', 'propostas', 'documentos', 'perfil_osc', 'membros', 'envios']) {
      await expect(como('anon', null, () => db.query(`select * from public.${t}`))).rejects.toThrow(/permission denied/)
    }
  })

  it('RLS: cada usuário só vê os dados da própria organização', async () => {
    expect(await como('authenticated', USER_A, () => nomes('oportunidades'))).toEqual(['Edital da A'])
    expect(await como('authenticated', USER_B, () => nomes('oportunidades'))).toEqual(['Edital da B'])
    expect(await como('authenticated', USER_A, () => nomes('organizacoes'))).toEqual(['OSC A'])
  })

  it('RLS: usuário logado sem organização não vê nada', async () => {
    const intruso = '00000000-0000-0000-0000-0000000000ff'
    await db.exec(`insert into auth.users values ('${intruso}')`)
    expect(await como('authenticated', intruso, () => nomes('oportunidades'))).toEqual([])
  })

  it('RLS: não dá para gravar na organização dos outros', async () => {
    await expect(
      como('authenticated', USER_A, () =>
        db.query(`insert into public.oportunidades (organizacao_id, codigo, nome) values ('${ORG_B}', 'OP99', 'Invasão')`),
      ),
    ).rejects.toThrow(/row-level security/)
    // Atualizar a linha de outra organização não atinge nenhuma linha.
    const r = await como('authenticated', USER_A, () =>
      db.query(`update public.oportunidades set nome = 'Hackeado' where organizacao_id = '${ORG_B}'`),
    )
    expect(r.affectedRows).toBe(0)
  })

  it('o usuário grava na própria organização', async () => {
    await como('authenticated', USER_A, () =>
      db.query(`insert into public.oportunidades (organizacao_id, codigo, nome) values ('${ORG_A}', 'OP02', 'Outro da A')`),
    )
    expect(await como('authenticated', USER_A, () => nomes('oportunidades'))).toEqual(['Edital da A', 'Outro da A'])
  })

  it('o status da proposta só muda pelo servidor', async () => {
    await expect(
      como('authenticated', USER_A, () => db.query(`update public.propostas set status = 'Submetida' where codigo = 'P01'`)),
    ).rejects.toThrow(/permission denied/)
    await expect(
      como('authenticated', USER_A, () => db.query(`update public.propostas set data_submissao = now() where codigo = 'P01'`)),
    ).rejects.toThrow(/permission denied/)
    // O usuário edita o rascunho normalmente.
    await como('authenticated', USER_A, () =>
      db.query(`update public.propostas set rascunho = '{"justificativa": "Texto"}' where codigo = 'P01'`),
    )
    const r = await db.query<{ rascunho: { justificativa: string } }>(
      `select rascunho from public.propostas where organizacao_id = '${ORG_A}'`,
    )
    expect(r.rows[0].rascunho.justificativa).toBe('Texto')
    // O servidor (service_role) muda o status.
    await como('service_role', null, () => db.query(`update public.propostas set status = 'Em preparação' where codigo = 'P01' and organizacao_id = '${ORG_A}'`))
  })

  it('o usuário não cria proposta já em outro status, e não apaga proposta', async () => {
    await expect(
      como('authenticated', USER_A, () =>
        db.query(`insert into public.propostas (organizacao_id, codigo, titulo, status) values ('${ORG_A}', 'P09', 'x', 'Aprovada - em execução')`),
      ),
    ).rejects.toThrow(/permission denied/)
    await expect(
      como('authenticated', USER_A, () => db.query(`delete from public.propostas where codigo = 'P01'`)),
    ).rejects.toThrow(/permission denied/)
  })

  it('histórico, envios e códigos do Telegram não são graváveis nem legíveis pelo usuário', async () => {
    await expect(
      como('authenticated', USER_A, () =>
        db.query(`insert into public.historico_status (organizacao_id, proposta_id, de, para) select '${ORG_A}', id, 'Ideia', 'Submetida' from public.propostas limit 1`),
      ),
    ).rejects.toThrow(/permission denied/)
    await expect(como('authenticated', USER_A, () => db.query('select * from public.envios'))).rejects.toThrow(/permission denied/)
    await expect(como('authenticated', USER_A, () => db.query('select * from public.telegram_codigos'))).rejects.toThrow(/permission denied/)
  })

  it('o vínculo com o Telegram só o servidor grava; o usuário escolhe os tipos de aviso', async () => {
    await db.exec(`insert into public.avisos_config (usuario_id, organizacao_id) values ('${USER_A}', '${ORG_A}')`)
    await expect(
      como('authenticated', USER_A, () => db.query(`update public.avisos_config set telegram_chat_id = 123 where usuario_id = '${USER_A}'`)),
    ).rejects.toThrow(/permission denied/)
    await como('authenticated', USER_A, () =>
      db.query(`update public.avisos_config set tipos_ligados = '{"inscricao": false, "documento": true, "prestacao": true}' where usuario_id = '${USER_A}'`),
    )
    const r = await db.query<{ tipos_ligados: { inscricao: boolean } }>(`select tipos_ligados from public.avisos_config`)
    expect(r.rows[0].tipos_ligados.inscricao).toBe(false)
  })

  it('evidências: o usuário só marca como coletado', async () => {
    const p = await db.query<{ id: string }>(`select id from public.propostas where organizacao_id = '${ORG_A}'`)
    await db.exec(
      `insert into public.evidencias (organizacao_id, proposta_id, chave, escopo, descricao) values ('${ORG_A}', '${p.rows[0].id}', 'geral-fotos', 'geral', 'Fotos')`,
    )
    await como('authenticated', USER_A, () => db.query(`update public.evidencias set coletado = true, observacao = 'ok'`))
    await expect(
      como('authenticated', USER_A, () => db.query(`update public.evidencias set descricao = 'outra coisa'`)),
    ).rejects.toThrow(/permission denied/)
  })

  it('só existe uma proposta ativa por oportunidade', async () => {
    const o = await db.query<{ id: string }>(`select id from public.oportunidades where organizacao_id = '${ORG_A}' and codigo = 'OP01'`)
    const inserir = (codigo: string) =>
      db.query(`insert into public.propostas (organizacao_id, codigo, titulo, oportunidade_id) values ('${ORG_A}', '${codigo}', 'x', '${o.rows[0].id}')`)
    await inserir('P20')
    await expect(inserir('P21')).rejects.toThrow(/duplicate key/)
    // Concluída ou arquivada libera a oportunidade para uma nova proposta.
    await db.exec(`update public.propostas set status = 'Arquivada' where codigo = 'P20'`)
    await inserir('P21')
  })

  it('o banco rejeita status inválido, prazo "data" sem data e envio duplicado', async () => {
    await expect(db.query(`update public.propostas set status = 'Qualquer coisa'`)).rejects.toThrow(/check/)
    await expect(
      db.query(`insert into public.oportunidades (organizacao_id, codigo, nome, prazo_tipo) values ('${ORG_A}', 'OP50', 'x', 'data')`),
    ).rejects.toThrow(/check/)
    await expect(
      db.query(`insert into public.envios (organizacao_id, chave, canal) values ('${ORG_A}', 'prestacao:P03:30', 'telegram')`),
    ).rejects.toThrow(/duplicate key/)
    // Outro canal para o mesmo item é permitido.
    await db.query(`insert into public.envios (organizacao_id, chave, canal) values ('${ORG_A}', 'prestacao:P03:30', 'email')`)
  })
})

describe('segurança reforçada', () => {
  const idDe = async (tabela: string, org: string, coluna = 'codigo', valor = '') =>
    (await db.query<{ id: string }>(`select id from public.${tabela} where organizacao_id = '${org}'${valor ? ` and ${coluna} = '${valor}'` : ''} limit 1`)).rows[0].id

  it('uma proposta não pode apontar para a oportunidade de outra organização', async () => {
    const opB = await idDe('oportunidades', ORG_B, 'codigo', 'OP01')
    await expect(
      db.query(`insert into public.propostas (organizacao_id, codigo, titulo, oportunidade_id) values ('${ORG_A}', 'P30', 'x', '${opB}')`),
    ).rejects.toThrow(/foreign key/)
  })

  it('orçamento, evidência e histórico só aceitam proposta da própria organização', async () => {
    const propB = await idDe('propostas', ORG_B)
    await expect(
      db.query(`insert into public.atividades_orcamento (organizacao_id, proposta_id, nome, valor) values ('${ORG_A}', '${propB}', 'x', 10)`),
    ).rejects.toThrow(/foreign key/)
    await expect(
      db.query(`insert into public.evidencias (organizacao_id, proposta_id, chave, escopo, descricao) values ('${ORG_A}', '${propB}', 'k', 'geral', 'x')`),
    ).rejects.toThrow(/foreign key/)
    await expect(
      db.query(`insert into public.historico_status (organizacao_id, proposta_id, de, para) values ('${ORG_A}', '${propB}', 'Ideia', 'Submetida')`),
    ).rejects.toThrow(/foreign key/)
  })

  it('avisos e códigos do Telegram só existem para um membro da própria organização', async () => {
    await expect(
      db.query(`insert into public.avisos_config (usuario_id, organizacao_id) values ('${USER_B}', '${ORG_A}')`),
    ).rejects.toThrow(/foreign key/)
    await expect(
      db.query(`insert into public.telegram_codigos (codigo, usuario_id, organizacao_id, expira_em) values ('0123456789abcdef0123', '${USER_B}', '${ORG_A}', now())`),
    ).rejects.toThrow(/foreign key/)
  })

  it('apagar a oportunidade solta a proposta sem apagar a organização dela', async () => {
    const op = await idDe('oportunidades', ORG_A, 'codigo', 'OP01')
    await db.exec(`delete from public.oportunidades where id = '${op}'`)
    const r = await db.query<{ organizacao_id: string; oportunidade_id: string | null }>(
      `select organizacao_id, oportunidade_id from public.propostas where organizacao_id = '${ORG_A}' and codigo = 'P21'`,
    )
    expect(r.rows[0]).toEqual({ organizacao_id: ORG_A, oportunidade_id: null })
  })

  it('limites de tamanho e formato barram abuso', async () => {
    const grande = 'x'.repeat(20001)
    await expect(
      db.query(`insert into public.oportunidades (organizacao_id, codigo, nome, requisitos) values ('${ORG_A}', 'OP60', 'x', '${grande}')`),
    ).rejects.toThrow(/check/)
    await expect(
      db.query(`insert into public.oportunidades (organizacao_id, codigo, nome, link_fonte) values ('${ORG_A}', 'OP61', 'x', 'javascript:alert(1)')`),
    ).rejects.toThrow(/check/)
    const rascunhoGigante = JSON.stringify({ t: 'y'.repeat(300000) })
    await expect(
      db.query(`update public.propostas set rascunho = $1::jsonb where organizacao_id = '${ORG_A}'`, [rascunhoGigante]),
    ).rejects.toThrow(/check/)
    await expect(
      db.query(`update public.avisos_config set email_resumo = 'não é um e-mail' where usuario_id = '${USER_A}'`),
    ).rejects.toThrow(/check/)
  })

  it('o histórico de projetos e os indicadores também são isolados por organização', async () => {
    await db.exec(`
      insert into public.indicadores_atendimento (organizacao_id, ano, programa, criancas_atendidas) values
        ('${ORG_A}', 2026, 'Reforço da A', 72), ('${ORG_B}', 2026, 'Reforço da B', 10);
      insert into public.historico_projetos (organizacao_id, ano, projeto) values ('${ORG_B}', 2024, 'Projeto da B');
    `)
    const a = await como('authenticated', USER_A, () => db.query<{ programa: string }>('select programa from public.indicadores_atendimento'))
    expect(a.rows.map((r) => r.programa)).toEqual(['Reforço da A'])
    const h = await como('authenticated', USER_A, () => db.query('select * from public.historico_projetos'))
    expect(h.rows).toEqual([])
    await expect(
      como('anon', null, () => db.query('select * from public.indicadores_atendimento')),
    ).rejects.toThrow(/permission denied/)
  })

  it('tabela criada depois das migrações nasce fechada para anon e authenticated', async () => {
    await db.exec(`create table public.tabela_futura (id int)`)
    await expect(como('anon', null, () => db.query('select * from public.tabela_futura'))).rejects.toThrow(/permission denied/)
    await expect(como('authenticated', USER_A, () => db.query('select * from public.tabela_futura'))).rejects.toThrow(/permission denied/)
  })

  it('anon e authenticated não executam funções do banco além da minha_organizacao', async () => {
    await expect(como('anon', null, () => db.query('select public.minha_organizacao()'))).rejects.toThrow(/permission denied/)
    await expect(como('authenticated', USER_A, () => db.query('select public.definir_atualizado_em()'))).rejects.toThrow(/permission denied/)
  })
})
