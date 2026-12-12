# Histórico de prompts

> Todo código foi gerado por IA. Registro dos prompts: #1 e #13 a #22 são da Manuela (desenvolvimento, branch e design das telas); #2 a #12 são do Pedro (revisão e fechamento da spec). Os prompts da spec-base da Ana Beatriz serão acrescentados.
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


---

## Prompts do João Marcelo (back-end)

Numeração própria (prefixo J), porque o histórico acima foi montado por outras pessoas da equipe. O prompt J5 do João (instalar React com TypeScript) é o mesmo que o #1 da Manuela acima e por isso não se repete aqui.

| # | Hora | Quem | Ferramenta | Objetivo | Resultado |
|---|---|---|---|---|---|
| J1 | 09:51 | João Marcelo | Claude Code | Definir o desafio, as regras, o MVP e o modo de trabalho; conferir o repositório e criar os documentos | Repositório conferido (é o modelo oficial); spec, charter e este registro criados; plano e dúvidas pendentes de OK |
| J2 | 10:25 | João Marcelo | Claude Code | Trocar a stack de Python/Streamlit para React + Vite (aplicação web) | Spec e charter atualizados para React + Vite + TypeScript; plano revisado, aguardando OK |
| J3 | 11:07 | João Marcelo | Claude Code | Adotar a spec oficial v1.0 como fonte da verdade, manter o P0 inteiro, usar React e não enviar WhatsApp automático | `docs/spec.md` substituído pela spec oficial (seção 15 ajustada para React + Node); charter atualizado |
| J4 | 11:11 | João Marcelo | Claude Code | Atualizar a spec oficial: stack Vite + React + JavaScript com Supabase | `docs/spec.md` substituído pela versão atualizada (back-end gerenciado, RLS, Edge Functions) |
| J6 | 11:41 | João Marcelo | Claude Code | Sincronizar com a `main`, adotar TypeScript e criar o módulo de regras com testes | `frontend/src/regras/` (normalização, elegibilidade R-01 a R-09, Score, ações para destravar, resumo do dia) e 31 testes do gabarito e dos critérios CA-01 a CA-26; build, lint e testes passando |
| J7 | 11:49 | João Marcelo | Claude Code | Foco no back-end: regras de orçamento, status, evidências e lembretes | `frontend/src/regras/` ganhou orcamento, status, evidencias e lembretes, com 29 testes (CA-34 a CA-45); 60 testes no total; build e lint passando |
| J8 | 11:56 | João Marcelo | Claude Code | Commitar as regras e criar as migrações do Supabase (tabelas, RLS e permissões) | `supabase/migrations/` (schema e RLS) e 13 testes num Postgres em memória (PGlite): isolamento por organização, status só pelo servidor, anon sem acesso, sem envio duplicado; `.env.example` atualizado |
| J9 | 12:01 | João Marcelo | Claude Code | Commitar as migrações, fazer a carga dos CSVs e reforçar a segurança | Migrações endurecidas (chaves compostas por organização, privilégios padrão fechados, limites), carga dos CSVs com travas e testada num Postgres em memória, cabeçalhos de segurança (`vercel.json`), login endurecido no config, `docs/seguranca.md`; 92 testes |
| J10 | 12:09 | João Marcelo | Claude Code | Rascunho da proposta (modelo de texto) e barreiras para a IA | `rascunho.ts` (9 seções, [PREENCHER], fonte entre parênteses, nunca soma programas) e `rascunho-ia.ts` (prompt seguro e validação da resposta da IA: números inventados, frases proibidas, prompt injection); 22 testes novos (CA-27 a CA-33); 114 testes no total |
| J11 | 12:28 | João Marcelo | Claude Code | Edge Functions: mudar-status e enviar-lembretes | núcleo testável em supabase/functions/_shared, funções do banco (aplicar_mudanca_status, reservar_envio) e 45 testes novos. Os testes encontraram um defeito de concorrência na reserva de envios, corrigido na mesma hora. |
| J12 | 12:36 | João Marcelo | Claude Code | Edge Functions: telegram-webhook, conectar-telegram e resumo semanal | 3 funções novas (a conectar-telegram foi acrescentada porque o webhook precisa do código gerado no app), 3 funções de banco para o vínculo e 27 testes novos. Os testes pegaram um erro de SQL (coluna ambígua) antes de qualquer deploy. |
| J13 | 12:50 | João Marcelo | Claude Code | gerar-rascunho com o Claude | Edge Function gerar-rascunho (Claude claude-opus-5-5 + plano B por modelo de texto), limite diário de gerações, 3 funções de banco e 21 testes. A decisão do provedor de IA fica registrada aqui: Claude (Anthropic). |
| J14 | 13:10 | João Marcelo | Claude Code | modelo do rascunho: o mais barato do Claude | o modelo passou a ser escolhido pelo segredo MODELO_IA (lista fixa: claude-haiku-5-5, claude-sonnet-5-5, claude-opus-5-5), com padrão Haiku 5.5 (US$ 0,10 / 0,50 por milhão de tokens). Sonnet e Opus continuam a um segredo de distância. 4 testes novos. |
| J15 | 14:00 | João Marcelo | Claude Code | Correção do rascunho para cumprir a spec nova (RNF-09 e CA-57) | a comparação mostrou que a spec do Pedro agora proíbe dado sensível na IA e o gerar-rascunho ainda enviava nome, cidade, orçamento e valores. Criado privacidade-ia.ts (pacote pseudonimizado com [NOME_OSC], [CIDADE], [UF]; recolocação dos marcadores; limpeza de CNPJ, e-mail, telefone e R$ no texto livre; sem financiador nem valores de projetos anteriores), verificação da resposta sem os valores da OSC, interruptor "Usar IA" (perfil_osc.usar_ia, migração 20261212120500) e 16 testes novos (CA-57). Total: 227 testes. |
| J16 | 14:09 | João Marcelo | Claude Code | Trazer a `main` para a `feat/backend` e resolver os conflitos de documentação | Conflitos só em `docs/spec.md` (ficou a versão do Pedro, que já tinha o TypeScript e mais) e `docs/prompts.md` (os dois históricos foram mantidos; os do João ganharam o prefixo J). Nenhum arquivo de código em conflito. |

