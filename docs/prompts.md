# Histórico de prompts

> Todo código foi gerado por IA. Registro em ordem cronológica.

| # | Hora | Quem | Ferramenta | Objetivo | Resultado |
|---|---|---|---|---|---|
| 1 | 09:51 | João Marcelo | Claude Code | Definir o desafio, as regras, o MVP e o modo de trabalho; conferir o repositório e criar os documentos | Repositório conferido (é o modelo oficial); spec, charter e este registro criados; plano e dúvidas pendentes de OK |
| 2 | 10:25 | João Marcelo | Claude Code | Trocar a stack de Python/Streamlit para React + Vite (aplicação web) | Spec e charter atualizados para React + Vite + TypeScript; plano revisado, aguardando OK |
| 3 | 11:07 | João Marcelo | Claude Code | Adotar a spec oficial v1.0 como fonte da verdade, manter o P0 inteiro, usar React e não enviar WhatsApp automático | `docs/spec.md` substituído pela spec oficial (seção 15 ajustada para React + Node); charter atualizado |
| 4 | 11:11 | João Marcelo | Claude Code | Atualizar a spec oficial: stack Vite + React + JavaScript com Supabase | `docs/spec.md` substituído pela versão atualizada (back-end gerenciado, RLS, Edge Functions) |
| 5 | 11:26 | Manuela | Claude Code (Claude Sonnet 5.5) | Instalar React com TypeScript via Vite em `frontend/` e verificar as configurações | Sucesso: `npm install` sem vulnerabilidades; `npm run build`, `npm run lint` e servidor de desenvolvimento (HTTP 200) verificados |
| 6 | 11:41 | João Marcelo | Claude Code | Sincronizar com a `main`, adotar TypeScript e criar o módulo de regras com testes | `frontend/src/regras/` (normalização, elegibilidade R-01 a R-09, Score, ações para destravar, resumo do dia) e 31 testes do gabarito e dos critérios CA-01 a CA-26; build, lint e testes passando |
| 7 | 11:49 | João Marcelo | Claude Code | Foco no back-end: regras de orçamento, status, evidências e lembretes | `frontend/src/regras/` ganhou orcamento, status, evidencias e lembretes, com 29 testes (CA-34 a CA-45); 60 testes no total; build e lint passando |
| 8 | 11:56 | João Marcelo | Claude Code | Commitar as regras e criar as migrações do Supabase (tabelas, RLS e permissões) | `supabase/migrations/` (schema e RLS) e 13 testes num Postgres em memória (PGlite): isolamento por organização, status só pelo servidor, anon sem acesso, sem envio duplicado; `.env.example` atualizado |
| 9 | 12:01 | João Marcelo | Claude Code | Commitar as migrações, fazer a carga dos CSVs e reforçar a segurança | Migrações endurecidas (chaves compostas por organização, privilégios padrão fechados, limites), carga dos CSVs com travas e testada num Postgres em memória, cabeçalhos de segurança (`vercel.json`), login endurecido no config, `docs/seguranca.md`; 92 testes |
| 10 | 12:09 | João Marcelo | Claude Code | Rascunho da proposta (modelo de texto) e barreiras para a IA | `rascunho.ts` (9 seções, [PREENCHER], fonte entre parênteses, nunca soma programas) e `rascunho-ia.ts` (prompt seguro e validação da resposta da IA: números inventados, frases proibidas, prompt injection); 22 testes novos (CA-27 a CA-33); 114 testes no total |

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

### #6 — Sincronizar com a `main`, adotar TypeScript e criar o módulo de regras
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 11:41
```
Mensagem do chat: "sim, pode fazer e usa typescript"
Contexto: respondia à proposta de (1) descartar a spec local desatualizada e trazer a do Pedro, (2) trazer as branches do GitHub e (3) escolher TypeScript no lugar de JavaScript.
```

### #7 — Foco no back-end: orçamento, status, evidências e lembretes
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 11:49
```
Mensagem do chat: "a gnt vai focar no back"
```

### #8 — Commitar as regras e criar as migrações do Supabase
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 11:56
```
Mensagens do chat: "a ideia é a publica servir como saas ou como vercel" / "faz o commit e segue com as migrações" / link do painel da organização no Supabase
```

### #9 — Carga dos CSVs com foco em segurança máxima
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 12:01
```
Mensagens do chat: "faz o commit e segue com a carga dos CSVs" / "FOCO NA SEGURANÇA MAXIMA"
```

### #10 — Rascunho da proposta e barreiras da IA
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 12:09
```
Mensagens do chat: "faz o commit e BOTA NA MANY" (branch feat/backend enviada) / "segue com o rascunho TO CONFIANDO EM VC OK"
```

### #11 — Edge Functions: mudar-status e enviar-lembretes
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 12:28
```
Mensagem do chat: "segue com as edge functions"
Resultado: núcleo testável em supabase/functions/_shared, funções do banco (aplicar_mudanca_status, reservar_envio) e 45 testes novos. Os testes encontraram um defeito de concorrência na reserva de envios, corrigido na mesma hora.
```

### #12 — Edge Functions: telegram-webhook, conectar-telegram e resumo semanal
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 12:36
```
Mensagens do chat: "faz o commit e manda pra feat/backend" / "segue com telegram-webhook e resumo semanal"
Resultado: 3 funções novas (a conectar-telegram foi acrescentada porque o webhook precisa do código gerado no app), 3 funções de banco para o vínculo e 27 testes novos. Os testes pegaram um erro de SQL (coluna ambígua) antes de qualquer deploy.
```

### #13 — gerar-rascunho com o Claude
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 12:50
```
Mensagens do chat: "faz o commit e manda pra feat/backend" / "usa o claude pro rascunho"
Resultado: Edge Function gerar-rascunho (Claude claude-opus-5-5 + plano B por modelo de texto), limite diário de gerações, 3 funções de banco e 21 testes. A decisão do provedor de IA fica registrada aqui: Claude (Anthropic).
```

### #14 — modelo do rascunho: o mais barato do Claude
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 13:10
```
Mensagem do chat: "troca o modelo do rascunho para o Sonnet 5.5, VC TEM CERTEZA? DO SONNETE PRECISAMOS DE ALGO BARATO COMO O GEMINI E COM MUITO CONTEXTO"
Resultado: o modelo passou a ser escolhido pelo segredo MODELO_IA (lista fixa: claude-haiku-5-5, claude-sonnet-5-5, claude-opus-5-5), com padrão Haiku 5.5 (US$ 0,10 / 0,50 por milhão de tokens). Sonnet e Opus continuam a um segredo de distância. 4 testes novos.
```

### #15 — Correção do rascunho para cumprir a spec nova (RNF-09 e CA-57)
**Ferramenta:** Claude Code · **Autor:** João Marcelo · **Hora:** 14:00
```
Mensagens do chat: "compara a main com a feat/backend" / "pode começar" / "segue com a correção" / "nao esquece dos prompts"
Resultado: a comparação mostrou que a spec do Pedro agora proíbe dado sensível na IA e o gerar-rascunho ainda enviava nome, cidade, orçamento e valores. Criado privacidade-ia.ts (pacote pseudonimizado com [NOME_OSC], [CIDADE], [UF]; recolocação dos marcadores; limpeza de CNPJ, e-mail, telefone e R$ no texto livre; sem financiador nem valores de projetos anteriores), verificação da resposta sem os valores da OSC, interruptor "Usar IA" (perfil_osc.usar_ia, migração 20261212120500) e 16 testes novos (CA-57). Total: 227 testes.
```
