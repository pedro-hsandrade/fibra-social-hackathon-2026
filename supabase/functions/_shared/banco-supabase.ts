// Adaptador do BancoMudarStatus para o Supabase. Usa o cliente com a chave de servidor (service_role),
// que ignora o RLS: por isso TODA consulta aqui filtra por organizacao_id, vindo da sessão verificada.
// Este arquivo só roda no Deno (importa "npm:"), então o Vitest não o carrega.

import type { SupabaseClient } from 'npm:@supabase/supabase-js@2.120.0'
import type {
  AplicarMudanca,
  BancoMudarStatus,
  LinhaProposta,
  RegistroEnvio,
} from './mudar-status.ts'
import type { BancoRascunho } from './gerar-rascunho.ts'
import type { LinhaHistorico, LinhaIndicador } from './linhas.ts'
import type { BancoResumo, LinhaOportunidadeResumo, MudancaDaSemana, PropostaResumo } from './resumo-semanal.ts'
import type { BancoTelegram } from './telegram-webhook.ts'
import type { BancoLembretes } from './enviar-lembretes.ts'
import type { LinhaAtividade, LinhaDocumento, LinhaEvidencia, LinhaOportunidade, LinhaPerfil } from './linhas.ts'

// Só o código do erro vai para o log; a mensagem do banco pode trazer dados.
function falha(contexto: string, erro: { code?: string } | null): never {
  throw new Error(`banco(${contexto}): ${erro?.code ?? 'erro'}`)
}

export function criarBancoMudarStatus(db: SupabaseClient): BancoMudarStatus {
  return {
    async proposta(org, id) {
      const { data, error } = await db
        .from('propostas')
        .select('id, codigo, titulo, status, oportunidade_id, rascunho, rascunho_revisado, data_submissao, prazo_prestacao_contas, data_entrega_prestacao')
        .eq('organizacao_id', org)
        .eq('id', id)
        .maybeSingle()
      if (error) falha('proposta', error)
      return data as LinhaProposta | null
    },
    async oportunidade(org, id) {
      const { data, error } = await db
        .from('oportunidades')
        .select('id, nome, financiador, tipo, campanha_propria, areas, publico_geral, idade_min, idade_max, abrangencia_nivel, abrangencia_valor, valor_min, valor_max, prazo_tipo, prazo_data, requisitos, documentos_exigidos, contrapartida_pct, link_fonte, campos_preenchidos')
        .eq('organizacao_id', org)
        .eq('id', id)
        .maybeSingle()
      if (error) falha('oportunidade', error)
      return data as LinhaOportunidade | null
    },
    // CA-38: todas as oportunidades da organização (sem as duplicatas), com o código OPxx.
    async oportunidadesDaOrganizacao(org) {
      const { data, error } = await db
        .from('oportunidades')
        .select('codigo, id, nome, financiador, tipo, campanha_propria, areas, publico_geral, idade_min, idade_max, abrangencia_nivel, abrangencia_valor, valor_min, valor_max, prazo_tipo, prazo_data, requisitos, documentos_exigidos, contrapartida_pct, link_fonte, campos_preenchidos')
        .eq('organizacao_id', org)
        .is('duplicata_de', null)
      if (error) falha('oportunidades', error)
      return (data ?? []) as unknown as (LinhaOportunidade & { codigo: string })[]
    },
    async perfil(org) {
      const { data, error } = await db
        .from('perfil_osc')
        .select('nome, natureza_juridica, publico_descricao, cidade, uf, regiao, ano_fundacao, idade_min, idade_max, areas, ods, registro_cmdca, orcamento_anual, capacidade_atendimento, usar_ia')
        .eq('organizacao_id', org)
        .maybeSingle()
      if (error) falha('perfil', error)
      return data as LinhaPerfil | null
    },
    async documentos(org) {
      const { data, error } = await db.from('documentos').select('chave, nome, situacao, valido_ate').eq('organizacao_id', org)
      if (error) falha('documentos', error)
      return (data ?? []) as LinhaDocumento[]
    },
    async atividades(org, propostaId) {
      const { data, error } = await db
        .from('atividades_orcamento')
        .select('nome, descricao, valor')
        .eq('organizacao_id', org)
        .eq('proposta_id', propostaId)
        .order('ordem')
      if (error) falha('atividades', error)
      return (data ?? []) as LinhaAtividade[]
    },
    async evidencias(org, propostaId) {
      const { data, error } = await db
        .from('evidencias')
        .select('chave, escopo, atividade, descricao, obrigatorio, coletado, observacao')
        .eq('organizacao_id', org)
        .eq('proposta_id', propostaId)
      if (error) falha('evidencias', error)
      return (data ?? []) as LinhaEvidencia[]
    },
    async aplicar(m: AplicarMudanca) {
      const { data, error } = await db.rpc('aplicar_mudanca_status', {
        p_organizacao: m.organizacaoId,
        p_proposta: m.propostaId,
        p_de: m.de,
        p_para: m.para,
        p_motivo: m.motivo,
        p_usuario: m.usuarioId,
        p_data_submissao: m.dataSubmissao,
        p_prazo_prestacao: m.prazoPrestacaoContas,
        p_data_entrega: m.dataEntregaPrestacao,
        p_evidencias: m.evidencias,
      })
      if (error) falha('aplicar', error)
      return (data as string | null) ?? null
    },
    async emailDeAviso(org, usuarioId) {
      const { data, error } = await db
        .from('avisos_config')
        .select('email_resumo')
        .eq('organizacao_id', org)
        .eq('usuario_id', usuarioId)
        .maybeSingle()
      if (error) falha('emailDeAviso', error)
      return (data as { email_resumo: string | null } | null)?.email_resumo ?? null
    },
    async registrarEnvio(r: RegistroEnvio) {
      const { error } = await db.from('envios').upsert(
        { organizacao_id: r.organizacaoId, chave: r.chave, canal: r.canal, status: r.status, tentativas: r.tentativas, erro: r.erro },
        { onConflict: 'organizacao_id,chave,canal' },
      )
      if (error) falha('registrarEnvio', error)
    },
  }
}

