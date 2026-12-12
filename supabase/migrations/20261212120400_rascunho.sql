-- Capta Certo: apoio à Edge Function gerar-rascunho (RN-07). Só o servidor (service_role) executa.

-- Limite diário de gerações com IA por organização: a IA custa dinheiro e o limite protege o orçamento.
create table public.uso_ia (
  organizacao_id uuid not null references public.organizacoes (id) on delete cascade,
  dia date not null,
  geracoes integer not null default 0 check (geracoes >= 0),
  primary key (organizacao_id, dia)
);
alter table public.uso_ia enable row level security; -- sem policy: só o servidor
revoke all on public.uso_ia from anon, authenticated;

-- Reserva uma geração do dia. Devolve false quando o limite já foi atingido (a função então gera sem IA).
create function public.reservar_geracao_ia(p_organizacao uuid, p_dia date, p_limite integer) returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_geracoes integer;
begin
  insert into public.uso_ia as u (organizacao_id, dia, geracoes)
  values (p_organizacao, p_dia, 1)
  on conflict (organizacao_id, dia) do update set geracoes = u.geracoes + 1
   where u.geracoes < p_limite
  returning u.geracoes into v_geracoes;
  return v_geracoes is not null;
end;
$$;

-- Devolve a proposta ativa da oportunidade ou cria uma "Em preparação" (CA-27 e CA-28): nunca duas
-- propostas ativas para a mesma oportunidade. O lock por organização evita código repetido em chamadas simultâneas.
create function public.criar_proposta_para_rascunho(p_organizacao uuid, p_oportunidade uuid, p_titulo text, p_usuario uuid)
returns table (o_id uuid, o_codigo text, o_criada boolean)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
  v_codigo text;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_organizacao::text, 0));

  select p.id, p.codigo into v_id, v_codigo
    from public.propostas p
   where p.organizacao_id = p_organizacao
     and p.oportunidade_id = p_oportunidade
     and p.status not in ('Reprovada', 'Concluída', 'Arquivada');
  if v_id is not null then
    return query select v_id, v_codigo, false;
    return;
  end if;

  select 'P' || lpad((coalesce(max(substring(p.codigo from 2)::integer), 0) + 1)::text, 2, '0')
    into v_codigo
    from public.propostas p
   where p.organizacao_id = p_organizacao and p.codigo ~ '^P[0-9]+$';

  insert into public.propostas (organizacao_id, codigo, oportunidade_id, titulo, status)
  values (p_organizacao, v_codigo, p_oportunidade, left(p_titulo, 300), 'Em preparação')
  returning id into v_id;

  insert into public.historico_status (organizacao_id, proposta_id, de, para, motivo, usuario_id)
  values (p_organizacao, v_id, 'Ideia', 'Em preparação', 'Proposta criada ao gerar o rascunho', p_usuario);

  return query select v_id, v_codigo, true;
end;
$$;

-- Grava o rascunho e volta "Revisei o rascunho" para falso (texto novo ainda não foi revisado).
-- Só enquanto a proposta é editável (Ideia ou Em preparação); devolve false se o status mudou no meio tempo.
create function public.salvar_rascunho(p_organizacao uuid, p_proposta uuid, p_rascunho jsonb, p_sem_ia boolean) returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.propostas p
     set rascunho = p_rascunho, rascunho_sem_ia = p_sem_ia, rascunho_revisado = false
   where p.id = p_proposta
     and p.organizacao_id = p_organizacao
     and p.status in ('Ideia', 'Em preparação');
  return found;
end;
$$;

revoke all on function public.reservar_geracao_ia(uuid, date, integer) from public, anon, authenticated;
revoke all on function public.criar_proposta_para_rascunho(uuid, uuid, text, uuid) from public, anon, authenticated;
revoke all on function public.salvar_rascunho(uuid, uuid, jsonb, boolean) from public, anon, authenticated;
grant execute on function public.reservar_geracao_ia(uuid, date, integer) to service_role;
grant execute on function public.criar_proposta_para_rascunho(uuid, uuid, text, uuid) to service_role;
grant execute on function public.salvar_rascunho(uuid, uuid, jsonb, boolean) to service_role;