### Prompts completos (João Marcelo)

### J1 — Definir o desafio, as regras, o MVP e o modo de trabalho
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

### J2 — Trocar a stack para React + Vite
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 10:25
```
Sequência de mensagens do chat: "qual linguagem de programcao é boa papra app web acho q a linguagem pode ser react e vite? bom e responsivo?" / "vai ser uma aplicava oweb" / "mas quem vai programar é vc, nao a gnt" / "não precisa seguir a risca, vamos de outro moto"
```

### J3 — Adotar a spec oficial e manter o P0 inteiro
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 11:07
```
Mensagens do chat, em resposta às perguntas sobre a spec oficial: "1 sim / acho q react ta bom / nao corta, de onde vc tirou isso?" e "sem envio automatico para whatsapp"
Contexto anexado: spec_oficial.md (spec v1.0 para aprovação no Gate B, com o questionário spec_3).
```

### J4 — Atualizar a spec oficial (stack com Supabase)
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 11:11
```
Mensagem do chat: "atualizei a spec oficial le ela"
Contexto: Downloads/spec_oficial.md, com a seção 15 decidida pelo time (Vite + React + JavaScript + Supabase).
```

### J6 — Sincronizar com a `main`, adotar TypeScript e criar o módulo de regras
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 11:41
```
Mensagem do chat: "sim, pode fazer e usa typescript"
Contexto: respondia à proposta de (1) descartar a spec local desatualizada e trazer a do Pedro, (2) trazer as branches do GitHub e (3) escolher TypeScript no lugar de JavaScript.
```

### J7 — Foco no back-end: orçamento, status, evidências e lembretes
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 11:49
```
Mensagem do chat: "a gnt vai focar no back"
```

### J8 — Commitar as regras e criar as migrações do Supabase
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 11:56
```
Mensagens do chat: "a ideia é a publica servir como saas ou como vercel" / "faz o commit e segue com as migrações" / link do painel da organização no Supabase
```

### J9 — Carga dos CSVs com foco em segurança máxima
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 12:01
```
Mensagens do chat: "faz o commit e segue com a carga dos CSVs" / "FOCO NA SEGURANÇA MAXIMA"
```

