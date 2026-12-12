-- Capta Certo: funções que só o servidor (service_role) pode chamar.

-- O rascunho cita o público atendido; o perfil precisa guardar essa descrição.
alter table public.perfil_osc
  add column publico_descricao text check (publico_descricao is null or char_length(publico_descricao) <= 2000);
grant update (publico_descricao) on public.perfil_osc to authenticated;

-- Aplica uma mudança de status de forma atômica (RN-09): atualiza a proposta, grava o histórico e
-- cria o roteiro de evidências, tudo ou nada. A regra de negócio (quem pode ir para onde) já foi
-- validada pela Edge Function mudar-status; aqui garantimos a consistência:
--   * a proposta precisa ser da organização informada e estar ainda no status "de" (se alguém
--     mudou no meio tempo, devolve null e nada é gravado);
--   * o histórico e as evidências entram na mesma transação.
-- Devolve o id do registro do histórico, ou null em caso de conflito.
create function public.aplicar_mudanca_status(
  p_organizacao uuid,
  p_proposta uuid,
  p_de text,
  p_para text,
  p_motivo text,
  p_usuario uuid,
  p_data_submissao date,
  p_prazo_prestacao date,
  p_data_entrega date,
  p_evidencias jsonb
) returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_historico uuid;
begin
  update public.propostas
     set status = p_para,
         data_submissao = coalesce(p_data_submissao, data_submissao),
         prazo_prestacao_contas = coalesce(p_prazo_prestacao, prazo_prestacao_contas),
         data_entrega_prestacao = coalesce(p_data_entrega, data_entrega_prestacao)
   where id = p_proposta
     and organizacao_id = p_organizacao
     and status = p_de;
  if not found then
    return null;
  end if;

  insert into public.historico_status (organizacao_id, proposta_id, de, para, motivo, usuario_id)
  values (p_organizacao, p_proposta, p_de, p_para, nullif(btrim(coalesce(p_motivo, '')), ''), p_usuario)
  returning id into v_historico;

  if p_evidencias is not null and jsonb_typeof(p_evidencias) = 'array' then
    insert into public.evidencias (organizacao_id, proposta_id, chave, escopo, atividade, descricao, obrigatorio)
    select p_organizacao, p_proposta, e.chave, e.escopo, e.atividade, e.descricao, coalesce(e.obrigatorio, true)
      from jsonb_to_recordset(p_evidencias)
        as e(chave text, escopo text, atividade text, descricao text, obrigatorio boolean)
    on conflict (proposta_id, chave) do nothing;
  end if;

  return v_historico;
end;
$$;

-- Só o servidor chama: usuário logado e anônimo não executam, nem pela API.
revoke all on function public.aplicar_mudanca_status(uuid, uuid, text, text, text, uuid, date, date, date, jsonb)
  from public, anon, authenticated;
grant execute on function public.aplicar_mudanca_status(uuid, uuid, text, text, text, uuid, date, date, date, jsonb)
  to service_role;

-- Quando a última tentativa começou: permite distinguir "falhou" de "ainda em andamento".
alter table public.envios add column tentado_em timestamptz not null default now();

-- Reserva um envio (RN-11): garante que o mesmo item + limiar + canal nunca recebe dois envios, mesmo
-- se duas verificações rodarem ao mesmo tempo. Devolve o número da tentativa (1 a 3) ou null quando
-- o envio já foi feito, está em andamento em outra execução ou as 3 tentativas se esgotaram.
-- Quem reserva conclui com "update envios" (enviado ou falhou). Se a função cair no meio, a reserva
-- "em andamento" vira retomável depois de 10 minutos, e a próxima verificação tenta de novo.
create function public.reservar_envio(p_organizacao uuid, p_chave text, p_canal text) returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_tentativa integer;
begin
  insert into public.envios as e (organizacao_id, chave, canal, status, tentativas, erro)
  values (p_organizacao, p_chave, p_canal, 'falhou', 1, 'em andamento')
  on conflict (organizacao_id, chave, canal) do update
     set tentativas = e.tentativas + 1, erro = 'em andamento', tentado_em = now()
   where e.status = 'falhou'
     and e.tentativas < 3
     and (e.erro is distinct from 'em andamento' or e.tentado_em < now() - interval '10 minutes')
  returning e.tentativas into v_tentativa;
  return v_tentativa;
end;
$$;

revoke all on function public.reservar_envio(uuid, text, text) from public, anon, authenticated;
grant execute on function public.reservar_envio(uuid, text, text) to service_role;
