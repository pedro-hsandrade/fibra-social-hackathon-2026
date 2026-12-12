-- Capta Certo: tabelas.
-- Todo registro pertence a uma organização (organizacao_id), para a OSC de hoje e outras no futuro (RNF-06).
-- Só dados sintéticos no hackathon. Nenhum dado individual de criança.

create table public.organizacoes (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  criado_em timestamptz not null default now()
);

-- Quem pertence a qual organização. No MVP: um usuário por organização (RN-13).
create table public.membros (
  usuario_id uuid primary key references auth.users (id) on delete cascade,
  organizacao_id uuid not null references public.organizacoes (id) on delete cascade,
  papel text not null default 'coordenacao' check (papel in ('coordenacao', 'colaborador')),
  criado_em timestamptz not null default now(),
  unique (usuario_id, organizacao_id)
);
create index membros_organizacao_idx on public.membros (organizacao_id);

create table public.perfil_osc (
  organizacao_id uuid primary key references public.organizacoes (id) on delete cascade,
  nome text not null check (char_length(nome) <= 300),
  natureza_juridica text,
  cidade text not null,
  uf text not null,
  regiao text not null,
  ano_fundacao integer not null,
  idade_min integer not null,
  idade_max integer not null,
  areas text[] not null default '{}',
  ods text[] not null default '{}',
  registro_cmdca boolean not null default false,
  orcamento_anual numeric(14, 2),
  capacidade_atendimento integer,
  equipe text,
  tempo_captacao text,
  check (idade_min <= idade_max)
);

-- chave: documento que as regras conhecem (federal, fgts, estadual, municipal, cmdca, balanco, relatorio).
create table public.documentos (
  id uuid primary key default gen_random_uuid(),
  organizacao_id uuid not null references public.organizacoes (id) on delete cascade,
  chave text check (chave in ('federal', 'fgts', 'estadual', 'municipal', 'cmdca', 'balanco', 'relatorio')),
  nome text not null check (char_length(nome) <= 300),
  emissor text,
  situacao text not null,
  valido_ate date
);
create index documentos_organizacao_idx on public.documentos (organizacao_id);

create table public.oportunidades (
  id uuid primary key default gen_random_uuid(),
  organizacao_id uuid not null references public.organizacoes (id) on delete cascade,
  codigo text not null check (char_length(codigo) <= 30), -- OP01, OP02...
  nome text not null check (char_length(nome) <= 300),
  financiador text,
  tipo text,
  campanha_propria boolean not null default false,
  areas text[] not null default '{}',
  publico_geral boolean not null default false,
  idade_min integer,
  idade_max integer,
  abrangencia_nivel text not null default 'nao_informada'
    check (abrangencia_nivel in ('municipio', 'estado', 'regiao', 'nacional', 'online', 'nao_informada')),
  abrangencia_valor text,
  valor_min numeric(14, 2),
  valor_max numeric(14, 2),
  prazo_tipo text not null default 'nao_informado' check (prazo_tipo in ('data', 'sempre_aberta', 'nao_informado')),
  prazo_data date,
  requisitos text not null default '' check (char_length(requisitos) <= 20000),
  documentos_exigidos text not null default '' check (char_length(documentos_exigidos) <= 20000),
  contrapartida_pct numeric(5, 2),
  link_fonte text check (link_fonte is null or link_fonte ~* '^https?://'),
  campos_preenchidos integer not null default 0,
  duplicata_de uuid, -- agrupada, nunca apagada
  acompanhando boolean not null default false,
  criado_em timestamptz not null default now(),
  unique (organizacao_id, codigo),
  unique (organizacao_id, id), -- permite as outras tabelas referenciarem (organizacao_id, id)
  check (prazo_tipo <> 'data' or prazo_data is not null),
  check (duplicata_de is null or duplicata_de <> id),
  foreign key (organizacao_id, duplicata_de) references public.oportunidades (organizacao_id, id)
    on delete set null (duplicata_de)
);
create index oportunidades_organizacao_idx on public.oportunidades (organizacao_id);

create table public.propostas (
  id uuid primary key default gen_random_uuid(),
  organizacao_id uuid not null references public.organizacoes (id) on delete cascade,
  codigo text not null check (char_length(codigo) <= 30), -- P01, P02...
  oportunidade_id uuid,
  titulo text not null check (char_length(titulo) <= 300),
  status text not null default 'Ideia'
    check (status in ('Ideia', 'Em preparação', 'Pronta para envio', 'Submetida',
                      'Aprovada - em execução', 'Reprovada', 'Concluída', 'Arquivada')),
  responsavel text,
  observacao text check (char_length(observacao) <= 5000),
  data_submissao date,
  resultado_previsto_em date,
  prazo_prestacao_contas date,
  data_entrega_prestacao date,
  rascunho jsonb not null default '{}'::jsonb check (pg_column_size(rascunho) <= 262144), -- seções do rascunho (RN-07)
  rascunho_sem_ia boolean not null default false,
  rascunho_revisado boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (organizacao_id, codigo),
  unique (organizacao_id, id),
  foreign key (organizacao_id, oportunidade_id) references public.oportunidades (organizacao_id, id)
    on delete set null (oportunidade_id)
);
create index propostas_organizacao_idx on public.propostas (organizacao_id);
-- Uma proposta ativa por oportunidade: gerar o rascunho de novo reaproveita a que já existe (RN-09).
create unique index propostas_ativa_por_oportunidade
  on public.propostas (organizacao_id, oportunidade_id)
  where oportunidade_id is not null and status not in ('Reprovada', 'Concluída', 'Arquivada');

