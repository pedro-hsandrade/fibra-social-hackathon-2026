-- Capta Certo: acesso. Sem login, nada é lido nem gravado, e isso vale no banco (RN-13, RNF-05).
--
-- No Supabase, tabelas novas em "public" ficam acessíveis ao anon e ao authenticated por padrão.
-- Por isso: primeiro revogamos tudo, depois concedemos só o necessário.
-- Atenção: tabela criada depois destas migrações precisa de RLS, policies e grants próprios.

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;

-- E o que for criado DEPOIS destas migrações também nasce fechado (sem acesso para anon e authenticated).
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from public, anon, authenticated;

-- Organização do usuário logado. security definer para a policy não depender de ler "membros".
create function public.minha_organizacao() returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select organizacao_id from public.membros where usuario_id = auth.uid()
$$;
revoke all on function public.minha_organizacao() from public, anon;
grant execute on function public.minha_organizacao() to authenticated;

alter table public.organizacoes enable row level security;
alter table public.membros enable row level security;
alter table public.perfil_osc enable row level security;
alter table public.documentos enable row level security;
alter table public.oportunidades enable row level security;
alter table public.propostas enable row level security;
alter table public.historico_projetos enable row level security;
alter table public.indicadores_atendimento enable row level security;
alter table public.atividades_orcamento enable row level security;
alter table public.historico_status enable row level security;
alter table public.evidencias enable row level security;
alter table public.avisos_config enable row level security;
alter table public.telegram_codigos enable row level security; -- sem policy: só o servidor (service_role)
alter table public.envios enable row level security; -- sem policy: só o servidor (service_role)

-- Leitura do que é meu.
create policy organizacoes_leitura on public.organizacoes
  for select to authenticated using (id = public.minha_organizacao());
create policy membros_leitura on public.membros
  for select to authenticated using (usuario_id = (select auth.uid()));
grant select on public.organizacoes, public.membros to authenticated;

-- Dados da organização: o usuário só vê e só grava os da própria OSC.
create policy perfil_osc_acesso on public.perfil_osc
  for all to authenticated
  using (organizacao_id = public.minha_organizacao())
  with check (organizacao_id = public.minha_organizacao());
grant select, insert, update on public.perfil_osc to authenticated;

create policy documentos_acesso on public.documentos
  for all to authenticated
  using (organizacao_id = public.minha_organizacao())
  with check (organizacao_id = public.minha_organizacao());
grant select, insert, update, delete on public.documentos to authenticated;

create policy oportunidades_acesso on public.oportunidades
  for all to authenticated
  using (organizacao_id = public.minha_organizacao())
  with check (organizacao_id = public.minha_organizacao());
grant select, insert, update, delete on public.oportunidades to authenticated;

-- Propostas: o status e as datas formais só mudam pela função mudar-status (service_role),
-- que valida as regras da RN-09. Aqui o usuário só edita os dados comuns e o rascunho.
create policy propostas_acesso on public.propostas
  for all to authenticated
  using (organizacao_id = public.minha_organizacao())
  with check (organizacao_id = public.minha_organizacao());
grant select on public.propostas to authenticated;
grant insert (organizacao_id, codigo, oportunidade_id, titulo, responsavel, observacao)
  on public.propostas to authenticated;
grant update (oportunidade_id, titulo, responsavel, observacao, resultado_previsto_em,
              rascunho, rascunho_sem_ia, rascunho_revisado)
  on public.propostas to authenticated;

create policy atividades_acesso on public.atividades_orcamento
  for all to authenticated
  using (organizacao_id = public.minha_organizacao())
  with check (organizacao_id = public.minha_organizacao());
grant select, insert, update, delete on public.atividades_orcamento to authenticated;

-- Histórico: só leitura. Quem grava é a função mudar-status.
create policy historico_leitura on public.historico_status
  for select to authenticated using (organizacao_id = public.minha_organizacao());
grant select on public.historico_status to authenticated;

-- Evidências: o checklist é criado pelo servidor; o usuário marca como coletado e anota.
create policy evidencias_acesso on public.evidencias
  for all to authenticated
  using (organizacao_id = public.minha_organizacao())
  with check (organizacao_id = public.minha_organizacao());
grant select on public.evidencias to authenticated;
grant update (coletado, observacao) on public.evidencias to authenticated;

-- Avisos: o usuário vê o próprio vínculo e escolhe os tipos de lembrete.
-- O vínculo com o Telegram (chat e consentimento) só o servidor grava, a partir do bot.
create policy avisos_acesso on public.avisos_config
  for all to authenticated
  using (usuario_id = (select auth.uid()))
  with check (usuario_id = (select auth.uid()));
grant select on public.avisos_config to authenticated;
grant update (tipos_ligados, email_resumo) on public.avisos_config to authenticated;

-- Histórico de projetos e indicadores: insumos do rascunho, editáveis pela própria OSC.
create policy historico_projetos_acesso on public.historico_projetos
  for all to authenticated
  using (organizacao_id = public.minha_organizacao())
  with check (organizacao_id = public.minha_organizacao());
grant select, insert, update, delete on public.historico_projetos to authenticated;

create policy indicadores_acesso on public.indicadores_atendimento
  for all to authenticated
  using (organizacao_id = public.minha_organizacao())
  with check (organizacao_id = public.minha_organizacao());
grant select, insert, update, delete on public.indicadores_atendimento to authenticated;