// Quem é o dono do token e de qual organização. O token é verificado pelo servidor de autenticação
// do Supabase (assinatura, validade e usuário ainda existente), nunca decodificado "na mão".
export function criarAutenticador(db: SupabaseClient) {
  return async (token: string) => {
    const { data, error } = await db.auth.getUser(token)
    if (error || !data.user) return null
    const { data: membro, error: erroMembro } = await db
      .from('membros')
      .select('organizacao_id')
      .eq('usuario_id', data.user.id)
      .maybeSingle()
    if (erroMembro) falha('membro', erroMembro)
    return {
      usuarioId: data.user.id,
      email: data.user.email ?? null,
      organizacaoId: (membro as { organizacao_id: string } | null)?.organizacao_id ?? null,
    }
  }
}

export function criarBancoLembretes(db: SupabaseClient): BancoLembretes {
  return {
    async organizacoes(somente) {
      if (somente) return [somente]
      const { data, error } = await db.from('organizacoes').select('id')
      if (error) falha('organizacoes', error)
      return ((data ?? []) as { id: string }[]).map((o) => o.id)
    },
    async destinatario(org) {
      // MVP: um usuário por organização (RN-13). O mais antigo é o destinatário.
      const { data: membro, error } = await db
        .from('membros')
        .select('usuario_id')
        .eq('organizacao_id', org)
        .order('criado_em')
        .limit(1)
        .maybeSingle()
      if (error) falha('membro', error)
      if (!membro) return null
      const usuarioId = (membro as { usuario_id: string }).usuario_id
      const { data: cfg, error: erroCfg } = await db
        .from('avisos_config')
        .select('telegram_chat_id, tipos_ligados, email_resumo')
        .eq('organizacao_id', org)
        .eq('usuario_id', usuarioId)
        .maybeSingle()
      if (erroCfg) falha('avisos_config', erroCfg)
      const c = cfg as { telegram_chat_id: number | null; tipos_ligados: Record<string, unknown>; email_resumo: string | null } | null
      return {
        usuarioId,
        telegramChatId: c?.telegram_chat_id ?? null,
        tiposLigados: c?.tipos_ligados ?? {},
        emailAviso: c?.email_resumo ?? null,
      }
    },
    async emailDoUsuario(usuarioId) {
      const { data, error } = await db.auth.admin.getUserById(usuarioId)
      if (error) return null
      return data.user?.email ?? null
    },
    async documentos(org) {
      const { data, error } = await db.from('documentos').select('chave, nome, valido_ate').eq('organizacao_id', org)
      if (error) falha('documentos', error)
      return (data ?? []) as Awaited<ReturnType<BancoLembretes['documentos']>>
    },
    async oportunidades(org) {
      const { data, error } = await db
        .from('oportunidades')
        .select('id, codigo, nome, prazo_data, acompanhando')
        .eq('organizacao_id', org)
        .eq('prazo_tipo', 'data')
        .is('duplicata_de', null)
      if (error) falha('oportunidades', error)
      return (data ?? []) as Awaited<ReturnType<BancoLembretes['oportunidades']>>
    },
    async propostas(org) {
      const { data, error } = await db
        .from('propostas')
        .select('codigo, status, oportunidade_id, prazo_prestacao_contas, data_entrega_prestacao')
        .eq('organizacao_id', org)
      if (error) falha('propostas', error)
      return (data ?? []) as Awaited<ReturnType<BancoLembretes['propostas']>>
    },
    async enviosFeitos(org) {
      const { data, error } = await db.from('envios').select('chave, canal, status, tentativas').eq('organizacao_id', org)
      if (error) falha('envios', error)
      return (data ?? []) as Awaited<ReturnType<BancoLembretes['enviosFeitos']>>
    },
    async reservarEnvio(org, chave, canal) {
      const { data, error } = await db.rpc('reservar_envio', { p_organizacao: org, p_chave: chave, p_canal: canal })
      if (error) falha('reservarEnvio', error)
      return (data as number | null) ?? null
    },
    async concluirEnvio(org, chave, canal, r) {
      const { error } = await db
        .from('envios')
        .update({ status: r.status, erro: r.erro })
        .eq('organizacao_id', org)
        .eq('chave', chave)
        .eq('canal', canal)
      if (error) falha('concluirEnvio', error)
    },
  }
}

