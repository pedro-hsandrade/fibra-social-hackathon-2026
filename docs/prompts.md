# Histórico de prompts

> Todo código foi gerado por IA. Registro dos prompts: #1 e #13 a #16 são da Manuela (desenvolvimento, branch e design das telas); #2 a #12 são do Pedro (revisão e fechamento da spec). Os prompts da spec-base da Ana Beatriz serão acrescentados.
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