-- Projetos enviados antes (reaproveitar conteúdo e aprender com o histórico).
create table public.historico_projetos (
  id uuid primary key default gen_random_uuid(),
  organizacao_id uuid not null references public.organizacoes (id) on delete cascade,
  ano integer not null check (ano between 1990 and 2100),
  projeto text not null check (char_length(projeto) <= 300),
  financiador text check (char_length(financiador) <= 300),
  valor_brl numeric(14, 2),
  resultado text check (char_length(resultado) <= 100),
  criancas_atendidas integer, -- número agregado; nunca dado individual
  observacao text check (char_length(observacao) <= 2000)
);
create index historico_projetos_organizacao_idx on public.historico_projetos (organizacao_id);

-- Indicadores de atendimento por programa. Vazio = "sem dado" (nunca zero) (RN-07).
create table public.indicadores_atendimento (
  id uuid primary key default gen_random_uuid(),
  organizacao_id uuid not null references public.organizacoes (id) on delete cascade,
  ano integer not null check (ano between 1990 and 2100),
  programa text not null check (char_length(programa) <= 300),
  criancas_atendidas integer,
  frequencia_media_pct numeric(5, 2),
  melhora_desempenho_escolar_pct numeric(5, 2)
);
create index indicadores_organizacao_idx on public.indicadores_atendimento (organizacao_id);

create table public.atividades_orcamento (
  id uuid primary key default gen_random_uuid(),
  organizacao_id uuid not null references public.organizacoes (id) on delete cascade,
  proposta_id uuid not null,
  ordem integer not null default 0,
  nome text not null check (char_length(nome) <= 300),
  descricao text not null default '' check (char_length(descricao) <= 5000),
  valor numeric(14, 2) not null check (valor > 0 and valor < 1000000000),
  foreign key (organizacao_id, proposta_id) references public.propostas (organizacao_id, id) on delete cascade
);
create index atividades_proposta_idx on public.atividades_orcamento (proposta_id);

-- Histórico de toda mudança de status: quem, quando, de, para e motivo (RN-09).
create table public.historico_status (
  id uuid primary key default gen_random_uuid(),
  organizacao_id uuid not null references public.organizacoes (id) on delete cascade,
  proposta_id uuid not null,
  de text not null,
  para text not null,
  motivo text check (char_length(motivo) <= 5000),
  usuario_id uuid references auth.users (id) on delete set null,
  criado_em timestamptz not null default now(),
  foreign key (organizacao_id, proposta_id) references public.propostas (organizacao_id, id) on delete cascade
);
create index historico_proposta_idx on public.historico_status (proposta_id);

-- Roteiro de evidências da prestação de contas (RN-10): lista de itens, sem upload.
create table public.evidencias (
  id uuid primary key default gen_random_uuid(),
  organizacao_id uuid not null references public.organizacoes (id) on delete cascade,
  proposta_id uuid not null,
  chave text not null check (char_length(chave) <= 100), -- id do item no checklist (ex.: atv1-fotos)
  escopo text not null check (escopo in ('atividade', 'geral')),
  atividade text check (char_length(atividade) <= 300),
  descricao text not null check (char_length(descricao) <= 1000),
  obrigatorio boolean not null default true,
  coletado boolean not null default false,
  observacao text not null default '' check (char_length(observacao) <= 5000),
  unique (proposta_id, chave),
  foreign key (organizacao_id, proposta_id) references public.propostas (organizacao_id, id) on delete cascade
);

-- Avisos (RN-11): vínculo com o Telegram e o que cada usuário quer receber.
create table public.avisos_config (
  usuario_id uuid primary key,
  organizacao_id uuid not null,
  telegram_chat_id bigint unique,
  telegram_conectado_em timestamptz, -- consentimento, com data e hora
  tipos_ligados jsonb not null default '{"inscricao": true, "documento": true, "prestacao": true}'::jsonb
    check (pg_column_size(tipos_ligados) <= 1024),
  email_resumo text check (email_resumo is null or (char_length(email_resumo) <= 254 and email_resumo ~ '^[^@\s]+@[^@\s]+$')),
  foreign key (usuario_id, organizacao_id) references public.membros (usuario_id, organizacao_id) on delete cascade
);

-- Código único e temporário (15 min) para conectar o Telegram. Só as funções do servidor mexem aqui.
create table public.telegram_codigos (
  codigo text primary key check (char_length(codigo) between 16 and 128),
  usuario_id uuid not null,
  organizacao_id uuid not null,
  expira_em timestamptz not null,
  usado_em timestamptz,
  foreign key (usuario_id, organizacao_id) references public.membros (usuario_id, organizacao_id) on delete cascade
);

-- Envios feitos (lembretes e e-mails). A restrição unique impede envio duplicado:
-- o mesmo item, limiar e canal nunca recebe dois envios (RN-11).
create table public.envios (
  id uuid primary key default gen_random_uuid(),
  organizacao_id uuid not null references public.organizacoes (id) on delete cascade,
  chave text not null check (char_length(chave) <= 200), -- ex.: prestacao:P03:30
  canal text not null check (canal in ('telegram', 'email')),
  status text not null default 'enviado' check (status in ('enviado', 'falhou')),
  tentativas integer not null default 1,
  erro text check (char_length(erro) <= 2000),
  criado_em timestamptz not null default now(),
  unique (organizacao_id, chave, canal)
);

create function public.definir_atualizado_em() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

create trigger propostas_atualizado_em
  before update on public.propostas
  for each row execute function public.definir_atualizado_em();
