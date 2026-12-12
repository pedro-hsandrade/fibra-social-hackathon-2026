# Segurança — Capta Certo

> Só dados sintéticos no hackathon. Este documento diz o que já está garantido no código e o que **precisa ser configurado** no Supabase, na Vercel e no GitHub, porque isso não vive no repositório.

## 1. O que protegemos e de quem
| Ativo | Risco | Defesa principal |
|---|---|---|
| Dados da OSC (perfil, propostas, rascunhos) | Outra OSC ou visitante lê ou altera | Login obrigatório + RLS por `organizacao_id` no banco |
| Status e histórico das propostas | Alguém pula etapas ou apaga rastro | Só a função `mudar-status` (service_role) altera; o usuário só lê o histórico |
| Chaves (IA, e-mail, Telegram, service_role) | Vazar no navegador ou no GitHub | Ficam só nos segredos do servidor; nunca em `VITE_*` nem no repositório |
| Lembretes e e-mails | Envio duplicado ou disparo por terceiros | `unique (organizacao, chave, canal)` no banco; funções protegidas por segredo |
| Rascunho gerado por IA | Texto do edital manipula a IA (*prompt injection*) | Texto de edital e resposta da IA são tratados como dado, nunca como instrução (spec, seção 8) |
| Dados de crianças | Exposição | Não existem: só números agregados, e a carga é testada para isso |

## 2. Já garantido no código (com teste)
Verificado em `frontend/src/banco/` num Postgres em memória (PGlite):
- Sem login (`anon`), nenhuma tabela pode ser lida ou gravada.
- Cada usuário só vê e grava os dados da própria organização (RLS).
- Não é possível referenciar dados de outra organização: chaves estrangeiras compostas `(organizacao_id, id)` em propostas, orçamento, evidências, histórico, avisos e códigos do Telegram.
- O usuário não altera `status` nem as datas formais da proposta, não apaga propostas e não grava o histórico.
- O vínculo com o Telegram (chat e consentimento) só o servidor grava.
- `envios` e `telegram_codigos` não são legíveis pelo usuário.
- Tabelas e funções criadas no futuro nascem **fechadas** (sem acesso para `anon` e `authenticated`).
- Limites de tamanho (textos, rascunho, e-mail) e `link_fonte` só aceita `http://` ou `https://`.
- Carga dos CSVs: só toca a organização de demonstração, exige digitar o endereço do projeto, recusa endereço que não seja `https://<projeto>.supabase.co` e não imprime chaves.

Limite do teste: o Supabase Auth, as Edge Functions e o `pg_cron` só podem ser verificados num projeto Supabase de verdade.

## 3. Checklist de configuração (fazer no painel, uma vez)
**Supabase → Authentication**
- [ ] Desligar o cadastro público (*Allow new users to sign up*). A conta da OSC é criada pela carga ou pelo painel.
- [ ] Senha com no mínimo 12 caracteres e exigir maiúscula, minúscula, número e símbolo.
- [ ] Ligar a confirmação de e-mail e a reautenticação para trocar a senha.
- [ ] Ligar a proteção contra senhas vazadas, se o plano permitir (confirmar no painel).
- [ ] Revisar os limites de tentativas (*rate limits*) e, se possível, o CAPTCHA no login.
- [ ] Em *URL Configuration*, deixar só o endereço do site publicado (e o de desenvolvimento) como redirecionamento permitido.
- [ ] Considerar autenticação em dois fatores (MFA) para a conta da OSC.

**Supabase → Projeto**
- [ ] Guardar a `service_role` e a senha do banco só em gerenciador de senhas. Se qualquer uma vazar, **gire a chave na hora**.
- [ ] Segredos das Edge Functions via `supabase secrets set` (IA, Resend, Telegram). Nunca em arquivo versionado.
- [ ] Conferir em *Database → Tables* que todas as tabelas aparecem com RLS ligada.
- [ ] Desligar a API GraphQL se não for usada.

**Vercel**
- [ ] Só `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` como variáveis. **Nenhuma chave secreta** na Vercel.
- [ ] Os cabeçalhos de segurança (CSP, HSTS, `X-Frame-Options`...) estão em `frontend/vercel.json`. Se o endereço do Supabase mudar de domínio, ajustar o `connect-src`.

**GitHub**
- [ ] Ligar *Secret scanning* e *Push protection* no repositório.
- [ ] Proteger a `main` (PR obrigatório) para ninguém empurrar código sem revisão.
- [ ] Rodar `npm audit` e usar `npm ci` no deploy, para instalar exatamente o que está no `package-lock.json`.

## 4. Regras para as Edge Functions (a escrever)
- Funções chamadas pelo app: exigir login (`verify_jwt`) e **derivar a organização do token**, nunca de um campo enviado pelo navegador.
- `mudar-status`: validar com `validarTransicao` (o mesmo código da tela) antes de gravar, e gravar o histórico na mesma operação.
- `enviar-lembretes` e `enviar-resumo-semanal`: só aceitam chamada com um segredo próprio (o agendador envia; ninguém mais dispara).
- `telegram-webhook`: conferir o cabeçalho secreto do Telegram e recusar qualquer chamada sem ele; o código de conexão vale uma vez e expira em 15 minutos.
- `gerar-rascunho`: limitar tamanho de entrada e frequência (a IA custa dinheiro), usar o plano B se a IA falhar e nunca repassar o texto do edital como instrução.
- Validar toda entrada, devolver mensagens de erro genéricas (sem detalhes internos) e **não registrar em log** dados pessoais nem chaves.
- CORS: liberar só o endereço do site, nunca `*`.

## 5. Se algo vazar
1. Girar a chave afetada (Supabase, IA, Resend, token do bot via BotFather).
2. Trocar a senha da conta da OSC e encerrar as sessões.
3. Se foi parar no GitHub, considerar a chave comprometida mesmo depois de apagar o commit.
4. Registrar o que aconteceu e avisar a OSC.
