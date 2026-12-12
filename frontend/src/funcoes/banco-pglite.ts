// Banco em memória (PGlite) com as migrações reais, para testar as Edge Functions sem Supabase.
// Implementa a mesma interface que o adaptador do Supabase; roda como service_role, como a função de verdade.

import { PGlite } from '@electric-sql/pglite'
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { BancoRascunho } from '../../../supabase/functions/_shared/gerar-rascunho.ts'
import type { BancoResumo } from '../../../supabase/functions/_shared/resumo-semanal.ts'
import type { BancoTelegram } from '../../../supabase/functions/_shared/telegram-webhook.ts'
import type { BancoLembretes } from '../../../supabase/functions/_shared/enviar-lembretes.ts'
import type { AplicarMudanca, BancoMudarStatus, LinhaProposta, RegistroEnvio } from '../../../supabase/functions/_shared/mudar-status.ts'

export const raiz = (caminho: string) => fileURLToPath(new URL(`../../../${caminho}`, import.meta.url))

export async function criarBancoDeTeste(): Promise<PGlite> {
  const db = new PGlite()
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
  // No Supabase o service_role já tem acesso às tabelas; aqui concedemos para simular.
  await db.exec('grant all on all tables in schema public to service_role; grant all on all tables in schema auth to service_role;')
  return db
}

const DATAS = (colunas: string[]) => colunas.map((c) => `${c}::text as ${c}`).join(', ')

export function bancoPgliteDe(db: PGlite): BancoMudarStatus & { chamadasAplicar: number } {
  // Tudo roda como service_role.
  const q = async <T>(sql: string, params: unknown[] = []): Promise<T[]> => {
    await db.exec('set role service_role')
    try {
      return (await db.query<T>(sql, params)).rows
    } finally {
      await db.exec('reset role')
    }
  }
  const estado = { chamadasAplicar: 0 }
  return {
    get chamadasAplicar() {
      return estado.chamadasAplicar
    },
    async proposta(org, id) {
      const [l] = await q<LinhaProposta>(
        `select id, codigo, titulo, status, oportunidade_id, rascunho, rascunho_revisado,
                ${DATAS(['data_submissao', 'prazo_prestacao_contas', 'data_entrega_prestacao'])}
           from public.propostas where organizacao_id = $1 and id = $2`,
        [org, id],
      )
      return l ?? null
    },
    async oportunidade(org, id) {
      const [l] = await q<never>(
        `select id, nome, financiador, tipo, campanha_propria, areas, publico_geral, idade_min, idade_max,
                abrangencia_nivel, abrangencia_valor, valor_min, valor_max, prazo_tipo, prazo_data::text as prazo_data,
                requisitos, documentos_exigidos, contrapartida_pct, link_fonte, campos_preenchidos
           from public.oportunidades where organizacao_id = $1 and id = $2`,
        [org, id],
      )
      return l ?? null
    },
    oportunidadesDaOrganizacao: (org) =>
      q(`select codigo, id, nome, financiador, tipo, campanha_propria, areas, publico_geral, idade_min, idade_max,
                abrangencia_nivel, abrangencia_valor, valor_min, valor_max, prazo_tipo, prazo_data::text as prazo_data,
                requisitos, documentos_exigidos, contrapartida_pct, link_fonte, campos_preenchidos
           from public.oportunidades where organizacao_id = $1 and duplicata_de is null`, [org]),
    async perfil(org) {
      const [l] = await q<never>('select * from public.perfil_osc where organizacao_id = $1', [org])
      return l ?? null
    },
    documentos: (org) => q('select chave, nome, situacao, valido_ate::text as valido_ate from public.documentos where organizacao_id = $1', [org]),
    atividades: (org, p) => q('select nome, descricao, valor from public.atividades_orcamento where organizacao_id = $1 and proposta_id = $2 order by ordem', [org, p]),
    evidencias: (org, p) =>
      q('select chave, escopo, atividade, descricao, obrigatorio, coletado, observacao from public.evidencias where organizacao_id = $1 and proposta_id = $2', [org, p]),
    async aplicar(m: AplicarMudanca) {
      estado.chamadasAplicar++
      const [r] = await q<{ id: string | null }>(
        'select public.aplicar_mudanca_status($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb) as id',
        [m.organizacaoId, m.propostaId, m.de, m.para, m.motivo, m.usuarioId, m.dataSubmissao, m.prazoPrestacaoContas, m.dataEntregaPrestacao, m.evidencias === null ? null : JSON.stringify(m.evidencias)],
      )
      return r?.id ?? null
    },
    async emailDeAviso(org, usuario) {
      const [r] = await q<{ email_resumo: string | null }>('select email_resumo from public.avisos_config where organizacao_id = $1 and usuario_id = $2', [org, usuario])
      return r?.email_resumo ?? null
    },
    async registrarEnvio(r: RegistroEnvio) {
      await q(
        `insert into public.envios (organizacao_id, chave, canal, status, tentativas, erro) values ($1,$2,$3,$4,$5,$6)
           on conflict (organizacao_id, chave, canal) do update set status = excluded.status, tentativas = excluded.tentativas, erro = excluded.erro`,
        [r.organizacaoId, r.chave, r.canal, r.status, r.tentativas, r.erro],
      )
    },
  }
}

