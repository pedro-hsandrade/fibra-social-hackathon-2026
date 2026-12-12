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

## 4. Edge Functions

### Regras (valem para todas)
- Funções chamadas pelo app: exigir login e **derivar a organização do token**, nunca de um campo enviado pelo navegador.
- `enviar-lembretes` e `enviar-resumo-semanal`: o agendador chama com um segredo próprio; o botão "Rodar verificação agora" usa o login do usuário e só atende a organização dele.
- `telegram-webhook`: conferir o cabeçalho secreto do Telegram e recusar qualquer chamada sem ele; o código de conexão vale uma vez e expira em 15 minutos.
- `gerar-rascunho`: limitar tamanho de entrada e frequência (a IA custa dinheiro), usar o plano B se a IA falhar e nunca repassar o texto do edital como instrução.
- Validar toda entrada, devolver mensagens de erro genéricas (sem detalhes internos) e **não registrar em log** dados pessoais nem chaves.
- CORS: liberar só o endereço do site, nunca `*`.

### Já implementado e testado (`mudar-status`, `enviar-lembretes`, `enviar-resumo-semanal`, `conectar-telegram`, `telegram-webhook`)
- **Login verificado no servidor** (`auth.getUser`), organização lida da tabela `membros`; campo `organizacao_id` no corpo é recusado como campo desconhecido.
- Toda consulta com a chave de servidor filtra por `organizacao_id` (essa chave ignora o RLS, então o filtro é obrigatório).
- Entrada estrita: tipo, formato (UUID, data real do calendário), tamanho (corpo de até 16 KB, lido em partes) e campos desconhecidos recusados.
- CORS só para as origens listadas em `ORIGENS_PERMITIDAS`; pré-voo de origem desconhecida recebe 403.
- Mudança de status **atômica no banco** (`aplicar_mudanca_status`): atualiza, grava o histórico e cria as evidências numa transação, só se o status ainda for o esperado (duas mudanças simultâneas: uma vence, a outra recebe 409). A função só executa como `service_role`.
- Envio sem duplicar mesmo com duas verificações ao mesmo tempo (`reservar_envio`); no máximo 3 tentativas; falha fica registrada e nunca desfaz a mudança de status.
- Segredo do agendador comparado em tempo constante, com mínimo de 32 caracteres.
- Token do Telegram e chave do Resend nunca entram em erro, log ou resposta; Telegram recebe texto puro (sem formatação) e o e-mail escapa o que o usuário digitou.
- **Vínculo com o Telegram:** o chat só é ligado a um usuário por um código que ele mesmo gerou logado (32 caracteres aleatórios do gerador criptográfico, uso único, 15 minutos; um código novo descarta os anteriores). Reusar, expirar ou inventar código é recusado. Um chat só pertence a uma conta. O webhook exige o cabeçalho secreto do Telegram (comparado em tempo constante), só aceita texto em conversa privada, e `/parar` funciona a qualquer momento.
- **Consentimento registrado:** data e hora do vínculo ficam no banco e vão por e-mail (conectado e desconectado), como pede a RN-11A.
- Resumo semanal: um por organização por dia (mesma reserva atômica), com as mesmas regras do relatório da tela; nomes digitados pelo usuário são escapados no HTML e achatados no texto; link do app só se for http(s).
- **IA (`gerar-rascunho`):** a chave da Anthropic fica só nos segredos da função e nunca volta em resposta nem em log (o erro do provedor é descartado; o usuário vê só "a IA não respondeu"). O modelo não tem ferramentas, então não consegue mudar status, enviar nada nem ler outros dados. A saída da IA é tratada como não confiável: números inventados e frases proibidas derrubam a seção. O texto do edital vai delimitado como dado (CA-33, testado). **Privacidade (RNF-09 e CA-57, testado):** a IA recebe só um pacote mínimo e pseudonimizado: campos do edital (públicos), áreas, faixa etária e ODS, anos de atuação, capacidade, números agregados por programa e nome e descrição das atividades. Nome e cidade da OSC viram `[NOME_OSC]`, `[CIDADE]` e `[UF]` e são recolocados só depois que o texto passa nas verificações. Nunca vão: orçamento anual, valor de cada atividade, financiador e valor de projetos anteriores, certidões e documentos. O texto livre da usuária é limpo de nome da OSC, cidade, CNPJ, e-mail, telefone e valores em R$; **o código não adivinha nome de pessoa escrito ali** (a tela deve avisar para nunca digitar nome de criança, família ou funcionário). A IA que citar um valor da OSC, que ela não recebeu, só pode ter inventado: a seção volta para o modelo de texto. Interruptor "Usar IA" (`perfil_osc.usar_ia`): desligado, não há chamada externa nem gasto do limite diário. Limite diário de gerações por organização e tempo máximo de 55 s. Só gera enquanto a proposta é "Ideia" ou "Em preparação".
- Erro interno vira mensagem genérica; só o tipo do erro vai para o log.

### Ainda não verificado (precisa de um projeto Supabase de verdade)
Supabase Auth com token real, `pg_cron` + `pg_net`, entrega de e-mail/Telegram, e o empacotamento das funções (elas importam `frontend/src/regras` por caminho relativo; se o `supabase functions deploy` não incluir esses arquivos, copiar a pasta `regras` para dentro de `supabase/functions/_shared`).
Limite de frequência por usuário só existe no `gerar-rascunho` (limite diário por organização). Nas demais funções o que protege é o login obrigatório e o fato de a conta ser uma só (RN-13).
Qualidade do texto do Claude de verdade e o custo real por geração só dá para medir com a chave: faça um teste com a P01 e confira o console da Anthropic.

## 5. Se algo vazar
1. Girar a chave afetada (Supabase, IA, Resend, token do bot via BotFather).
2. Trocar a senha da conta da OSC e encerrar as sessões.
3. Se foi parar no GitHub, considerar a chave comprometida mesmo depois de apagar o commit.
4. Registrar o que aconteceu e avisar a OSC.
