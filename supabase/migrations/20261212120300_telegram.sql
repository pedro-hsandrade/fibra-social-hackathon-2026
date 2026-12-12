-- Capta Certo: vínculo com o Telegram (RN-11). Só o servidor (service_role) executa estas funções.

-- Cria um código novo e descarta os anteriores ainda não usados do mesmo usuário
-- (assim não se acumulam códigos válidos). Valido por 15 minutos.
create function public.criar_codigo_telegram(p_organizacao uuid, p_usuario uuid, p_codigo text)
returns timestamptz
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_expira timestamptz := now() + interval '15 minutes';
begin
  delete from public.telegram_codigos where usuario_id = p_usuario and usado_em is null;
  insert into public.telegram_codigos (codigo, usuario_id, organizacao_id, expira_em)
  values (p_codigo, p_usuario, p_organizacao, v_expira);
  return v_expira;
end;
$$;

-- Usa o código (uma vez só, antes de expirar) e liga o chat ao usuário, com data e hora do consentimento.
-- Devolve o usuário e a organização, ou nenhuma linha se o código for inválido, usado ou expirado.
-- Um chat só pode estar ligado a um usuário: se já estava em outro, o vínculo antigo é desfeito.
create function public.consumir_codigo_telegram(p_codigo text, p_chat bigint)
returns table (usuario_id uuid, organizacao_id uuid)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_usuario uuid;
  v_org uuid;
begin
  update public.telegram_codigos c
     set usado_em = now()
   where c.codigo = p_codigo and c.usado_em is null and c.expira_em > now()
  returning c.usuario_id, c.organizacao_id into v_usuario, v_org;
  if v_usuario is null then
    return;
  end if;

  update public.avisos_config a
     set telegram_chat_id = null, telegram_conectado_em = null
   where a.telegram_chat_id = p_chat and a.usuario_id <> v_usuario;

  insert into public.avisos_config as a (usuario_id, organizacao_id, telegram_chat_id, telegram_conectado_em)
  values (v_usuario, v_org, p_chat, now())
  on conflict on constraint avisos_config_pkey do update
     set telegram_chat_id = excluded.telegram_chat_id, telegram_conectado_em = excluded.telegram_conectado_em;

  return query select v_usuario, v_org;
end;
$$;

-- Desfaz o vínculo (retirada do consentimento), pelo chat (comando /parar) ou pelo usuário (botão no app).
-- Devolve quem estava conectado; vazio se não havia vínculo.
create function public.desconectar_telegram(p_usuario uuid, p_chat bigint)
returns table (usuario_id uuid, organizacao_id uuid)
language sql
security invoker
set search_path = ''
as $$
  update public.avisos_config a
     set telegram_chat_id = null, telegram_conectado_em = null
   where a.telegram_chat_id is not null
     and ((p_usuario is not null and a.usuario_id = p_usuario) or (p_chat is not null and a.telegram_chat_id = p_chat))
  returning a.usuario_id, a.organizacao_id;
$$;

revoke all on function public.criar_codigo_telegram(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.consumir_codigo_telegram(text, bigint) from public, anon, authenticated;
revoke all on function public.desconectar_telegram(uuid, bigint) from public, anon, authenticated;
grant execute on function public.criar_codigo_telegram(uuid, uuid, text) to service_role;
grant execute on function public.consumir_codigo_telegram(text, bigint) to service_role;
grant execute on function public.desconectar_telegram(uuid, bigint) to service_role;