export function bancoLembretesPgliteDe(db: PGlite, emails: Record<string, string> = {}): BancoLembretes {
  const q = async <T>(sql: string, params: unknown[] = []): Promise<T[]> => {
    await db.exec('set role service_role')
    try {
      return (await db.query<T>(sql, params)).rows
    } finally {
      await db.exec('reset role')
    }
  }
  return {
    organizacoes: async (somente) => (somente ? [somente] : (await q<{ id: string }>('select id from public.organizacoes order by nome')).map((o) => o.id)),
    async destinatario(org) {
      const [m] = await q<{ usuario_id: string }>('select usuario_id from public.membros where organizacao_id = $1 order by criado_em limit 1', [org])
      if (!m) return null
      const [c] = await q<{ telegram_chat_id: string | null; tipos_ligados: Record<string, unknown>; email_resumo: string | null }>(
        'select telegram_chat_id, tipos_ligados, email_resumo from public.avisos_config where organizacao_id = $1 and usuario_id = $2',
        [org, m.usuario_id],
      )
      return {
        usuarioId: m.usuario_id,
        telegramChatId: c?.telegram_chat_id == null ? null : Number(c.telegram_chat_id),
        tiposLigados: c?.tipos_ligados ?? {},
        emailAviso: c?.email_resumo ?? null,
      }
    },
    emailDoUsuario: async (u) => emails[u] ?? null,
    documentos: (org) => q('select chave, nome, valido_ate::text as valido_ate from public.documentos where organizacao_id = $1', [org]),
    oportunidades: (org) =>
      q(`select id, codigo, nome, prazo_data::text as prazo_data, acompanhando from public.oportunidades
          where organizacao_id = $1 and prazo_tipo = 'data' and duplicata_de is null`, [org]),
    propostas: (org) =>
      q(`select codigo, status, oportunidade_id, prazo_prestacao_contas::text as prazo_prestacao_contas,
                data_entrega_prestacao::text as data_entrega_prestacao from public.propostas where organizacao_id = $1`, [org]),
    enviosFeitos: (org) => q('select chave, canal, status, tentativas from public.envios where organizacao_id = $1', [org]),
    async reservarEnvio(org, chave, canal) {
      const [r] = await q<{ t: number | null }>('select public.reservar_envio($1, $2, $3) as t', [org, chave, canal])
      return r?.t ?? null
    },
    async concluirEnvio(org, chave, canal, r) {
      await q('update public.envios set status = $4, erro = $5 where organizacao_id = $1 and chave = $2 and canal = $3', [org, chave, canal, r.status, r.erro])
    },
  }
}

export function bancoTelegramPgliteDe(db: PGlite, emails: Record<string, string> = {}): BancoTelegram {
  const q = async <T>(sql: string, params: unknown[] = []): Promise<T[]> => {
    await db.exec('set role service_role')
    try {
      return (await db.query<T>(sql, params)).rows
    } finally {
      await db.exec('reset role')
    }
  }
  const vinculos = (l: { usuario_id: string; organizacao_id: string }[]) => l.map((x) => ({ usuarioId: x.usuario_id, organizacaoId: x.organizacao_id }))
  return {
    async criarCodigo(org, usuario, codigo) {
      const [r] = await q<{ e: Date }>('select public.criar_codigo_telegram($1, $2, $3) as e', [org, usuario, codigo])
      return new Date(r.e).toISOString()
    },
    async consumirCodigo(codigo, chat) {
      return vinculos(await q('select usuario_id, organizacao_id from public.consumir_codigo_telegram($1, $2)', [codigo, chat]))[0] ?? null
    },
    async desconectar(usuario, chat) {
      return vinculos(await q('select usuario_id, organizacao_id from public.desconectar_telegram($1, $2)', [usuario, chat]))
    },
    async emailDeAviso(org, usuario) {
      const [r] = await q<{ email_resumo: string | null }>('select email_resumo from public.avisos_config where organizacao_id = $1 and usuario_id = $2', [org, usuario])
      return r?.email_resumo ?? null
    },
    emailDoUsuario: async (u) => emails[u] ?? null,
    async registrarEnvio(r) {
      await q(
        `insert into public.envios (organizacao_id, chave, canal, status, tentativas, erro) values ($1,$2,$3,$4,$5,$6)
           on conflict (organizacao_id, chave, canal) do update set status = excluded.status, tentativas = excluded.tentativas, erro = excluded.erro`,
        [r.organizacaoId, r.chave, r.canal, r.status, r.tentativas, r.erro],
      )
    },
  }
}

