# Histórico de prompts

> Todo código foi gerado por IA. Registro dos prompts: #1 e #13 a #22 são da Manuela (desenvolvimento, branch e design das telas); #2 a #12 são do Pedro (revisão e fechamento da spec). #23 a #36 são da Ana Beatriz (spec-base, stack e deploy). Pela ordem dos acontecimentos, #23 a #30 vêm antes do #4, quando o Pedro revisou a spec dela. Eles foram acrescentados no fim para não mudar a numeração que já existia.
>
> Prompts #2 a #12: usados para revisar e fechar a spec do Desafio 2 com o Claude Code (Opus), seguindo o fluxo do OpenSpec (Explore → Propose → Review). Os textos são os prompts enviados, com a redação limpa.

| # | Hora | Quem | Ferramenta | Objetivo | Resultado |
|---|---|---|---|---|---|
| 1 | 11:26 | Manuela | Claude Code (Claude Sonnet 5.5) | Instalar React com TypeScript via Vite em `frontend/` e verificar as configurações | Sucesso: `npm install` sem vulnerabilidades; `npm run build`, `npm run lint` e servidor de desenvolvimento (HTTP 200) verificados |
| 2 | | Pedro | Claude Code | Entender o desafio e a dor principal | Resumo do Desafio 2 e a dor: a OSC perde recursos por falta de tempo e organização, não por falta de mérito |
| 3 | | Pedro | Claude Code | Roteiro do líder para conduzir a ideação | Perguntas por fase do OpenSpec, com respostas sugeridas |
| 4 | | Pedro | Claude Code | Revisar a spec oficial da Ana Beatriz | Gabarito conferido; riscos apontados (escopo grande, sobreposição de idade) |
| 5 | | Pedro | Claude Code | Trocar WhatsApp por Telegram no MVP | Lembretes pelo bot oficial do Telegram; WhatsApp oficial como próximo passo |
| 6 | | Pedro | Claude Code | Revisão final da nova versão (Vite + React + Supabase) e cobertura do modelo | Todas as seções do modelo e as 21 perguntas da Manuela respondidas; incluído "o que a OSC precisa ter" |
| 7 | | Pedro | Claude Code | Reduzir para um único usuário | Perfis removidos; RN-13 e critérios de acesso refeitos |
| 8 | | Pedro | Claude Code | Responder às 4 perguntas de Review da Thais | Lacunas: "Acompanhar", "Não sei" em Pronta para envio, script de carga, ordem de construção |
| 9 | | Pedro | Claude Code | Separar canais: Telegram para lembretes, e-mail para resumo e formalização | Nova RN-11A, CA-53 e CA-54 |
| 10 | | Pedro | Claude Code | Fechar as lacunas do Review | Botão "Acompanhar", "Não sei" bloqueia Pronta para envio, Resend como provedor de e-mail, regra do script de carga; 56 critérios |
| 11 | | Pedro | Claude Code | Publicar a spec aprovada | docs/spec.md e data/ no repositório |
| 12 | | Pedro | Claude Code | Aplicar os comentários das mentoras | OKRs, ROI social (SROI), dados usados por arquivo, 12 casos de teste, onde os dados ficam, nenhum dado sensível para a IA (CA-57) |
| 13 | 11:31 | Manuela | Claude Code (Claude Sonnet 5.5) | Criar uma branch com os arquivos do setup do frontend para poderem subir ao repositório | Sucesso: branch `feat/setup-react-vite-typescript` criada com commit local `e01e5cc`; sem push |
| 14 | 11:56 | Manuela | Claude Code (Claude Sonnet 5.5) | Criar nova branch e o design das telas em HTML (fluxo A), baseado na spec, simples, de fácil leitura e com cores neutras | Sucesso: branch `feat/design-telas-html` e arquivo `docs/design/telas.html` com 7 telas, aguardando aprovação da equipe; sem commit e sem push |
| 15 | 12:00 | Manuela | Claude Code (Claude Sonnet 5.5) | Criar versões do design com outro posicionamento, 2 paletas extras, telas de login com variações e menos texto na tela | Sucesso: `docs/design/telas.html` v1 com 3 layouts, 3 paletas e 3 logins, com seletor para comparar; sem commit e sem push |
| 16 | 12:20 | Manuela | Claude Code (Claude Sonnet 5.5) | Ajustar as versões do design para mobile first, com tamanhos e leitura responsivos para smartphone | Sucesso: `docs/design/telas.html` v2 com base para celular, menu inferior/gaveta, cartões em coluna única e visualização em moldura de celular; sem rolagem horizontal em 320, 360 e 390 px; sem commit e sem push |
| 17 | 12:45 | Manuela | Claude Code (Claude Sonnet 5.5) | Mesclar o main na branch do design e resolver os conflitos | Sucesso: conflito em `docs/prompts.md` resolvido (prompts da Manuela renumerados para #13 a #16); commit de merge `36ae782`; sem push |
| 18 | 13:00 | Manuela | Claude Code (Claude Sonnet 5.5) | Perguntar se precisava fazer o push novamente | Resposta: sim, a branch tinha commits locais ainda não enviados; push não executado, aguardando autorização |
| 19 | 13:10 | Manuela | Claude Code (Claude Sonnet 5.5) | Aplicar as decisões da equipe: layout Gaveta, login Dividido, "Libera" como botão, nome Capta Certo e paleta da Casa da Criança Marcelo Asfora | Parcial: `docs/design/telas.html` v3 com Gaveta, login Dividido, "Libera" como botão, nome Capta Certo e dados alinhados ao gabarito da spec; paleta da OSC pendente (cores não encontradas, paleta provisória isolada); sem commit e sem push |
| 20 | 13:30 | Manuela | Claude Code (Claude Sonnet 5.5) | Definir o botão de Destravar: manter o comportamento, trocar o texto para "Marcar como feita" e mostrar a data da conclusão (pergunta da validade fica para depois) | Sucesso: `docs/design/telas.html` com botão "Marcar como feita", selo "Feita em 12/12", "Desfazer" e oportunidades destravadas marcadas como "confirmado por você"; sem commit e sem push |
| 21 | 13:37 | Manuela | Claude Code (Claude Sonnet 5.5) | Tornar o cartão de Destravar clicável, com as OPs a liberar dentro dele, em vez de só as OPs serem clicáveis | Sucesso: `docs/design/telas.html` com cartões que abrem e fecham, OPs listadas dentro com nome e veredito e botão "Marcar como feita" no fim; sem commit e sem push |
| 22 | 13:47 | Manuela | Claude Code (Claude Sonnet 5.5) | Fazer a paleta de cores do protótipo seguir o padrão de cores da logo | Sucesso: bloco `--PALETA--` de `docs/design/telas.html` trocado por azul-marinho (destaque), verde (ok), laranja (ação) e rosa (não), em tons escurecidos com contraste WCAG AA; commit `f6a858c`; sem push |
| 23 | | Ana Beatriz | Claude Code (Claude Opus 5.5) | Entender o projeto e o Desafio 2 | Contexto do hackathon, regras do edital e a entrega da Ana: `spec.md` com critérios Dado/Quando/Então |
| 24 | | Ana Beatriz | Claude Code (Claude Opus 5.5) | Resumo simples do desafio e dos requisitos | Resumo do que a OSC quer: achar editais, avaliar se pode concorrer, rascunhar a proposta e acompanhar prazos |
| 25 | | Ana Beatriz | Claude Code (Claude Opus 5.5) | Ler os dados sintéticos do desafio | Leitura dos 6 CSVs com data de referência 12/12/2026; armadilhas achadas (OP11 duplicada, certidão vencida, 190 × 120 atendidos) |
| 26 | | Ana Beatriz | Claude Code (Claude Opus 5.5) | Responder às decisões em aberto pensando no usuário | Aplicação web, aviso oficial por e-mail e aviso por WhatsApp; pesquisa da opção de WhatsApp mais barata |
| 27 | | Ana Beatriz | Claude Code (Claude Opus 5.5) | Definir quem recebe os avisos, login por usuário e consulta pelo WhatsApp | Tela de destinatários no app, login individual, consulta pelo WhatsApp por menu (só leitura, só números cadastrados) |
| 28 | | Ana Beatriz | Claude Code (Claude Opus 5.5) | Escrever a spec completa para produção | `spec.md` v1.0: requisitos, regras de negócio, critérios de aceite e gabarito com os dados |
| 29 | | Ana Beatriz | Claude Code (Claude Opus 5.5) | Comparar as 3 versões da spec e gerar a oficial | `spec_oficial.md`: veredito separado do Score, "Não sei", ações para destravar, gabarito OP01–OP18, 53 critérios e respostas às 21 perguntas da Manuela (Anexo A) |
| 30 | | Ana Beatriz | Claude Code (Claude Opus 5.5) | Trocar a arquitetura para Vite + React + JS | Seção de arquitetura refeita: front estático na Vercel, Supabase (Auth, banco com RLS, Edge Functions, agendamento) e regras em JS puro com testes |
| 31 | | Ana Beatriz | Claude Code (Claude Opus 5.5) | Como subir o banco no Supabase para o deploy na Vercel | Passo a passo: migrations, carga dos CSVs, Edge Functions, segredos, variáveis `VITE_` (só as públicas) e URLs de login |
| 32 | | Ana Beatriz | Claude Code (Claude Opus 5.5) | Onde entra o nome da organização | Organização no Supabase = time FIBRA-Social; organização no app = OSC sintética, carregada pelo script de carga |
| 33 | | Ana Beatriz | Claude Code (Claude Opus 5.5) | O que passar ao dev pelo painel do Supabase | Convidar pelo Team e usar o botão Connect; a chave pública pode ser compartilhada, a chave secreta e a senha do banco não |
| 34 | | Ana Beatriz | Claude Code (Claude Opus 5.5) | Montar o histórico de prompts da spec | Histórico em ordem, sem inventar etapas que não aconteceram |
| 35 | | Ana Beatriz | Claude Code (Claude Opus 5.5) | Entender o pedido de registro de prompts | Explicação das regras do `prompts.md` e das fases do OpenSpec |
| 36 | | Ana Beatriz | Claude Code (Claude Opus 5.5) | Atualizar o `docs/prompts.md` com estes prompts | Prompts #23 a #36 registrados |

## Prompts completos

### #1 — Instalar React com TypeScript via Vite em `frontend/` e verificar as configurações
**Ferramenta:** Claude Code (Claude Sonnet 5.5) · **Autor:** Manuela · **Hora:** 11:26
```
Instale no projeto utilizando vite o react e typescript, verifique se o arquivo de configurações que irá aparecer está correto e informe caso a instalação seja um sucesso.
```

### #2 — Entender o desafio e a dor (Explore)
**Ferramenta:** Claude Code · **Autor:** Pedro · **Hora:**
```
Escolhemos o Desafio 2 (Recursos que transformam). Com base no PDF oficial dos
desafios, nos dados sintéticos e nas anotações da apresentação, responda:
qual é a principal dor que vamos resolver? Traga as evidências dos dados
(propostas reprovadas, documentos vencidos, prazos) e o que é esperado da solução.
```

### #3 — Roteiro do líder (Explore)
**Ferramenta:** Claude Code · **Autor:** Pedro · **Hora:**
```
Prepare um plano para mim, como líder, para conduzir a ideação e a discussão
da spec. Que perguntas devo fazer ao time e que respostas devo trazer? Use o
framework do OpenSpec (Explore, Propose, Review, Apply, Archive) para me guiar
e inclua as perguntas que a Manuela levantou.
```

### #4 — Revisar a spec oficial (Review)
**Ferramenta:** Claude Code · **Autor:** Pedro · **Hora:**
```
Revise a spec oficial que a Ana Beatriz escreveu. Confira se o gabarito
(vereditos, Score, ações para destravar e resumo) bate com as regras e com os
CSVs. Aponte contradições, ambiguidades e o que não cabe no tempo do hackathon.
Não reescreva a spec: vamos usar a da Ana Beatriz e só ajustar o necessário.
```

### #5 — Telegram no lugar do WhatsApp (Propose)
**Ferramenta:** Claude Code · **Autor:** Pedro · **Hora:**
```
O WhatsApp não entra agora. O MVP vai usar o Telegram, e o WhatsApp oficial fica
para o futuro. Ajuste a spec: canal, consentimento, regras de envio, critérios de
aceite, custos, riscos e roteiro da demo. O token do bot fica só nos segredos do
servidor, nunca no repositório.
```

### #6 — Revisão final e cobertura (Review)
**Ferramenta:** Claude Code · **Autor:** Pedro · **Hora:**
```
Esta é a nova versão da spec, com a stack decidida (Vite + React + Supabase).
Faça a revisão final, aplique a troca do WhatsApp pelo Telegram nela e verifique
se a spec responde a todas as perguntas do modelo de spec do evento e às 21
perguntas da Manuela. Diga o que falta.
```

### #7 — Um único usuário (Propose)
**Ferramenta:** Claude Code · **Autor:** Pedro · **Hora:**
```
O MVP vai ter um único usuário, não dois perfis. Ajuste escopo, regras de acesso,
máquina de status, critérios de aceite e arquitetura. Deixe vários usuários com
perfis como próximo passo.
```

### #8 — As 4 perguntas da Thais (Review)
**Ferramenta:** Claude Code · **Autor:** Pedro · **Hora:**
```
Responda às 4 perguntas de Review para esta spec:
1. Algum comportamento ainda está ambíguo?
2. Há regra contraditória?
3. Os erros preservam o estado?
4. O escopo cabe na demo das 15h?
Para cada lacuna, sugira um ajuste pequeno.
```

### #9 — Canais de aviso (Propose)
**Ferramenta:** Claude Code · **Autor:** Pedro · **Hora:**
```
Os lembretes de prazo saem pelo Telegram. O e-mail é para o resumo semanal
(uma vez por semana) e para formalização. Ajuste as regras, os critérios de
aceite, a arquitetura e a demo.
```

### #10 — Fechar as lacunas do Review (Propose)
**Ferramenta:** Claude Code · **Autor:** Pedro · **Hora:**
```
Decisões do time sobre o Review:
- "Acompanhar": botão no card que liga e desliga. OK.
- Provedor de e-mail: o Supabase faria essa parte?
- Uma proposta com veredito "Não sei" não pode ir para "Pronta para envio".
- O script de carga só serve para recriar a demo.
Aplique na spec, com critérios de aceite para cada mudança.
```

### #11 — Publicar a spec aprovada
**Ferramenta:** Claude Code · **Autor:** Pedro · **Hora:**
```
Spec aprovada. Suba no repositório como docs/spec.md, junto com os CSVs do
desafio em data/.
```

### #12 — Comentários das mentoras (Propose)
**Ferramenta:** Claude Code · **Autor:** Pedro · **Hora:**
```
Comentários das mentoras para a spec e o pitch:
- deixar OKRs, resultados e métricas mais claros;
- deixar claro o que usamos da base de dados e os casos de teste;
- explicar a segurança dos dados e onde eles vão ser armazenados;
- vamos trabalhar com ROI social? Qual framework e metodologia?
- deixar claro que não vamos enviar dados sensíveis da ONG para a IA.
Ajuste a spec e traga frases curtas para o pitch.
```

### #13 — Criar uma branch com os arquivos do setup do frontend para poderem subir ao repositório
**Ferramenta:** Claude Code (Claude Sonnet 5.5) · **Autor:** Manuela · **Hora:** 11:31
```
faça uma branch para que seja colocado estes arquivos para que possam subir
```

### #14 — Criar nova branch e o design das telas em HTML (fluxo A), baseado na spec
**Ferramenta:** Claude Code (Claude Sonnet 5.5) · **Autor:** Manuela · **Hora:** 11:56
```
Muito bem, crie uma nova branch para realizar as próximas ações: seguindo o fluxo A, um arquivo HTML com o design das telas de acordo com o spec do projeto. Após a criação do arquivo ele irá passar por análise e aprovação da equipe. Leve em consideração que é esperado que as telas sejam simples e de fácil leitura pelo usuário, que não dificulte sua rotina ou sua avaliação dos dados com informações desnecessárias ou poluição visual. As cores devem ser neutras e permitir utilização por horas prolongadas.
```

### #15 — Criar versões do design (layouts e paletas) e telas de login com variações
**Ferramenta:** Claude Code (Claude Sonnet 5.5) · **Autor:** Manuela · **Hora:** 12:00
```
Crie mais de uma versão reposicionando elementos, permitindo que seja possível para a equipe mais duas escolhas com paletas de cores diferentes. A troca de padrões deve ser fácil para que a equipe possa avaliar cada uma das versões as comparando, também é necessário que seja criado o design para a tela de login com variações também. Mantendo o design simples e intuitivo. se possível diminuir a quantidade de textos desnecessários na tela e informações pertinentes primeiro.
```

### #16 — Ajustar o design para mobile first
**Ferramenta:** Claude Code (Claude Sonnet 5.5) · **Autor:** Manuela · **Hora:** 12:20
```
Foi instruido pelo líder da equipe que as telas fossem pensadas seguindo a premissa do mobile first. Realize os ajustes necessários para que as versões de avaliação atendam este pedido, lembrando que a leitura no smartphone é diferente de telas maiores e necessita de tamanhos diferentes e responsivos.  A maioria dos usuários utilizará esta solução no celular e não no computador.
```

### #17 — Mesclar o main na branch do design e resolver os conflitos
**Ferramenta:** Claude Code (Claude Sonnet 5.5) · **Autor:** Manuela · **Hora:** 12:45
```
faça a mesclagem do main na minha branch, e resolva os conflitos
```

### #18 — Perguntar se é preciso fazer o push novamente
**Ferramenta:** Claude Code (Claude Sonnet 5.5) · **Autor:** Manuela · **Hora:** 13:00
```
preciso dar push novamente?
```

### #19 — Aplicar as decisões da equipe no design (Capta Certo)
**Ferramenta:** Claude Code (Claude Sonnet 5.5) · **Autor:** Manuela · **Hora:** 13:10
```
A equipe escolheu: - Layout: Gaveta - Login: Dividivo observação, em "destravar", o "libera" deve ser um botão de fato não um link. A paleta de cores será modificada para seguir a mesma paleta de cores da organização Casa da Criança Marcelo Asfora. Além de o nome da solução ser Capta Certo. Caso precise de mais informações basta reconsultar o spec ou fazer perguntas a mim.
```

### #20 — Botão "Marcar como feita" em Destravar, com a data da conclusão
**Ferramenta:** Claude Code (Claude Sonnet 5.5) · **Autor:** Manuela · **Hora:** 13:30
```
Manter o comportamento atual, trocar o texto para "Marcar como feita" e mostrar a data da conclusão. A pergunta da validade fica como segunda etapa, se sobrar tempo.
```

### #21 — Cartão de Destravar clicável, com as OPs a liberar dentro dele
**Ferramenta:** Claude Code (Claude Sonnet 5.5) · **Autor:** Manuela · **Hora:** 13:37
```
Por que as unicas clicaveís são os itens OP? se eles são os que vão ser liberados e não são liberados diretamente, vejo que seria melhor clicar no card em si e dentro dele liberar as OP.
```

### #22 — Paleta de cores do protótipo seguindo a logo
**Ferramenta:** Claude Code (Claude Sonnet 5.5) · **Autor:** Manuela · **Hora:** 13:47
```
Faça com que a paleta de cores do site siga o mesmo padrão de cores da logo.
```

### #23 — Entender o projeto e o Desafio 2 (Explore)
**Ferramenta:** Claude Code (Claude Opus 5.5) · **Autor:** Ana Beatriz · **Hora:**
```
Leia, estude e compreenda o projeto atual para ter o contexto do hackathon. Vamos ficar
com a parte de resolução de problemas. É um hackathon de projeto social. A pasta
/desafios tem os PDFs com o contexto das ONGs e dos desafios; escolhemos o 2. Estude
esse. Entre no contexto: nossa parte é a entrega "spec.md com critérios Dado/Quando/Então".
```

### #24 — Resumo do desafio (Explore)
**Ferramenta:** Claude Code (Claude Opus 5.5) · **Autor:** Ana Beatriz · **Hora:**
```
Apenas leia e estude o projeto. Me passe um resumo fácil de entender: o que é o desafio,
o que eles querem e quais são os requisitos.
```

### #25 — Ler os dados do desafio (Explore)
**Ferramenta:** Claude Code (Claude Opus 5.5) · **Autor:** Ana Beatriz · **Hora:**
```
Agora leia e estude também a pasta /desafios/Desafio2_Recursos_que_transformam.
```

### #26 — Decisões em aberto, pensando no usuário (Explore)
**Ferramenta:** Claude Code (Claude Opus 5.5) · **Autor:** Ana Beatriz · **Hora:**
```
Responda a essas decisões com o que você imagina que seja ideal, sempre pensando no
usuário. Decisões tomadas: será uma aplicação web, com envio de notificação oficial por
e-mail e um aviso por WhatsApp. Ainda estamos decidindo a integração com o WhatsApp,
porque o ideal é ter baixo custo: procure a opção mais barata e verifique a viabilidade.
```

### #27 — Quem recebe, login e consulta pelo WhatsApp (Explore)
**Ferramenta:** Claude Code (Claude Opus 5.5) · **Autor:** Ana Beatriz · **Hora:**
```
Quem recebe: podemos incluir isso no app web, com um lugar para isso. Login: por
usuário. A integração com o WhatsApp seria viável para consultar também, além das
notificações?
```

### #28 — Escrever a spec para produção (Propose)
**Ferramenta:** Claude Code (Claude Opus 5.5) · **Autor:** Ana Beatriz · **Hora:**
```
Sim. Monte a spec para partirmos para a produção do site. Mantenha as regras de negócio
corretas e bem definidas. Precisa ser uma aplicação escalável, de fácil manutenção e o
mais simples possível para o usuário final.
```

### #29 — Comparar as 3 specs e gerar a oficial (Review)
**Ferramenta:** Claude Code (Claude Opus 5.5) · **Autor:** Ana Beatriz · **Hora:**
```
Compare os 3 arquivos de spec da pasta docs para fecharmos essa parte e irmos para o
desenvolvimento com a melhor regra possível. Compare, entenda os prós e contras de cada
um e gere uma spec oficial para o time aprovar.
```

### #30 — Stack Vite + React + JS (Propose)
**Ferramenta:** Claude Code (Claude Opus 5.5) · **Autor:** Ana Beatriz · **Hora:**
```
Altere a arquitetura da spec oficial. Não quero usar Python + Django; pensei em
Vite + React + JS.
```

### #31 — Subir o banco no Supabase para o deploy na Vercel
**Ferramenta:** Claude Code (Claude Opus 5.5) · **Autor:** Ana Beatriz · **Hora:**
```
Como faço para subir o banco no Supabase para o deploy do app na Vercel?
```

### #32 — Nome da organização no Supabase
**Ferramenta:** Claude Code (Claude Opus 5.5) · **Autor:** Ana Beatriz · **Hora:**
```
O nome da organização entra em algum lugar? Ou posso usar o da minha conta?
```

### #33 — O que passar ao dev pelo painel do Supabase
**Ferramenta:** Claude Code (Claude Opus 5.5) · **Autor:** Ana Beatriz · **Hora:**
```
Estou na página Data API do painel do projeto no Supabase. Onde clico para passar as
informações necessárias ao dev responsável?
```

### #34 — Montar o histórico de prompts da spec
**Ferramenta:** Claude Code (Claude Opus 5.5) · **Autor:** Ana Beatriz · **Hora:**
```
Preciso registrar no docs/prompts.md os prompts que usei para escrever a spec oficial do
Desafio 2 (Capta Certo). Releia esta conversa e monte o histórico em ordem cronológica,
no formato da tabela e dos prompts completos. Use só os prompts que eu realmente enviei,
limpando a redação; um prompt por etapa importante; deixe a hora vazia quando não
souber; não inclua chaves, senhas, e-mails nem dados pessoais.
```

### #35 — Entender o pedido de registro
**Ferramenta:** Claude Code (Claude Opus 5.5) · **Autor:** Ana Beatriz · **Hora:**
```
Mas o que ele quis dizer com essa mensagem?
```

### #36 — Atualizar o prompts.md
**Ferramenta:** Claude Code (Claude Opus 5.5) · **Autor:** Ana Beatriz · **Hora:**
```
Entre no fibra-social/docs e atualize os prompts para inserir os desta conversa.
Me mostre antes de escrever.
```