export function criarBancoTelegram(db: SupabaseClient): BancoTelegram {
  const vinculos = (data: unknown) =>
    ((data ?? []) as { usuario_id: string; organizacao_id: string }[]).map((l) => ({ usuarioId: l.usuario_id, organizacaoId: l.organizacao_id }))
  return {
    async criarCodigo(org, usuario, codigo) {
      const { data, error } = await db.rpc('criar_codigo_telegram', { p_organizacao: org, p_usuario: usuario, p_codigo: codigo })
      if (error) falha('criarCodigo', error)
      return data as string
    },
    async consumirCodigo(codigo, chatId) {
      const { data, error } = await db.rpc('consumir_codigo_telegram', { p_codigo: codigo, p_chat: chatId })
      if (error) falha('consumirCodigo', error)
      return vinculos(data)[0] ?? null
    },
    async desconectar(usuario, chatId) {
      const { data, error } = await db.rpc('desconectar_telegram', { p_usuario: usuario, p_chat: chatId })
      if (error) falha('desconectar', error)
      return vinculos(data)
    },
    async emailDeAviso(org, usuario) {
      const { data, error } = await db.from('avisos_config').select('email_resumo').eq('organizacao_id', org).eq('usuario_id', usuario).maybeSingle()
      if (error) falha('emailDeAviso', error)
      return (data as { email_resumo: string | null } | null)?.email_resumo ?? null
    },
    async emailDoUsuario(usuario) {
      const { data, error } = await db.auth.admin.getUserById(usuario)
      return error ? null : (data.user?.email ?? null)
    },
    async registrarEnvio(r) {
      const { error } = await db.from('envios').upsert(
        { organizacao_id: r.organizacaoId, chave: r.chave, canal: r.canal, status: r.status, tentativas: r.tentativas, erro: r.erro },
        { onConflict: 'organizacao_id,chave,canal' },
      )
      if (error) falha('registrarEnvio', error)
    },
  }
}

