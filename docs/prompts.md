# Histórico de prompts

> Todo código foi gerado por IA. Registro em ordem cronológica. Os prompts do Pedro (revisão e fechamento da spec) não têm horário registrado e ficam logo depois do primeiro prompt da Manuela. #41 a #54 são da Ana Beatriz (spec-base, stack e deploy), sem horário registrado. Pela ordem dos acontecimentos, #41 a #48 vêm antes do #3, quando a spec oficial dela foi adotada, e do #8, quando o Pedro a revisou. Eles foram acrescentados no fim para não mudar a numeração que já existia; #37 a #40 ficam com o João.

| # | Hora | Quem | Ferramenta | Objetivo | Resultado |
|---|---|---|---|---|---|
| 1 | 09:51 | João Marcelo | Claude Code | Definir o desafio, as regras, o MVP e o modo de trabalho; conferir o repositório e criar os documentos | Repositório conferido (é o modelo oficial); spec, charter e este registro criados; plano e dúvidas pendentes de OK |
| 2 | 10:25 | João Marcelo | Claude Code | Trocar a stack de Python/Streamlit para React + Vite (aplicação web) | Spec e charter atualizados para React + Vite + TypeScript; plano revisado, aguardando OK |
| 3 | 11:07 | João Marcelo | Claude Code | Adotar a spec oficial v1.0 como fonte da verdade, manter o P0 inteiro, usar React e não enviar WhatsApp automático | `docs/spec.md` substituído pela spec oficial (seção 15 ajustada para React + Node); charter atualizado |
| 4 | 11:11 | João Marcelo | Claude Code | Atualizar a spec oficial: stack Vite + React + JavaScript com Supabase | `docs/spec.md` substituído pela versão atualizada (back-end gerenciado, RLS, Edge Functions) |
| 5 | 11:26 | Manuela | Claude Code (Claude Sonnet 5.5) | Instalar React com TypeScript via Vite em `frontend/` e verificar as configurações | Sucesso: `npm install` sem vulnerabilidades; `npm run build`, `npm run lint` e servidor de desenvolvimento (HTTP 200) verificados |
| 6 | | Pedro | Claude Code | Entender o desafio e a dor principal | Resumo do Desafio 2 e a dor: a OSC perde recursos por falta de tempo e organização, não por falta de mérito |
| 7 | | Pedro | Claude Code | Roteiro do líder para conduzir a ideação | Perguntas por fase do OpenSpec, com respostas sugeridas |
| 8 | | Pedro | Claude Code | Revisar a spec oficial da Ana Beatriz | Gabarito conferido; riscos apontados (escopo grande, sobreposição de idade) |
| 9 | | Pedro | Claude Code | Trocar WhatsApp por Telegram no MVP | Lembretes pelo bot oficial do Telegram; WhatsApp oficial como próximo passo |
| 10 | | Pedro | Claude Code | Revisão final da nova versão (Vite + React + Supabase) e cobertura do modelo | Todas as seções do modelo e as 21 perguntas da Manuela respondidas; incluído "o que a OSC precisa ter" |
| 11 | | Pedro | Claude Code | Reduzir para um único usuário | Perfis removidos; RN-13 e critérios de acesso refeitos |
| 12 | | Pedro | Claude Code | Responder às 4 perguntas de Review da Thais | Lacunas: "Acompanhar", "Não sei" em Pronta para envio, script de carga, ordem de construção |
| 13 | | Pedro | Claude Code | Separar canais: Telegram para lembretes, e-mail para resumo e formalização | Nova RN-11A, CA-53 e CA-54 |
| 14 | | Pedro | Claude Code | Fechar as lacunas do Review | Botão "Acompanhar", "Não sei" bloqueia Pronta para envio, Resend como provedor de e-mail, regra do script de carga; 56 critérios |
| 15 | | Pedro | Claude Code | Publicar a spec aprovada | docs/spec.md e data/ no repositório |
| 16 | | Pedro | Claude Code | Aplicar os comentários das mentoras | OKRs, ROI social (SROI), dados usados por arquivo, 12 casos de teste, onde os dados ficam, nenhum dado sensível para a IA (CA-57) |
| 17 | 11:31 | Manuela | Claude Code (Claude Sonnet 5.5) | Criar uma branch com os arquivos do setup do frontend para poderem subir ao repositório | Sucesso: branch `feat/setup-react-vite-typescript` criada com commit local `e01e5cc`; sem push |
| 18 | 11:41 | João Marcelo | Claude Code | Sincronizar com a `main`, adotar TypeScript e criar o módulo de regras com testes | `frontend/src/regras/` (normalização, elegibilidade R-01 a R-09, Score, ações para destravar, resumo do dia) e 31 testes do gabarito e dos critérios CA-01 a CA-26; build, lint e testes passando |
| 19 | 11:49 | João Marcelo | Claude Code | Foco no back-end: regras de orçamento, status, evidências e lembretes | `frontend/src/regras/` ganhou orcamento, status, evidencias e lembretes, com 29 testes (CA-34 a CA-45); 60 testes no total; build e lint passando |
| 20 | 11:56 | Manuela | Claude Code (Claude Sonnet 5.5) | Criar nova branch e o design das telas em HTML (fluxo A), baseado na spec, simples, de fácil leitura e com cores neutras | Sucesso: branch `feat/design-telas-html` e arquivo `docs/design/telas.html` com 7 telas, aguardando aprovação da equipe; sem commit e sem push |
| 21 | 11:56 | João Marcelo | Claude Code | Commitar as regras e criar as migrações do Supabase (tabelas, RLS e permissões) | `supabase/migrations/` (schema e RLS) e 13 testes num Postgres em memória (PGlite): isolamento por organização, status só pelo servidor, anon sem acesso, sem envio duplicado; `.env.example` atualizado |
| 22 | 12:00 | Manuela | Claude Code (Claude Sonnet 5.5) | Criar versões do design com outro posicionamento, 2 paletas extras, telas de login com variações e menos texto na tela | Sucesso: `docs/design/telas.html` v1 com 3 layouts, 3 paletas e 3 logins, com seletor para comparar; sem commit e sem push |
| 23 | 12:01 | João Marcelo | Claude Code | Commitar as migrações, fazer a carga dos CSVs e reforçar a segurança | Migrações endurecidas (chaves compostas por organização, privilégios padrão fechados, limites), carga dos CSVs com travas e testada num Postgres em memória, cabeçalhos de segurança (`vercel.json`), login endurecido no config, `docs/seguranca.md`; 92 testes |
| 24 | 12:09 | João Marcelo | Claude Code | Rascunho da proposta (modelo de texto) e barreiras para a IA | `rascunho.ts` (9 seções, [PREENCHER], fonte entre parênteses, nunca soma programas) e `rascunho-ia.ts` (prompt seguro e validação da resposta da IA: números inventados, frases proibidas, prompt injection); 22 testes novos (CA-27 a CA-33); 114 testes no total |
| 25 | 12:20 | Manuela | Claude Code (Claude Sonnet 5.5) | Ajustar as versões do design para mobile first, com tamanhos e leitura responsivos para smartphone | Sucesso: `docs/design/telas.html` v2 com base para celular, menu inferior/gaveta, cartões em coluna única e visualização em moldura de celular; sem rolagem horizontal em 320, 360 e 390 px; sem commit e sem push |
| 26 | 12:28 | João Marcelo | Claude Code | Edge Functions: mudar-status e enviar-lembretes | Ver o prompt completo |
| 27 | 12:36 | João Marcelo | Claude Code | Edge Functions: telegram-webhook, conectar-telegram e resumo semanal | Ver o prompt completo |
| 28 | 12:45 | Manuela | Claude Code (Claude Sonnet 5.5) | Mesclar o main na branch do design e resolver os conflitos | Sucesso: conflito em `docs/prompts.md` resolvido (prompts da Manuela renumerados para #13 a #16); commit de merge `36ae782`; sem push |
| 29 | 12:50 | João Marcelo | Claude Code | gerar-rascunho com o Claude | Ver o prompt completo |
| 30 | 13:00 | Manuela | Claude Code (Claude Sonnet 5.5) | Perguntar se precisava fazer o push novamente | Resposta: sim, a branch tinha commits locais ainda não enviados; push não executado, aguardando autorização |
| 31 | 13:10 | Manuela | Claude Code (Claude Sonnet 5.5) | Aplicar as decisões da equipe: layout Gaveta, login Dividido, "Libera" como botão, nome Capta Certo e paleta da Casa da Criança Marcelo Asfora | Parcial: `docs/design/telas.html` v3 com Gaveta, login Dividido, "Libera" como botão, nome Capta Certo e dados alinhados ao gabarito da spec; paleta da OSC pendente (cores não encontradas, paleta provisória isolada); sem commit e sem push |
| 32 | 13:10 | João Marcelo | Claude Code | modelo do rascunho: o mais barato do Claude | Ver o prompt completo |
| 33 | 13:30 | Manuela | Claude Code (Claude Sonnet 5.5) | Definir o botão de Destravar: manter o comportamento, trocar o texto para "Marcar como feita" e mostrar a data da conclusão (pergunta da validade fica para depois) | Sucesso: `docs/design/telas.html` com botão "Marcar como feita", selo "Feita em 12/12", "Desfazer" e oportunidades destravadas marcadas como "confirmado por você"; sem commit e sem push |
| 34 | 13:37 | Manuela | Claude Code (Claude Sonnet 5.5) | Tornar o cartão de Destravar clicável, com as OPs a liberar dentro dele, em vez de só as OPs serem clicáveis | Sucesso: `docs/design/telas.html` com cartões que abrem e fecham, OPs listadas dentro com nome e veredito e botão "Marcar como feita" no fim; sem commit e sem push |
| 35 | 13:47 | Manuela | Claude Code (Claude Sonnet 5.5) | Fazer a paleta de cores do protótipo seguir o padrão de cores da logo | Sucesso: bloco `--PALETA--` de `docs/design/telas.html` trocado por azul-marinho (destaque), verde (ok), laranja (ação) e rosa (não), em tons escurecidos com contraste WCAG AA; commit `f6a858c`; sem push |
| 36 | 14:00 | João Marcelo | Claude Code | Correção do rascunho para cumprir a spec nova (RNF-09 e CA-57) | Ver o prompt completo |
| 37 | 14:09 | João Marcelo | Claude Code | Trazer a `main` para a `feat/backend`, resolver os conflitos de documentação e abrir o PR | Ver o prompt completo |
| 38 | 14:30 | João Marcelo | Claude Code | Roteiro de teste da P01 contra o Supabase | Ver o prompt completo |
| 39 | 14:28 | João Marcelo | Claude Code | Regra do painel "Prazos e propostas" (CA-42, CA-45, CA-38) | Ver o prompt completo |
| 40 | 14:33 | Manuela | Claude Code (Claude Sonnet 5.5) | Usar Sass no CSS da aplicação, a partir do `telas.html`, e ligar as telas ao banco com base no backend existente | Sucesso: front em React com CSS em Sass (`frontend/src/styles/`), 7 telas (Login, Hoje com filtros, Destravar, Propostas, Rascunho, Avisos, Perfil) ligadas ao Supabase (RLS e Edge Functions); testado contra um Supabase simulado, resumo bate com o gabarito; sem commit e sem push |
| 41 | | Ana Beatriz | Claude Code (Claude Opus 5.5) | Entender o projeto e o Desafio 2 | Contexto do hackathon, regras do edital e a entrega da Ana: `spec.md` com critérios Dado/Quando/Então |
| 42 | | Ana Beatriz | Claude Code (Claude Opus 5.5) | Resumo simples do desafio e dos requisitos | Resumo do que a OSC quer: achar editais, avaliar se pode concorrer, rascunhar a proposta e acompanhar prazos |
| 43 | | Ana Beatriz | Claude Code (Claude Opus 5.5) | Ler os dados sintéticos do desafio | Leitura dos 6 CSVs com data de referência 12/12/2026; armadilhas achadas (OP11 duplicada, certidão vencida, 190 × 120 atendidos) |
| 44 | | Ana Beatriz | Claude Code (Claude Opus 5.5) | Responder às decisões em aberto pensando no usuário | Aplicação web, aviso oficial por e-mail e aviso por WhatsApp; pesquisa da opção de WhatsApp mais barata |
| 45 | | Ana Beatriz | Claude Code (Claude Opus 5.5) | Definir quem recebe os avisos, login por usuário e consulta pelo WhatsApp | Tela de destinatários no app, login individual, consulta pelo WhatsApp por menu (só leitura, só números cadastrados) |
| 46 | | Ana Beatriz | Claude Code (Claude Opus 5.5) | Escrever a spec completa para produção | `spec.md` v1.0: requisitos, regras de negócio, critérios de aceite e gabarito com os dados |
| 47 | | Ana Beatriz | Claude Code (Claude Opus 5.5) | Comparar as 3 versões da spec e gerar a oficial | `spec_oficial.md`: veredito separado do Score, "Não sei", ações para destravar, gabarito OP01–OP18, 53 critérios e respostas às 21 perguntas da Manuela (Anexo A) |
| 48 | | Ana Beatriz | Claude Code (Claude Opus 5.5) | Trocar a arquitetura para Vite + React + JS | Seção de arquitetura refeita: front estático na Vercel, Supabase (Auth, banco com RLS, Edge Functions, agendamento) e regras em JS puro com testes |
| 49 | | Ana Beatriz | Claude Code (Claude Opus 5.5) | Como subir o banco no Supabase para o deploy na Vercel | Passo a passo: migrations, carga dos CSVs, Edge Functions, segredos, variáveis `VITE_` (só as públicas) e URLs de login |
| 50 | | Ana Beatriz | Claude Code (Claude Opus 5.5) | Onde entra o nome da organização | Organização no Supabase = time FIBRA-Social; organização no app = OSC sintética, carregada pelo script de carga |
| 51 | | Ana Beatriz | Claude Code (Claude Opus 5.5) | O que passar ao dev pelo painel do Supabase | Convidar pelo Team e usar o botão Connect; a chave pública pode ser compartilhada, a chave secreta e a senha do banco não |
| 52 | | Ana Beatriz | Claude Code (Claude Opus 5.5) | Montar o histórico de prompts da spec | Histórico em ordem, sem inventar etapas que não aconteceram |
| 53 | | Ana Beatriz | Claude Code (Claude Opus 5.5) | Entender o pedido de registro de prompts | Explicação das regras do `prompts.md` e das fases do OpenSpec |
| 54 | | Ana Beatriz | Claude Code (Claude Opus 5.5) | Atualizar o `docs/prompts.md` com estes prompts | Prompts #41 a #54 registrados |
| 55 | 14:57 | Manuela | Claude Code (Claude Sonnet 5.5) | Transformar o servidor de teste simulado em `npm run dev:simulado` (sem substituir o `npm run dev`) | Sucesso: `frontend/scripts/simulado.ts` sobe um Supabase simulado (dados dos CSVs, em memória) e o Vite apontando para ele; login, Destravar, rascunho e mudança de status testados no Chrome |
| 56 | 15:01 | Manuela | Claude Code (Claude Sonnet 5.5) | Atualizar o README com as funcionalidades e os comandos para executar o programa | Sucesso: `README.md` com problema, solução, tabela das 7 telas, modo simulado e modo com Supabase, comandos do `frontend/` e limitações; `frontend/README.md` trocado pelo resumo com link |
| 72 | 15:00 | João Marcelo | Claude Code | Colocar o Supabase no ar: migrações, conferência do banco e comandos da carga | Ver o prompt completo |
| 73 | 15:00 | João Marcelo | Claude Code | Prompts para o Claude Code e o Claude in Chrome aplicarem o banco e cuidarem das chaves | Ver o prompt completo |
| 74 | 15:20 | João Marcelo | Claude Code | Preparar a Vercel: prompt para o Claude in Chrome e conferência do repositório | Ver o prompt completo |
| 75 | 15:35 | João Marcelo | Claude Code | Carga dos dados e teste do login no Supabase real | Ver o prompt completo |
| 76 | 15:50 | João Marcelo | Claude Code | Publicar as 6 Edge Functions e refazer o roteiro da P01 | Ver o prompt completo |
| 77 | 16:00 | João Marcelo | Claude Code | Publicar o app na Vercel e liberar o endereço nas funções (CORS) | Ver o prompt completo |
| 78 | 16:05 | João Marcelo | Claude Code | Testar login e rascunho no app publicado e mensagem ao Pedro sobre a chave da IA | Ver o prompt completo |

## Prompts completos

### #1 — Definir o desafio, as regras, o MVP e o modo de trabalho
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 09:51
```
Você é o desenvolvedor do nosso time (FIBRA-Social) no Hackathon de Impacto Social: IA & Gestão de Projetos, hoje, 12/12/2026. O repositório precisa estar pronto às 14h45.

## Regras do evento (obrigatórias)
- Todo código, configuração e script é gerado por IA; ninguém edita à mão.
- Nada de código ou template preparado antes: só o repositório-modelo oficial e bibliotecas públicas.
- Somente dados sintéticos. Nenhum nome ou foto de criança. Aviso "dados fictícios" na tela.
- Nenhuma chave, senha ou token no repositório.
- O repositório precisa ter docs/spec.md, docs/prompts.md, docs/charter.md (1 página), LICENSE MIT para o código e CC BY 4.0 para os documentos.
- Registre cada prompt em docs/prompts.md (número, hora, quem, ferramenta, objetivo, resultado e o texto completo), começando por este.
- A banca pode pedir geração ao vivo: mantenha o código simples e fácil de explicar.

## Desafio 2: Recursos que transformam
ONG: Casa da Criança Marcelo Asfora. A falta de recursos e o pouco tempo da equipe limitam as ações com crianças e adolescentes. A ONG precisa achar financiamento compatível e organizar a captação.

A demo precisa mostrar o caminho completo: cadastrar o perfil da ONG, identificar uma oportunidade compatível, preparar o rascunho da proposta e acompanhar status, prazos e prestação de contas.

## Usuários
Gestora e voluntários com pouca familiaridade com tecnologia, muitas vezes no celular.

## Requisitos (MVP)
1. Perfil: nome, público, causas, município/UF, anos de atuação, histórico de projetos, orçamento anual, certidões que possui.
2. De 8 a 10 editais fictícios, identificados como fictícios, com prazo, valor, requisitos e link de fonte de exemplo.
3. Ler edital: colar o texto, extrair prazo, valor e requisitos com IA, revisar e salvar. Sem IA, preencher num formulário.
4. Score de compatibilidade de 0 a 100, mostrando os pontos: causa em comum 35, mesmo público 30, território aceito 20, valor do edital até o orçamento anual 15.
5. Elegibilidade, separada do score: "Falta documento" (com o nome), "Não elegível" (menos anos que o exigido), "Encerrado" (prazo vencido, vai para o fim da lista), "Urgente" (prazo em até 15 dias).
6. Rascunho editável e exportável: projeto, carta de apresentação, justificativa, objetivos, entregas, indicadores (ODS/ECA) e orçamento por atividade. Use só dados do perfil e do edital; o que faltar aparece como [PREENCHER]; nunca invente.
7. Acompanhamento: Encontrada, Em preparação, Enviada, Aprovada, Recusada.
8. Lembretes de prazo e roteiro de evidências para a prestação de contas (lista de itens, sem upload).

## Stack
- Python e Streamlit, com publicação no Streamlit Community Cloud. Armazenamento local simples.
- IA opcional: a chave vem só de variável de ambiente. Sem chave ou se a chamada falhar, use um modelo de texto e avise na tela. Antes do código de IA, pergunte qual provedor vamos usar.

## Critérios de aceite
- Dado um perfil com causa, público e território iguais aos do edital e orçamento suficiente, então o score é 100.
- Dado causa e público iguais e território não aceito, com orçamento suficiente, então o score é 65 + 15 = 80.
- Dado um edital que exige certidão que a ONG não marcou, então aparece "Falta documento" com o nome.
- Dado um prazo anterior a hoje, então aparece "Encerrado" e não dá para gerar rascunho.
- Dado um campo do perfil vazio, quando gerar o rascunho, então o trecho mostra [PREENCHER].
- Dado um rascunho editado, quando salvar e reabrir, então o texto continua lá.
- Dado um orçamento por atividade, então o total é a soma e há aviso se passar do valor do edital.
- Dada uma proposta movida para "Enviada", então o painel mostra o status e o roteiro de evidências.
- Dado que não há chave ou a IA falha, então o modelo de texto é usado e a tela avisa.
- Dado um texto de edital colado e revisado, então o edital aparece na lista com score e alertas; o que não foi encontrado fica em branco.

## Fora do escopo
Varredura de sites, envio ao financiador, login, vários usuários, upload de arquivos e dados de doadores.

## Como trabalhar
1. Ainda não escreva código. Primeiro confira se esta pasta é o repositório criado a partir do modelo oficial. Se não for, me avise e pare.
2. Crie docs/spec.md, docs/charter.md e docs/prompts.md a partir deste texto, respeitando a estrutura do modelo.
3. Mostre o plano de implementação em passos pequenos, aponte regras ambíguas em vez de decidir sozinho e espere meu OK.
4. Depois do OK, implemente primeiro o fluxo perfil, lista com score e alertas, rascunho, acompanhamento. Depois a leitura de edital.
5. A cada passo, diga como testar e sugira a mensagem do commit.
6. Escreva testes para as regras de score e elegibilidade e rode antes de dizer que está pronto. Diga o que não conseguiu verificar.

```

### #2 — Trocar a stack para React + Vite
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 10:25
```
Sequência de mensagens do chat: "qual linguagem de programcao é boa papra app web acho q a linguagem pode ser react e vite? bom e responsivo?" / "vai ser uma aplicava oweb" / "mas quem vai programar é vc, nao a gnt" / "não precisa seguir a risca, vamos de outro moto"
```

### #3 — Adotar a spec oficial e manter o P0 inteiro
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 11:07
```
Mensagens do chat, em resposta às perguntas sobre a spec oficial: "1 sim / acho q react ta bom / nao corta, de onde vc tirou isso?" e "sem envio automatico para whatsapp"
Contexto anexado: spec_oficial.md (spec v1.0 para aprovação no Gate B, com o questionário spec_3).
```

### #4 — Atualizar a spec oficial (stack com Supabase)
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 11:11
```
Mensagem do chat: "atualizei a spec oficial le ela"
Contexto: Downloads/spec_oficial.md, com a seção 15 decidida pelo time (Vite + React + JavaScript + Supabase).
```

### #5 — Instalar React com TypeScript via Vite em `frontend/` e verificar as configurações
**Ferramenta:** Claude Code (Claude Sonnet 5.5) · **Autor:** Manuela · **Hora:** 11:26
```
Instale no projeto utilizando vite o react e typescript, verifique se o arquivo de configurações que irá aparecer está correto e informe caso a instalação seja um sucesso.
```

### #6 — Entender o desafio e a dor (Explore)
**Ferramenta:** Claude Code · **Autor:** Pedro · **Hora:**
```
Escolhemos o Desafio 2 (Recursos que transformam). Com base no PDF oficial dos
desafios, nos dados sintéticos e nas anotações da apresentação, responda:
qual é a principal dor que vamos resolver? Traga as evidências dos dados
(propostas reprovadas, documentos vencidos, prazos) e o que é esperado da solução.
```

### #7 — Roteiro do líder (Explore)
**Ferramenta:** Claude Code · **Autor:** Pedro · **Hora:**
```
Prepare um plano para mim, como líder, para conduzir a ideação e a discussão
da spec. Que perguntas devo fazer ao time e que respostas devo trazer? Use o
framework do OpenSpec (Explore, Propose, Review, Apply, Archive) para me guiar
e inclua as perguntas que a Manuela levantou.
```

### #8 — Revisar a spec oficial (Review)
**Ferramenta:** Claude Code · **Autor:** Pedro · **Hora:**
```
Revise a spec oficial que a Ana Beatriz escreveu. Confira se o gabarito
(vereditos, Score, ações para destravar e resumo) bate com as regras e com os
CSVs. Aponte contradições, ambiguidades e o que não cabe no tempo do hackathon.
Não reescreva a spec: vamos usar a da Ana Beatriz e só ajustar o necessário.
```

### #9 — Telegram no lugar do WhatsApp (Propose)
**Ferramenta:** Claude Code · **Autor:** Pedro · **Hora:**
```
O WhatsApp não entra agora. O MVP vai usar o Telegram, e o WhatsApp oficial fica
para o futuro. Ajuste a spec: canal, consentimento, regras de envio, critérios de
aceite, custos, riscos e roteiro da demo. O token do bot fica só nos segredos do
servidor, nunca no repositório.
```

### #10 — Revisão final e cobertura (Review)
**Ferramenta:** Claude Code · **Autor:** Pedro · **Hora:**
```
Esta é a nova versão da spec, com a stack decidida (Vite + React + Supabase).
Faça a revisão final, aplique a troca do WhatsApp pelo Telegram nela e verifique
se a spec responde a todas as perguntas do modelo de spec do evento e às 21
perguntas da Manuela. Diga o que falta.
```

### #11 — Um único usuário (Propose)
**Ferramenta:** Claude Code · **Autor:** Pedro · **Hora:**
```
O MVP vai ter um único usuário, não dois perfis. Ajuste escopo, regras de acesso,
máquina de status, critérios de aceite e arquitetura. Deixe vários usuários com
perfis como próximo passo.
```

### #12 — As 4 perguntas da Thais (Review)
**Ferramenta:** Claude Code · **Autor:** Pedro · **Hora:**
```
Responda às 4 perguntas de Review para esta spec:
1. Algum comportamento ainda está ambíguo?
2. Há regra contraditória?
3. Os erros preservam o estado?
4. O escopo cabe na demo das 15h?
Para cada lacuna, sugira um ajuste pequeno.
```

### #13 — Canais de aviso (Propose)
**Ferramenta:** Claude Code · **Autor:** Pedro · **Hora:**
```
Os lembretes de prazo saem pelo Telegram. O e-mail é para o resumo semanal
(uma vez por semana) e para formalização. Ajuste as regras, os critérios de
aceite, a arquitetura e a demo.
```

### #14 — Fechar as lacunas do Review (Propose)
**Ferramenta:** Claude Code · **Autor:** Pedro · **Hora:**
```
Decisões do time sobre o Review:
- "Acompanhar": botão no card que liga e desliga. OK.
- Provedor de e-mail: o Supabase faria essa parte?
- Uma proposta com veredito "Não sei" não pode ir para "Pronta para envio".
- O script de carga só serve para recriar a demo.
Aplique na spec, com critérios de aceite para cada mudança.
```

### #15 — Publicar a spec aprovada
**Ferramenta:** Claude Code · **Autor:** Pedro · **Hora:**
```
Spec aprovada. Suba no repositório como docs/spec.md, junto com os CSVs do
desafio em data/.
```

### #16 — Comentários das mentoras (Propose)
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

### #17 — Criar uma branch com os arquivos do setup do frontend para poderem subir ao repositório
**Ferramenta:** Claude Code (Claude Sonnet 5.5) · **Autor:** Manuela · **Hora:** 11:31
```
faça uma branch para que seja colocado estes arquivos para que possam subir
```

### #18 — Sincronizar com a `main`, adotar TypeScript e criar o módulo de regras
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 11:41
```
Mensagem do chat: "sim, pode fazer e usa typescript"
Contexto: respondia à proposta de (1) descartar a spec local desatualizada e trazer a do Pedro, (2) trazer as branches do GitHub e (3) escolher TypeScript no lugar de JavaScript.
```

### #19 — Foco no back-end: orçamento, status, evidências e lembretes
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 11:49
```
Mensagem do chat: "a gnt vai focar no back"
```

### #20 — Criar nova branch e o design das telas em HTML (fluxo A), baseado na spec
**Ferramenta:** Claude Code (Claude Sonnet 5.5) · **Autor:** Manuela · **Hora:** 11:56
```
Muito bem, crie uma nova branch para realizar as próximas ações: seguindo o fluxo A, um arquivo HTML com o design das telas de acordo com o spec do projeto. Após a criação do arquivo ele irá passar por análise e aprovação da equipe. Leve em consideração que é esperado que as telas sejam simples e de fácil leitura pelo usuário, que não dificulte sua rotina ou sua avaliação dos dados com informações desnecessárias ou poluição visual. As cores devem ser neutras e permitir utilização por horas prolongadas.
```

### #21 — Commitar as regras e criar as migrações do Supabase
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 11:56
```
Mensagens do chat: "a ideia é a publica servir como saas ou como vercel" / "faz o commit e segue com as migrações" / link do painel da organização no Supabase
```

### #22 — Criar versões do design (layouts e paletas) e telas de login com variações
**Ferramenta:** Claude Code (Claude Sonnet 5.5) · **Autor:** Manuela · **Hora:** 12:00
```
Crie mais de uma versão reposicionando elementos, permitindo que seja possível para a equipe mais duas escolhas com paletas de cores diferentes. A troca de padrões deve ser fácil para que a equipe possa avaliar cada uma das versões as comparando, também é necessário que seja criado o design para a tela de login com variações também. Mantendo o design simples e intuitivo. se possível diminuir a quantidade de textos desnecessários na tela e informações pertinentes primeiro.
```

### #23 — Carga dos CSVs com foco em segurança máxima
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 12:01
```
Mensagens do chat: "faz o commit e segue com a carga dos CSVs" / "FOCO NA SEGURANÇA MAXIMA"
```

### #24 — Rascunho da proposta e barreiras da IA
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 12:09
```
Mensagens do chat: "faz o commit e BOTA NA MANY" (branch feat/backend enviada) / "segue com o rascunho TO CONFIANDO EM VC OK"
```

### #25 — Ajustar o design para mobile first
**Ferramenta:** Claude Code (Claude Sonnet 5.5) · **Autor:** Manuela · **Hora:** 12:20
```
Foi instruido pelo líder da equipe que as telas fossem pensadas seguindo a premissa do mobile first. Realize os ajustes necessários para que as versões de avaliação atendam este pedido, lembrando que a leitura no smartphone é diferente de telas maiores e necessita de tamanhos diferentes e responsivos.  A maioria dos usuários utilizará esta solução no celular e não no computador.
```

### #26 — Edge Functions: mudar-status e enviar-lembretes
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 12:28
```
Mensagem do chat: "segue com as edge functions"
Resultado: núcleo testável em supabase/functions/_shared, funções do banco (aplicar_mudanca_status, reservar_envio) e 45 testes novos. Os testes encontraram um defeito de concorrência na reserva de envios, corrigido na mesma hora.
```

### #27 — Edge Functions: telegram-webhook, conectar-telegram e resumo semanal
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 12:36
```
Mensagens do chat: "faz o commit e manda pra feat/backend" / "segue com telegram-webhook e resumo semanal"
Resultado: 3 funções novas (a conectar-telegram foi acrescentada porque o webhook precisa do código gerado no app), 3 funções de banco para o vínculo e 27 testes novos. Os testes pegaram um erro de SQL (coluna ambígua) antes de qualquer deploy.
```

### #28 — Mesclar o main na branch do design e resolver os conflitos
**Ferramenta:** Claude Code (Claude Sonnet 5.5) · **Autor:** Manuela · **Hora:** 12:45
```
faça a mesclagem do main na minha branch, e resolva os conflitos
```

### #29 — gerar-rascunho com o Claude
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 12:50
```
Mensagens do chat: "faz o commit e manda pra feat/backend" / "usa o claude pro rascunho"
Resultado: Edge Function gerar-rascunho (Claude claude-opus-5-5 + plano B por modelo de texto), limite diário de gerações, 3 funções de banco e 21 testes. A decisão do provedor de IA fica registrada aqui: Claude (Anthropic).
```

### #30 — Perguntar se é preciso fazer o push novamente
**Ferramenta:** Claude Code (Claude Sonnet 5.5) · **Autor:** Manuela · **Hora:** 13:00
```
preciso dar push novamente?
```

### #31 — Aplicar as decisões da equipe no design (Capta Certo)
**Ferramenta:** Claude Code (Claude Sonnet 5.5) · **Autor:** Manuela · **Hora:** 13:10
```
A equipe escolheu: - Layout: Gaveta - Login: Dividivo observação, em "destravar", o "libera" deve ser um botão de fato não um link. A paleta de cores será modificada para seguir a mesma paleta de cores da organização Casa da Criança Marcelo Asfora. Além de o nome da solução ser Capta Certo. Caso precise de mais informações basta reconsultar o spec ou fazer perguntas a mim.
```

### #32 — modelo do rascunho: o mais barato do Claude
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 13:10
```
Mensagem do chat: "troca o modelo do rascunho para o Sonnet 5.5, VC TEM CERTEZA? DO SONNETE PRECISAMOS DE ALGO BARATO COMO O GEMINI E COM MUITO CONTEXTO"
Resultado: o modelo passou a ser escolhido pelo segredo MODELO_IA (lista fixa: claude-haiku-5-5, claude-sonnet-5-5, claude-opus-5-5), com padrão Haiku 5.5 (US$ 0,10 / 0,50 por milhão de tokens). Sonnet e Opus continuam a um segredo de distância. 4 testes novos.
```

### #33 — Botão "Marcar como feita" em Destravar, com a data da conclusão
**Ferramenta:** Claude Code (Claude Sonnet 5.5) · **Autor:** Manuela · **Hora:** 13:30
```
Manter o comportamento atual, trocar o texto para "Marcar como feita" e mostrar a data da conclusão. A pergunta da validade fica como segunda etapa, se sobrar tempo.
```

### #34 — Cartão de Destravar clicável, com as OPs a liberar dentro dele
**Ferramenta:** Claude Code (Claude Sonnet 5.5) · **Autor:** Manuela · **Hora:** 13:37
```
Por que as unicas clicaveís são os itens OP? se eles são os que vão ser liberados e não são liberados diretamente, vejo que seria melhor clicar no card em si e dentro dele liberar as OP.
```

### #35 — Paleta de cores do protótipo seguindo a logo
**Ferramenta:** Claude Code (Claude Sonnet 5.5) · **Autor:** Manuela · **Hora:** 13:47
```
Faça com que a paleta de cores do site siga o mesmo padrão de cores da logo.
```

### #36 — Correção do rascunho para cumprir a spec nova (RNF-09 e CA-57)
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 14:00
```
Mensagens do chat: "compara a main com a feat/backend" / "pode começar" / "segue com a correção" / "nao esquece dos prompts"
Resultado: a comparação mostrou que a spec do Pedro agora proíbe dado sensível na IA e o gerar-rascunho ainda enviava nome, cidade, orçamento e valores. Criado privacidade-ia.ts (pacote pseudonimizado com [NOME_OSC], [CIDADE], [UF]; recolocação dos marcadores; limpeza de CNPJ, e-mail, telefone e R$ no texto livre; sem financiador nem valores de projetos anteriores), verificação da resposta sem os valores da OSC, interruptor "Usar IA" (perfil_osc.usar_ia, migração 20261212120500) e 16 testes novos (CA-57). Total: 227 testes.
```

### #37 — Trazer a `main` para a `feat/backend` e abrir o PR
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 14:09
```
Mensagens do chat: "compara a main com a feat/backend" / "faz o merge da main na feat/backend" / "abre o pr"
Resultado: a comparação mostrou conflito só em `docs/spec.md` e `docs/prompts.md` (nenhum arquivo de código). O merge foi feito na `feat/backend` (spec da main mantida, prompts dos dois lados) e o PR #7 foi aberto. O Pedro integrou o back-end pelo PR #8, com os prompts unificados, e fechou o #7.
```

### #38 — Roteiro de teste da P01
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 14:30
```
Mensagens do chat: "monta o roteiro de teste da P01" / "termina o roteiro da P01" / "faz a branch nova e abre o pr do roteiro"
Resultado: script `frontend/scripts/roteiro-p01.ts` (`npm run roteiro:p01`) que faz 15 passos contra o Supabase com a chave publicável e o login de um usuário comum, e um modo `--completo` (confirmando o host) que leva a P01 até "Pronta para envio"; guia em `docs/roteiro-teste-p01.md`. Testado contra um servidor falso local; ainda não contra o Supabase real.
```

### #39 — Regra do painel (CA-42)
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 14:28
```
Mensagens do chat: "monta o passo a passo do supabase" (com a lista de prioridades da revisão colada) / "começa pelo CA-42 do painel"
Resultado: `frontend/src/regras/painel.ts` (`montarPainel`): função pura que devolve os itens do painel na ordem da spec (🔴 atrasado, 🟠 até 7 dias, 🟡 até 30 dias, avisos sem data), com documentos vencidos ou a vencer, inscrições de oportunidades acompanhadas ou com proposta ativa, prestações de contas com o roteiro de evidências, propostas sem oportunidade/responsável, botão de ação por item, linhas do "Enviar no Telegram" e "Tudo em dia por aqui.". 25 testes novos reproduzem o CA-42 de 12/12/2026 (Estadual vencida, FGTS em 8 dias, P03 em 19 dias, aviso da P02, OP01 fora), o CA-45 e o CA-38. Total: 252 testes.
```

### #40 — Sass no CSS e telas ligadas ao banco
**Ferramenta:** Claude Code (Claude Sonnet 5.5) · **Autor:** Manuela · **Hora:** 14:33
```
Baseado no design do arquivo telas.html, utilize a tecnologia de sass para o css da aplicação. Analise os arquivos que já temos de backend e utilize estas informações para compor e vincular as telas para que interajam com o banco de dados. Caso tenha alguma dúvida pode perguntar.
```

### #41 — Entender o projeto e o Desafio 2 (Explore)
**Ferramenta:** Claude Code (Claude Opus 5.5) · **Autor:** Ana Beatriz · **Hora:**
```
Leia, estude e compreenda o projeto atual para ter o contexto do hackathon. Vamos ficar
com a parte de resolução de problemas. É um hackathon de projeto social. A pasta
/desafios tem os PDFs com o contexto das ONGs e dos desafios; escolhemos o 2. Estude
esse. Entre no contexto: nossa parte é a entrega "spec.md com critérios Dado/Quando/Então".
```

### #42 — Resumo do desafio (Explore)
**Ferramenta:** Claude Code (Claude Opus 5.5) · **Autor:** Ana Beatriz · **Hora:**
```
Apenas leia e estude o projeto. Me passe um resumo fácil de entender: o que é o desafio,
o que eles querem e quais são os requisitos.
```

### #43 — Ler os dados do desafio (Explore)
**Ferramenta:** Claude Code (Claude Opus 5.5) · **Autor:** Ana Beatriz · **Hora:**
```
Agora leia e estude também a pasta /desafios/Desafio2_Recursos_que_transformam.
```

### #44 — Decisões em aberto, pensando no usuário (Explore)
**Ferramenta:** Claude Code (Claude Opus 5.5) · **Autor:** Ana Beatriz · **Hora:**
```
Responda a essas decisões com o que você imagina que seja ideal, sempre pensando no
usuário. Decisões tomadas: será uma aplicação web, com envio de notificação oficial por
e-mail e um aviso por WhatsApp. Ainda estamos decidindo a integração com o WhatsApp,
porque o ideal é ter baixo custo: procure a opção mais barata e verifique a viabilidade.
```

### #45 — Quem recebe, login e consulta pelo WhatsApp (Explore)
**Ferramenta:** Claude Code (Claude Opus 5.5) · **Autor:** Ana Beatriz · **Hora:**
```
Quem recebe: podemos incluir isso no app web, com um lugar para isso. Login: por
usuário. A integração com o WhatsApp seria viável para consultar também, além das
notificações?
```

### #46 — Escrever a spec para produção (Propose)
**Ferramenta:** Claude Code (Claude Opus 5.5) · **Autor:** Ana Beatriz · **Hora:**
```
Sim. Monte a spec para partirmos para a produção do site. Mantenha as regras de negócio
corretas e bem definidas. Precisa ser uma aplicação escalável, de fácil manutenção e o
mais simples possível para o usuário final.
```

### #47 — Comparar as 3 specs e gerar a oficial (Review)
**Ferramenta:** Claude Code (Claude Opus 5.5) · **Autor:** Ana Beatriz · **Hora:**
```
Compare os 3 arquivos de spec da pasta docs para fecharmos essa parte e irmos para o
desenvolvimento com a melhor regra possível. Compare, entenda os prós e contras de cada
um e gere uma spec oficial para o time aprovar.
```

### #48 — Stack Vite + React + JS (Propose)
**Ferramenta:** Claude Code (Claude Opus 5.5) · **Autor:** Ana Beatriz · **Hora:**
```
Altere a arquitetura da spec oficial. Não quero usar Python + Django; pensei em
Vite + React + JS.
```

### #49 — Subir o banco no Supabase para o deploy na Vercel
**Ferramenta:** Claude Code (Claude Opus 5.5) · **Autor:** Ana Beatriz · **Hora:**
```
Como faço para subir o banco no Supabase para o deploy do app na Vercel?
```

### #50 — Nome da organização no Supabase
**Ferramenta:** Claude Code (Claude Opus 5.5) · **Autor:** Ana Beatriz · **Hora:**
```
O nome da organização entra em algum lugar? Ou posso usar o da minha conta?
```

### #51 — O que passar ao dev pelo painel do Supabase
**Ferramenta:** Claude Code (Claude Opus 5.5) · **Autor:** Ana Beatriz · **Hora:**
```
Estou na página Data API do painel do projeto no Supabase. Onde clico para passar as
informações necessárias ao dev responsável?
```

### #52 — Montar o histórico de prompts da spec
**Ferramenta:** Claude Code (Claude Opus 5.5) · **Autor:** Ana Beatriz · **Hora:**
```
Preciso registrar no docs/prompts.md os prompts que usei para escrever a spec oficial do
Desafio 2 (Capta Certo). Releia esta conversa e monte o histórico em ordem cronológica,
no formato da tabela e dos prompts completos. Use só os prompts que eu realmente enviei,
limpando a redação; um prompt por etapa importante; deixe a hora vazia quando não
souber; não inclua chaves, senhas, e-mails nem dados pessoais.
```

### #53 — Entender o pedido de registro
**Ferramenta:** Claude Code (Claude Opus 5.5) · **Autor:** Ana Beatriz · **Hora:**
```
Mas o que ele quis dizer com essa mensagem?
```

### #54 — Atualizar o prompts.md
**Ferramenta:** Claude Code (Claude Opus 5.5) · **Autor:** Ana Beatriz · **Hora:**
```
Entre no fibra-social/docs e atualize os prompts para inserir os desta conversa.
Me mostre antes de escrever.
```

### #55 — Comando npm run dev:simulado
**Ferramenta:** Claude Code (Claude Sonnet 5.5) · **Autor:** Manuela · **Hora:** 14:57
```
sim, transforme em npm run dev:simulado, esse comando sobrescreve o normal?
```

### #56 — README com funcionalidades e comandos
**Ferramenta:** Claude Code (Claude Sonnet 5.5) · **Autor:** Manuela · **Hora:** 15:01
```
atualiza o readme da aplicação com as funcionalidades e os comandos necessários para a execução do programa.
```

### #72 — Colocar o Supabase no ar: migrações, conferência do banco e comandos da carga
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 15:00
```
Mensagens do chat: "cade a oprra do suabase? ja ta pronto ?" / "oq precisa?" / "nos q aplicamos o migracoes do supabase?" / "RODAMOS O SCHEMA FALTA OQ DENTRO DA MIGRATION?" / "PRECISAMOS RODAR TODAS AS MIGRATIONS?" / "rodei, confere ai" / "passa os comandos da carga"
Resultado: conferência só de leitura, com a chave pública, do estado do projeto. Achado: só a migração 1 (schema) tinha rodado; a 2 (RLS e permissões) e as 3 a 6 faltavam, e as tabelas estavam abertas ao anon (vazias, sem vazamento). Gerado um bloco único com as migrações 2 a 6 (supabase-restante-2-a-6.sql) e, depois que a usuária rodou, confirmado: o anon recebe "permission denied" em todas as tabelas e as colunas/tabelas novas (usar_ia, publico_descricao, uso_ia, telegram_codigos) existem. Faltam: desligar o cadastro público, trocar a chave secreta que vazou e rodar a carga. Passados os comandos da carga (variáveis só no terminal, Read-Host para a chave e a senha). Nenhuma chave foi usada ou gravada.
```

### #73 — Prompts para o Claude Code e o Claude in Chrome aplicarem o banco e cuidarem das chaves
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 15:00
```
Mensagens do chat: "monta o p´romt pro claude codde" / "MONTA O PROMT PRO CLAUDE FAZER NO CHROME" / "MONTA O PROMT PRA RODAR NO CHROME"
Resultado: três prompts prontos para colar. (1) Claude Code: aplicar as migrações com a CLI do Supabase, publicar as 6 funções com --use-api, conferir com a chave pública, carga e roteiro da P01; login, senha do banco e chaves ficam no terminal da usuária. (2) Claude in Chrome: colar o SQL do clipboard no SQL Editor e rodar, conferir as tabelas e desligar o cadastro público. (3) Claude in Chrome: desligar o cadastro público e trocar a chave secreta que vazou, em duas etapas com confirmação. Em todos: o agente nunca lê, copia ou repete chaves, senhas ou tokens, e para se algo não bater. O SQL vem do repositório (supabase/migrations), sem digitar nada à mão.
```

### #74 — Preparar a Vercel: prompt para o Claude in Chrome e conferência do repositório
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 15:20
```
Mensagens do chat: "prepara o vercel enquanto isso" / "monta o prompt pro claude in code"
Resultado: conferido que frontend/vercel.json já traz o redirecionamento para o index.html e os cabeçalhos de segurança (CSP só com 'self' e *.supabase.co, HSTS, X-Frame-Options) e que o build não tem script inline, então a CSP não quebra o app. Montado o prompt para o Claude in Chrome criar o projeto na Vercel (raiz frontend, Vite, build npm run build, saída dist, só as duas variáveis públicas VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY, sem nenhuma chave secreta) e devolver o endereço de produção. Depois do deploy: ORIGENS_PERMITIDAS e APP_URL das funções com esse endereço.
```

### #75 — Carga dos dados e teste do login no Supabase real
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 15:35
```
Mensagens do chat: "ENTAO TESTA" / "RODA PORRA ... EU AUTORIZO" / "ONDE TA A CHAVE" / "roda na merda do powershell"
Resultado: a chave secreta e a senha ficaram só no terminal (guardadas criptografadas para o usuário do Windows, fora do OneDrive, apagadas depois); a senha da conta de demonstração foi gerada aleatoriamente e guardada num arquivo local, sem ir ao chat. A primeira tentativa falhou porque a chave guardada era a publishable (401 "Invalid API key"); com a chave secreta certa a carga rodou: 1 organização, 1 membro, 1 perfil, 9 documentos, 18 oportunidades, 4 propostas, 8 evidências, 6 projetos do histórico, 9 indicadores e 1 configuração de avisos. Login do usuário de demonstração e RLS confirmados no Supabase real. Aviso registrado: a chave usada passou pelo chat e deve ser apagada no painel; a chave "default" antiga continua ativa por decisão da usuária.
```

### #76 — Publicar as 6 Edge Functions e refazer o roteiro da P01
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 15:50
```
Mensagens do chat: "monta o passo a passo das funções" (e os erros colados do terminal)
Resultado: passo a passo com a CLI do Supabase 3.6.0 sem `link` (flag --remote=<ref>), segredos MODELO_IA, DATA_REFERENCIA e ORIGENS_PERMITIDAS (sem nenhuma chave sensível) e deploy com --use-api; --no-verify-jwt só em enviar-lembretes, enviar-resumo-semanal e telegram-webhook. Teste de risco aprovado: a CLI enviou junto os arquivos de frontend/src/regras, sem precisar copiá-los. As 6 funções publicadas; sem login respondem 401. Roteiro da P01 refeito no Supabase real: 13 passos ✔ e 2 avisos (a IA não escreveu seção por falta de ANTHROPIC_API_KEY; 10 [PREENCHER] esperados).
```

### #77 — Publicar o app na Vercel e liberar o endereço nas funções (CORS)
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 16:00
```
Mensagens do chat: "roda o prompt da vercel" / "passa o endereço do deploy" (e o erro de build colado)
Resultado: sem o Claude in Chrome na sessão, a publicação foi pela CLI da Vercel (projeto fibra-social, time social-fiber, só as duas variáveis públicas VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY). O build falhou porque só a pasta frontend era enviada e as telas importam supabase/functions/_shared; corrigido na configuração do projeto (raiz frontend, incluindo arquivos de fora dela) e publicado a partir da raiz do repositório. Endereço de produção: https://fibra-social.vercel.app. ORIGENS_PERMITIDAS e APP_URL das funções atualizados com esse endereço; CORS conferido (origem do app aceita, site estranho recebe 403). Sem deploy automático (a conta da Vercel ainda não tem a conexão com o GitHub). Nenhuma chave secreta na Vercel.
```

### #78 — Testar login e rascunho no app publicado e mensagem ao Pedro sobre a chave da IA
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 16:05
```
Mensagens do chat: "testa o login e o rascunho no app publicado" / "manda o prompt da ia pro pedro" / "ela ia ficar local mesmo por enquanto, mas ja ta bom"
Resultado: sem navegador na sessão, o fluxo foi reproduzido com a origem do app publicado: o pacote traz a URL e a chave públicas e nenhuma chave secreta (a sequência sb_secret_ achada é só código da biblioteca); login 200; o usuário vê as 4 propostas e as 18 oportunidades; gerar-rascunho com preflight 204 e chamada 200, 9 seções, aviso "Rascunho gerado sem IA", 10 [PREENCHER] e nenhum marcador de privacidade sobrando. Escrita a mensagem para o Pedro com o prompt fixo da IA (rascunho-ia.ts) e a pergunta de quem fornece a chave da Anthropic; decisão: a IA fica de fora por enquanto e a demonstração usa o modelo de texto. Não testada a tela em navegador nem a escrita real do Claude.
```
