# Supabase — Capta Certo

Back-end do app: banco (PostgreSQL com RLS), login (Auth) e Edge Functions. Tudo aqui é versionado, **menos segredos**.

```
supabase/
  config.jsonc        configuração do Auth (cadastro público desligado, senha forte, confirmação por e-mail)
  migrations/         tabelas, RLS e funções do servidor (rodam em ordem pelo nome)
  functions/
    _shared/          núcleo de cada função (testado no Vitest) e utilitários
    mudar-status/     RN-09: valida a transição, grava histórico, cria evidências, e-mail de formalização
    enviar-lembretes/ RN-11: verificação diária, Telegram + reserva por e-mail, sem duplicar
```

Ainda a fazer: `gerar-rascunho` (depende do provedor de IA), `enviar-resumo-semanal`, `telegram-webhook`.

## Segredos das funções (nunca no repositório)

```
supabase secrets set ORIGENS_PERMITIDAS="https://SEU-APP.vercel.app,http://localhost:5173"
supabase secrets set CRON_SECRET="<texto aleatório de 32+ caracteres>"
supabase secrets set TELEGRAM_BOT_TOKEN="<token do @BotFather>"
supabase secrets set RESEND_API_KEY="<chave do Resend>"
supabase secrets set EMAIL_REMETENTE="Capta Certo <onboarding@resend.dev>"
supabase secrets set DATA_REFERENCIA="2026-12-12"   # só na demo; apague depois
```

`SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` já são injetadas pelo Supabase nas funções. A chave de servidor **nunca** vai para o front-end, para o GitHub nem para o chat.

## Publicar

```
supabase link --project-ref <ref do projeto>
supabase db push
supabase functions deploy mudar-status
supabase functions deploy enviar-lembretes
```

## Agendar a verificação diária (8h de Recife = 11h UTC)

Rode no SQL Editor do painel, depois de guardar o segredo no Vault (substitua os valores; **não** salve este SQL com o segredo preenchido):

```sql
create extension if not exists pg_cron;
create extension if not exists pg_net;

select vault.create_secret('<o mesmo valor de CRON_SECRET>', 'cron_secret');

select cron.schedule(
  'enviar-lembretes-diario',
  '0 11 * * *',
  $$
  select net.http_post(
    url := 'https://<ref do projeto>.supabase.co/functions/v1/enviar-lembretes',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')
    ),
    body := '{}'::jsonb
  );
  $$
);
```

Como a função recebe o segredo por cabeçalho próprio, ela pode ser publicada com a verificação de JWT desligada para essa rota
(`supabase functions deploy enviar-lembretes --no-verify-jwt`): quem não tem o segredo nem o login de um usuário recebe 401.