export function criarBancoResumo(db: SupabaseClient): BancoResumo {
  const base = criarBancoLembretes(db)
  const mudanca = criarBancoMudarStatus(db)
  return {
    organizacoes: base.organizacoes,
    destinatario: base.destinatario,
    emailDoUsuario: base.emailDoUsuario,
    reservarEnvio: base.reservarEnvio,
    concluirEnvio: base.concluirEnvio,
    perfil: mudanca.perfil,
    documentos: mudanca.documentos,
    async oportunidades(org) {
      const { data, error } = await db
        .from('oportunidades')
        .select('id, codigo, acompanhando, nome, financiador, tipo, campanha_propria, areas, publico_geral, idade_min, idade_max, abrangencia_nivel, abrangencia_valor, valor_min, valor_max, prazo_tipo, prazo_data, requisitos, documentos_exigidos, contrapartida_pct, link_fonte, campos_preenchidos')
        .eq('organizacao_id', org)
        .is('duplicata_de', null)
      if (error) falha('oportunidades', error)
      return (data ?? []) as LinhaOportunidadeResumo[]
    },
    async propostas(org) {
      const { data, error } = await db
        .from('propostas')
        .select('codigo, titulo, status, oportunidade_id, prazo_prestacao_contas, data_entrega_prestacao')
        .eq('organizacao_id', org)
      if (error) falha('propostas', error)
      return (data ?? []) as PropostaResumo[]
    },
    async mudancasDesde(org, desde) {
      // Duas consultas simples (em vez de embutir a tabela) para não depender da relação composta no PostgREST.
      const [{ data: hist, error }, { data: props, error: erroProps }] = await Promise.all([
        db.from('historico_status').select('proposta_id, de, para, criado_em').eq('organizacao_id', org).gte('criado_em', desde).order('criado_em'),
        db.from('propostas').select('id, codigo').eq('organizacao_id', org),
      ])
      if (error) falha('mudancas', error)
      if (erroProps) falha('mudancas', erroProps)
      const codigos = new Map(((props ?? []) as { id: string; codigo: string }[]).map((p) => [p.id, p.codigo]))
      return ((hist ?? []) as { proposta_id: string; de: string; para: string; criado_em: string }[]).map(
        (m): MudancaDaSemana => ({ codigo: codigos.get(m.proposta_id) ?? '—', de: m.de, para: m.para, quando: m.criado_em.slice(0, 10) }),
      )
    },
  }
}

export function criarBancoRascunho(db: SupabaseClient): BancoRascunho {
  const base = criarBancoMudarStatus(db)
  return {
    proposta: base.proposta,
    oportunidade: base.oportunidade,
    perfil: base.perfil,
    documentos: base.documentos,
    atividades: base.atividades,
    async indicadores(org) {
      const { data, error } = await db
        .from('indicadores_atendimento')
        .select('ano, programa, criancas_atendidas, frequencia_media_pct, melhora_desempenho_escolar_pct')
        .eq('organizacao_id', org)
        .order('ano')
      if (error) falha('indicadores', error)
      return (data ?? []) as LinhaIndicador[]
    },
    async historico(org) {
      const { data, error } = await db
        .from('historico_projetos')
        .select('ano, projeto, financiador, valor_brl, resultado, criancas_atendidas')
        .eq('organizacao_id', org)
        .order('ano')
      if (error) falha('historico', error)
      return (data ?? []) as LinhaHistorico[]
    },
    async criarOuObterProposta(org, oportunidadeId, titulo, usuarioId) {
      const { data, error } = await db.rpc('criar_proposta_para_rascunho', {
        p_organizacao: org,
        p_oportunidade: oportunidadeId,
        p_titulo: titulo,
        p_usuario: usuarioId,
      })
      if (error) falha('criarOuObterProposta', error)
      const l = ((data ?? []) as { o_id: string; o_codigo: string; o_criada: boolean }[])[0]
      if (!l) throw new Error('banco(criarOuObterProposta): sem retorno')
      return { id: l.o_id, codigo: l.o_codigo, criada: l.o_criada }
    },
    async reservarGeracaoIA(org, dia, limite) {
      const { data, error } = await db.rpc('reservar_geracao_ia', { p_organizacao: org, p_dia: dia, p_limite: limite })
      if (error) falha('reservarGeracaoIA', error)
      return data === true
    },
    async salvarRascunho(org, propostaId, rascunho, semIA) {
      const { data, error } = await db.rpc('salvar_rascunho', { p_organizacao: org, p_proposta: propostaId, p_rascunho: rascunho, p_sem_ia: semIA })
      if (error) falha('salvarRascunho', error)
      return data === true
    },
  }
}
