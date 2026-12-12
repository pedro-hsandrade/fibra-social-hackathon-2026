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
    enviar-resumo-semanal/ RN-11A: e-mail de segunda com resumo, ações, prazos, propostas e mudanças
    gerar-rascunho/   RN-07: rascunho da proposta com o Claude e plano B por modelo de texto
    conectar-telegram/ tela Avisos: gera o link com código único (15 min) ou desconecta
    telegram-webhook/ recebe o "Iniciar" e o /parar do bot (sem login: protegido por cabeçalho secreto)
```



## Segredos das funções (nunca no repositório)

```
supabase secrets set ORIGENS_PERMITIDAS="https://SEU-APP.vercel.app,http://localhost:5173"
supabase secrets set CRON_SECRET="<texto aleatório de 32+ caracteres>"
supabase secrets set TELEGRAM_BOT_TOKEN="<token do @BotFather>"
supabase secrets set RESEND_API_KEY="<chave do Resend>"
supabase secrets set TELEGRAM_WEBHOOK_SECRET="<texto aleatório de 32+ caracteres: letras, números, _ e ->"
supabase secrets set TELEGRAM_BOT_USERNAME="<nome do bot, sem @>"
supabase secrets set APP_URL="https://SEU-APP.vercel.app"
supabase secrets set EMAIL_REMETENTE="Capta Certo <onboarding@resend.dev>"
supabase secrets set ANTHROPIC_API_KEY="<chave da Anthropic>"   # sem ela o rascunho sai pelo modelo de texto
supabase secrets set MODELO_IA=claude-haiku-5-5                  # opcional; padrão Haiku 5.5. Outras opções: claude-sonnet-5-5, claude-opus-5-5
supabase secrets set LIMITE_GERACOES_DIA="30"                     # opcional: gerações com IA por organização por dia
supabase secrets set DATA_REFERENCIA="2026-12-12"   # só na demo; apague depois
```

`SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` já são injetadas pelo Supabase nas funções. A chave de servidor **nunca** vai para o front-end, para o GitHub nem para o chat.

## Publicar

```
supabase link --project-ref <ref do projeto>
supabase db push
supabase functions deploy mudar-status
supabase functions deploy gerar-rascunho
supabase functions deploy enviar-lembretes --no-verify-jwt
supabase functions deploy enviar-resumo-semanal --no-verify-jwt
supabase functions deploy conectar-telegram
supabase functions deploy telegram-webhook --no-verify-jwt
```

`--no-verify-jwt` só nas funções chamadas por quem não tem login (agendador e Telegram). Elas se protegem por segredo próprio e recusam o resto com 401.

## Registrar o webhook do bot

Rode no seu terminal, com o token e o segredo em variáveis de ambiente (não cole no chat nem salve em arquivo do repositório):

```
curl -sS "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/setWebhook" \
  --data-urlencode "url=https://<ref do projeto>.supabase.co/functions/v1/telegram-webhook" \
  --data-urlencode "secret_token=${TELEGRAM_WEBHOOK_SECRET}" \
  --data-urlencode 'allowed_updates=["message"]'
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

Resumo semanal, toda segunda às 8h de Recife (o mesmo segredo; um resumo por organização por dia, mesmo se rodar duas vezes):

```sql
select cron.schedule(
  'enviar-resumo-semanal',
  '0 11 * * 1',
  $$
  select net.http_post(
    url := 'https://<ref do projeto>.supabase.co/functions/v1/enviar-resumo-semanal',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')
    ),
    body := '{}'::jsonb
  );
  $$
);
```

Quem não tem o segredo nem o login de um usuário recebe 401.

Limitação do resumo: "documentos atualizados" e "rascunhos gerados" (RN-11A) ainda não aparecem em "O que mudou na semana", porque o banco não guarda quando isso aconteceu; hoje só entram as mudanças de status.

## Rascunho com o Claude (`gerar-rascunho`)

- **Modelo:** padrão `claude-haiku-5-5` (US$ 0,10 / 0,50 por milhão de tokens, 1M de contexto), esforço baixo, sem ferramentas (só devolve texto). Cada chamada tem cerca de 2,4 mil tokens, então o tamanho do contexto não pesa: o preço por token pesa. Para trocar, sem mexer no código: `supabase secrets set MODELO_IA=claude-sonnet-5-5` (US$ 2 / 10; ou `claude-opus-5-5`, US$ 4 / 20). Nome fora dessa lista volta ao padrão. Sonnet e Opus têm o recurso `fallbacks` (se um classificador de segurança recusar, a API tenta outro modelo); o Haiku não, e uma recusa nele faz a seção sair pelo modelo de texto.
- **O que passa pela IA:** carta, objetivos, público, justificativa, atividades e indicadores (6 chamadas em paralelo). Orçamento, cronograma e roteiro de evidências saem sempre do modelo de texto, porque são números e listas exatos.
- **Privacidade (RNF-09, CA-57):** a IA nunca recebe nome, cidade, CNPJ, e-mail, telefone, certidões, orçamento nem valores em R$ da OSC (nem financiador e valor de projetos anteriores). Nome e cidade viram `[NOME_OSC]`, `[CIDADE]` e `[UF]` e o servidor os recoloca no texto que volta. O edital, por ser público, vai inteiro. O texto livre que a usuária digita é limpo de nome da OSC, cidade, CNPJ, e-mail, telefone e valor em R$, mas **nome de pessoa digitado ali não é detectado**: a tela deve avisar. Código em `frontend/src/regras/privacidade-ia.ts`.
- **Interruptor "Usar IA":** coluna `perfil_osc.usar_ia` (migração `20261212120500_usar_ia.sql`, padrão ligado). Desligado, o rascunho sai só pelo modelo de texto, sem chamada externa e sem gastar o limite diário. A tela de perfil só precisa gravar essa coluna com o login da usuária (a RLS já limita à própria organização).
- **Barreiras (RN-07):** o texto da IA só vale se não trouxer número que não esteja nos dados e não tiver frase proibida; se falhar, aquela seção volta para o modelo de texto. O texto do edital vai dentro de `<dados>`, como dado e não como instrução.
- **Plano B:** sem chave, IA fora do ar, resposta lenta (55 s) ou limite diário atingido: rascunho por modelo de texto com o aviso "Rascunho gerado sem IA". Nenhum status muda.
- **Custo:** cada geração envia o pacote pseudonimizado e o edital ao Claude; o limite diário por organização (padrão 30) protege o orçamento. Cada requisição repete os dados nas seis chamadas, então o gasto real aparece no console da Anthropic: confira depois do primeiro teste.
- **Gerar de novo:** o rascunho inteiro substitui o anterior (a tela deve pedir confirmação); uma seção só (`secao`) preserva as edições das outras.