### J10 — Rascunho da proposta e barreiras da IA
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 12:09
```
Mensagens do chat: "faz o commit e BOTA NA MANY" (branch feat/backend enviada) / "segue com o rascunho TO CONFIANDO EM VC OK"
```

### J11 — Edge Functions: mudar-status e enviar-lembretes
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 12:28
```
Mensagem do chat: "segue com as edge functions"
Resultado: núcleo testável em supabase/functions/_shared, funções do banco (aplicar_mudanca_status, reservar_envio) e 45 testes novos. Os testes encontraram um defeito de concorrência na reserva de envios, corrigido na mesma hora.
```

### J12 — Edge Functions: telegram-webhook, conectar-telegram e resumo semanal
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 12:36
```
Mensagens do chat: "faz o commit e manda pra feat/backend" / "segue com telegram-webhook e resumo semanal"
Resultado: 3 funções novas (a conectar-telegram foi acrescentada porque o webhook precisa do código gerado no app), 3 funções de banco para o vínculo e 27 testes novos. Os testes pegaram um erro de SQL (coluna ambígua) antes de qualquer deploy.
```

### J13 — gerar-rascunho com o Claude
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 12:50
```
Mensagens do chat: "faz o commit e manda pra feat/backend" / "usa o claude pro rascunho"
Resultado: Edge Function gerar-rascunho (Claude claude-opus-5-5 + plano B por modelo de texto), limite diário de gerações, 3 funções de banco e 21 testes. A decisão do provedor de IA fica registrada aqui: Claude (Anthropic).
```

### J14 — modelo do rascunho: o mais barato do Claude
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 13:10
```
Mensagem do chat: "troca o modelo do rascunho para o Sonnet 5.5, VC TEM CERTEZA? DO SONNETE PRECISAMOS DE ALGO BARATO COMO O GEMINI E COM MUITO CONTEXTO"
Resultado: o modelo passou a ser escolhido pelo segredo MODELO_IA (lista fixa: claude-haiku-5-5, claude-sonnet-5-5, claude-opus-5-5), com padrão Haiku 5.5 (US$ 0,10 / 0,50 por milhão de tokens). Sonnet e Opus continuam a um segredo de distância. 4 testes novos.
```

### J15 — Correção do rascunho para cumprir a spec nova (RNF-09 e CA-57)
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 14:00
```
Mensagens do chat: "compara a main com a feat/backend" / "pode começar" / "segue com a correção" / "nao esquece dos prompts"
Resultado: a comparação mostrou que a spec do Pedro agora proíbe dado sensível na IA e o gerar-rascunho ainda enviava nome, cidade, orçamento e valores. Criado privacidade-ia.ts (pacote pseudonimizado com [NOME_OSC], [CIDADE], [UF]; recolocação dos marcadores; limpeza de CNPJ, e-mail, telefone e R$ no texto livre; sem financiador nem valores de projetos anteriores), verificação da resposta sem os valores da OSC, interruptor "Usar IA" (perfil_osc.usar_ia, migração 20261212120500) e 16 testes novos (CA-57). Total: 227 testes.
```

### J16 — Trazer a `main` para a `feat/backend` e resolver os conflitos de documentação
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 14:09
```
Mensagens do chat: "compara a main com a feat/backend" / "faz o merge da main na feat/backend"
Resultado: Conflitos só em `docs/spec.md` (ficou a versão do Pedro, que já tinha o TypeScript e mais) e `docs/prompts.md` (os dois históricos foram mantidos; os do João ganharam o prefixo J). Nenhum arquivo de código em conflito.
```

### J17 — Roteiro de teste da P01
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 14:30
```
Mensagens do chat: "monta o roteiro de teste da P01" / "ara porra termina o rojeot fica nesse teste"
Resultado: script frontend/scripts/roteiro-p01.ts (npm run roteiro:p01) que faz 15 passos contra o Supabase com a chave publicável e o login de um usuário comum, e um modo --completo (confirmando o host) que leva a P01 até "Pronta para envio"; guia em docs/roteiro-teste-p01.md. O script foi testado contra um servidor falso local; ainda não foi testado contra o Supabase real.
```