export function bancoResumoPgliteDe(db: PGlite, emails: Record<string, string> = {}): BancoResumo {
  const base = bancoLembretesPgliteDe(db, emails)
  const q = async <T>(sql: string, params: unknown[] = []): Promise<T[]> => {
    await db.exec('set role service_role')
    try {
      return (await db.query<T>(sql, params)).rows
    } finally {
      await db.exec('reset role')
    }
  }
  return {
    organizacoes: base.organizacoes,
    destinatario: base.destinatario,
    emailDoUsuario: base.emailDoUsuario,
    reservarEnvio: base.reservarEnvio as BancoResumo['reservarEnvio'],
    concluirEnvio: base.concluirEnvio as BancoResumo['concluirEnvio'],
    async perfil(org) {
      const [l] = await q<never>('select * from public.perfil_osc where organizacao_id = $1', [org])
      return l ?? null
    },
    documentos: (org) => q('select chave, nome, situacao, valido_ate::text as valido_ate from public.documentos where organizacao_id = $1', [org]),
    oportunidades: (org) =>
      q(`select id, codigo, acompanhando, nome, financiador, tipo, campanha_propria, areas, publico_geral, idade_min, idade_max,
                abrangencia_nivel, abrangencia_valor, valor_min, valor_max, prazo_tipo, prazo_data::text as prazo_data,
                requisitos, documentos_exigidos, contrapartida_pct, link_fonte, campos_preenchidos
           from public.oportunidades where organizacao_id = $1 and duplicata_de is null`, [org]),
    propostas: (org) =>
      q(`select codigo, titulo, status, oportunidade_id, prazo_prestacao_contas::text as prazo_prestacao_contas,
                data_entrega_prestacao::text as data_entrega_prestacao from public.propostas where organizacao_id = $1`, [org]),
    mudancasDesde: (org, desde) =>
      q(`select p.codigo, h.de, h.para, h.criado_em::date::text as quando from public.historico_status h
           join public.propostas p on p.organizacao_id = h.organizacao_id and p.id = h.proposta_id
          where h.organizacao_id = $1 and h.criado_em >= $2::date order by h.criado_em`, [org, desde]),
  }
}

export function bancoRascunhoPgliteDe(db: PGlite): BancoRascunho {
  const base = bancoPgliteDe(db)
  const q = async <T>(sql: string, params: unknown[] = []): Promise<T[]> => {
    await db.exec('set role service_role')
    try {
      return (await db.query<T>(sql, params)).rows
    } finally {
      await db.exec('reset role')
    }
  }
  return {
    proposta: base.proposta,
    oportunidade: base.oportunidade,
    perfil: base.perfil,
    documentos: base.documentos,
    atividades: base.atividades,
    indicadores: (org) => q('select ano, programa, criancas_atendidas, frequencia_media_pct, melhora_desempenho_escolar_pct from public.indicadores_atendimento where organizacao_id = $1 order by ano', [org]),
    historico: (org) => q('select ano, projeto, financiador, valor_brl, resultado, criancas_atendidas from public.historico_projetos where organizacao_id = $1 order by ano', [org]),
    async criarOuObterProposta(org, oportunidadeId, titulo, usuarioId) {
      const [r] = await q<{ o_id: string; o_codigo: string; o_criada: boolean }>('select * from public.criar_proposta_para_rascunho($1, $2, $3, $4)', [org, oportunidadeId, titulo, usuarioId])
      return { id: r.o_id, codigo: r.o_codigo, criada: r.o_criada }
    },
    async reservarGeracaoIA(org, dia, limite) {
      const [r] = await q<{ ok: boolean }>('select public.reservar_geracao_ia($1, $2::date, $3) as ok', [org, dia, limite])
      return r.ok === true
    },
    async salvarRascunho(org, propostaId, rascunho, semIA) {
      const [r] = await q<{ ok: boolean }>('select public.salvar_rascunho($1, $2, $3::jsonb, $4) as ok', [org, propostaId, JSON.stringify(rascunho), semIA])
      return r.ok === true
    },
  }
}
