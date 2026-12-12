# Custos do Capta Certo: revisão com o projeto como está (v1)

> 12/12/2026, ~15h. Revisado contra a `main` (commit a442e5e): spec, charter, `docs/seguranca.md`, `frontend/vercel.json` e o código das Edge Functions.
> Os detalhes do WhatsApp estão no anexo, no fim deste documento. Câmbio: US$ 1 ≈ R$ 5,68.
> Todo número da OSC é **do cenário do desafio** (perfil sintético).

## 1. O que o projeto usa de fato (conferido no repositório)

| Peça | O que o código mostra | Custo |
|---|---|---|
| Front-end | Vite + React. `frontend/vercel.json` mostra que a hospedagem escolhida é a **Vercel** | R$ 0 no plano gratuito (ver risco 2) |
| Supabase | 6 migrações (banco + RLS), 6 Edge Functions, Auth com 1 usuário, agendador (`pg_cron`) ainda **sem migração**: será configurado no painel | R$ 0 no gratuito; **US$ 25 ≈ R$ 142/mês** no Pro |
| E-mail (Resend) | Resumo semanal e formalização (funções `enviar-resumo-semanal` e `mudar-status`) | R$ 0 (3.000/mês e 100/dia; usamos dezenas) |
| Telegram | `telegram-webhook` e `conectar-telegram`. **Só na demo** | R$ 0 |
| WhatsApp | **Não está no código.** É o modelo final; entra como novo canal atrás da mesma interface (RNF-07) | ≈ R$ 1,40 a R$ 1,54/mês (40 avisos); até R$ 1,93 com +25% em 2027 |
| IA (rascunho) | Claude Haiku por padrão, **limite de 30 gerações por dia** por organização, interruptor "Usar IA" | **Fora do levantamento** (decisão do time). O código limita o gasto e, desligada, custa zero |

## 2. Resumo para o slide e o charter

| | Valor |
|---|---|
| **Construir (uma vez)** | Hackathon: até ~29 h do time (teto; medir o real). Implantação na OSC: ~3 a 5 h *(estimativa)*, mais 4 a 8 h para integrar o WhatsApp |
| **Manter, plano gratuito** | **≈ R$ 1,50/mês** (só WhatsApp) + ~2 h/mês da coordenação + ~1 a 2 h/mês de voluntário de TI |
| **Manter, sem risco de pausa** | **≈ R$ 144/mês** (Supabase Pro + WhatsApp) |
| **Faixa para falar** | **De ≈ R$ 1,50 a ≈ R$ 144 por mês**, conforme a OSC aceite ou não a pausa do banco gratuito |

## 3. Onde os documentos do time não batem (corrigir antes da entrega)

| Documento | O que diz | O que deveria dizer |
|---|---|---|
| **Charter (`main`)** | "De R$ 0 a cerca de R$ 50 por mês"; "IA opcional: [PREENCHER]" | "De ≈ R$ 1,50 a ≈ R$ 144 por mês"; IA fora da conta, com limite diário no código |
| **Spec, seção 15** | "De R$ 0 a poucos reais (dentro da meta de R$ 50)" | Vale só no plano gratuito; com o Pro, fica acima da meta |
| **Spec e charter** | WhatsApp como "próximo passo" | O pitch apresenta o WhatsApp como **modelo final** e o Telegram como demo. Os três precisam dizer o mesmo |
| **Spec, SROI** | Infraestrutura "até R$ 50/mês" = R$ 600/ano | Ver seção 4: o SROI continua positivo na faixa toda |

O charter final está no **PR #12 (aberto)**: é ali que a faixa precisa ser corrigida.

## 4. Efeito no SROI da spec (seção 16)

Valor social por ano (da spec): **R$ 12.425** (perdas evitadas R$ 10.625 + horas liberadas R$ 1.800). Voluntário de TI: R$ 1.200/ano.

| Cenário de infraestrutura | Investimento/ano | SROI (atribuição 50%) | SROI (atribuição 25%) |
|---|---|---|---|
| Spec (meta R$ 50/mês) | R$ 1.800 | ≈ 6,9 : 1 | ≈ 4,0 : 1 |
| **Plano gratuito (≈ R$ 1,50/mês)** | R$ 1.218 | ≈ 10,2 : 1 | ≈ 5,8 : 1 |
| **Supabase Pro (≈ R$ 144/mês)** | R$ 2.928 | **≈ 4,2 : 1** | **≈ 2,4 : 1** |

Conta: atribuição 25% = R$ 21.250 × 25% + R$ 1.800 = R$ 7.112,50 de valor. **Mesmo no pior cenário (Pro e atribuição de 25%) o SROI fica positivo.** É a frase de defesa se a banca questionar o custo.

## 5. Riscos de custo

1. **Pausa do Supabase gratuito** após 1 semana sem atividade. A OSC usa 1 vez por semana: no limite. Não confirmei se o agendador diário conta como atividade. Decisão da OSC: aceitar a pausa e saber restaurar, ou pagar o Pro.
2. **Vercel gratuita (Hobby):** os termos limitam a uso pessoal ou não comercial, e não é claro para uma ONG. Para a demo, sem problema. Para produção, conferir os termos ou usar Netlify ou Cloudflare Pages (termos não consultados).
3. **WhatsApp:** tabela de 2027 em reais não lida (hipótese: sem mudança; margem de +25%); risco de a Meta classificar o aviso como marketing (40 avisos ≈ R$ 12,90).
4. **Câmbio:** Supabase cobra em dólar.
5. **IA:** fora da conta, mas limitada no código (30 gerações por dia, interruptor "Usar IA").

## 6. Pendências

- [ ] Horas reais de construção (fim do dia).
- [ ] Pedro corrigir a faixa de custo no charter (PR #12).
- [ ] Confirmar o preço do WhatsApp na calculadora oficial (Brasil, BRL, Utilidade).
- [ ] Testar se o agendador evita a pausa do Supabase.
- [ ] Termos da hospedagem para uma ONG.

---

# Anexo: custo do WhatsApp (API oficial da Meta)

> Consultado em **12/12/2026**.
> **Modelo final do produto: WhatsApp.** O **Telegram é só da demo** (R$ 0) e não entra nas contas abaixo.
> **Base de cálculo: tabela de 2027.** A tabela de 2026 aparece só como comparação no pitch ("hoje" x "modelo adotado em 2027").
> **Como ler os números:** o **volume de mensagens** é estimativa nossa, feita com as regras da spec (RN-11) e os dados do cenário sintético da OSC, com premissas **fictícias** marcadas. O **preço por mensagem** vem de fontes, e eu marco o que é oficial e o que não é.

### 1. Resumo para o slide e o charter

| | 2026 (hoje) | **2027 (modelo adotado, provisório)** |
|---|---|---|
| **Avisos por mês (base)** | 40 | **40** |
| **Custo em mensagens** | R$ 1,40 a R$ 1,54 | **R$ 1,40 a R$ 1,54** (se a tabela não mudar) |
| **Se o preço subir 25% em 2027** | n/a | R$ 1,75 a R$ 1,93 |
| **Consulta por menu (P2)** | R$ 0 (faixa grátis de 1.000 por mês) | R$ 0 |
| **Custos que não são por mensagem** | Número, cartão e modelos aprovados. Ver seção 5 | Idem |

**Conclusão:** nos dois anos o custo **por mensagem é irrelevante** (menos de R$ 5 por mês, mesmo no cenário alto). O que pesa é o **trabalho de configurar**: conta comercial, número, cartão e modelos aprovados.

> **Atenção, estado do número de 2027:** eu **não consegui ler a tabela oficial em reais de 2027**. O valor de 2027 acima é a **tabela atual mantida** (hipótese). Ela é provisória e precisa ser conferida na página oficial. Ver seção 2.2.

### 2. Preços por mensagem

### 2.1 Tabela de 2026 (em vigor desde 01/10/2026), a comparação

| Tipo de mensagem | Quando acontece no produto | Preço (Brasil) | Fonte |
|---|---|---|---|
| **Utilidade** (modelo aprovado) | Lembretes de prazo, certidão e prestação de contas | **≈ R$ 0,035 a R$ 0,039 por mensagem entregue** | Oficial: US$ 0,0068 (referência de 01/07/2026). R$ 0,035 vem de sites de terceiros |
| **Serviço** (resposta dentro das 24 h) | Respostas do menu de consulta | Mesmo preço da utilidade, **depois de 1.000 grátis por mês por número** | Oficial |
| **Marketing** | Não usamos | ≈ R$ 0,32 (US$ 0,0625) | Terceiros, não oficial |
| **Autenticação** | Não usamos | Mesmo valor da utilidade | Oficial |

Regras de 2026 que mudaram o que era grátis (oficial): até 30/09/2026, as mensagens de serviço e as de utilidade dentro da janela de 24 h eram grátis. **Desde 01/10/2026 são cobradas**, com a faixa grátis de 1.000 mensagens de serviço por mês.

### 2.2 Tabela de 2027, o modelo adotado (provisória)

- **Existe** uma tabela oficial em reais com vigência em **01/01/2027** (a página de preços da Meta lista o arquivo "BRL rates effective Jan. 1, 2027").
- **Eu não consegui abrir os valores.** O arquivo não tem link legível, e a calculadora da página só carrega com JavaScript.
- **Indício de que o Brasil não muda em 01/01/2027:** a lista de mudanças de janeiro de 2027 na página oficial cita só **USD, INR, IDR e Colômbia**. O **BRL não aparece**. Um site de terceiros (20/11/2026) diz que a Meta não havia anunciado mudança para essa data, e que ela só altera preços no início de trimestre (1º/jan, 1º/abr, 1º/jul e 1º/out), com pelo menos um mês de aviso. **São indícios, não confirmação.**
- **Hipótese de trabalho:** 2027 = preços atuais (≈ R$ 0,035 a R$ 0,039 por mensagem de utilidade). Teste de sensibilidade: **+25%**.
- **Outras regras de 2027 (oficial):**
  - Contas que **não** são cobradas em reais precisam migrar **até 30/06/2027**. Abrir a conta da OSC **já em reais** evita isso.
  - A isenção das mensagens de **serviço** para organizações sem fins lucrativos elegíveis vai **até 31/12/2027**. A elegibilidade é decidida pela Meta e **não há regra específica para o Brasil no texto que li**. Isso **não** isenta as mensagens de utilidade, que são os nossos lembretes.
  - Desconto por volume existe só para utilidade e autenticação e em volumes muito maiores que o de uma OSC.

### 3. Quantas mensagens a OSC enviaria (estimativa nossa)

Regra da spec (RN-11): inscrição nos dias 15, 7, 3 e 1; validade de documento nos dias 30, 7 e 0; prestação de contas nos dias 30, 15, 7 e 1; mais o aviso de item atrasado. Premissas **fictícias**, sobre os dados do desafio:

| Tipo | Premissa (fictícia) | Mensagens por mês |
|---|---|---|
| Inscrição | 2 oportunidades acompanhadas por mês x 4 avisos | 8 |
| Documentos | 9 documentos no cadastro; ~1,5 renovações por mês x 3 avisos | 5 |
| Prestação de contas | 1 proposta em execução x 4 avisos | 4 |
| Itens atrasados | 2 por mês | 2 |
| Botão "Enviar" manual | 5 por mês | 5 |
| **Total conservador** | | **≈ 24** |
| **Cenário base (o que a spec usa)** | | **≈ 40** |
| **Cenário alto** | Muitos prazos juntos, ou mais de uma pessoa recebendo | **≈ 120** |

### 4. Custo mensal em mensagens: 2026 x 2027

Preços: R$ 0,035 (terceiros) e R$ 0,0386 (US$ 0,0068 x R$ 5,68).

| Cenário | Mensagens | 2026 (hoje) | **2027 (provisório, mesma tabela)** | 2027 com +25% |
|---|---|---|---|---|
| Conservador | 24 | R$ 0,84 a R$ 0,93 | **R$ 0,84 a R$ 0,93** | R$ 1,05 a R$ 1,16 |
| **Base** | **40** | **R$ 1,40 a R$ 1,54** | **R$ 1,40 a R$ 1,54** | **R$ 1,75 a R$ 1,93** |
| Alto | 120 | R$ 4,20 a R$ 4,63 | **R$ 4,20 a R$ 4,63** | R$ 5,25 a R$ 5,79 |
| Rede de 50 OSCs (P2, 40 cada) | 2.000 | R$ 70,00 a R$ 77,20 | **R$ 70,00 a R$ 77,20** | R$ 87,50 a R$ 96,50 |

Consulta por menu: cerca de 40 respostas por mês, **abaixo de 1.000 grátis**, então **R$ 0** nos dois anos.

**Risco de categoria:** se a Meta classificar o lembrete como **marketing** em vez de utilidade, o custo sobe cerca de 9 vezes (40 mensagens a R$ 0,32 ≈ R$ 12,90). Lembrete de prazo e de documento costuma ser utilidade, mas **a Meta decide na aprovação do modelo**. Escrever o texto sem linguagem de venda.

### 5. Custos que não são por mensagem

| Item | O que é | Valor |
|---|---|---|
| **Número de telefone dedicado** | A API exige um número que não esteja em uso no WhatsApp pessoal | **Não verificado.** Uma linha pré-paga simples, a confirmar |
| **Cartão de crédito da OSC** | A Meta exige forma de pagamento cadastrada. Sem ela, o envio para (oficial) | Sem custo, mas **a OSC precisa ter cartão** |
| **Conta comercial da Meta** | Cadastro e verificação da empresa | **Não verificado** |
| **Aprovação dos modelos de mensagem** | Cada texto de lembrete precisa ser aprovado | **Não verificado** (tempo e regras) |
| **Provedor intermediário (BSP)** | Se usarmos um em vez da API direta da Meta, ele costuma cobrar à parte | **Não verificado**. A spec prevê a API direta |
| **Impostos** | Faturamento em reais pela Facebook Brasil (oficial) | **Não verificado** se o preço já inclui impostos |
| **Horas de integração** | Programar e testar o envio (uma função nova, atrás da interface que a spec já prevê) | **Estimativa nossa: 4 a 8 h**, mais o cadastro na Meta |

### 6. Frases para o pitch

- **Pergunta "quanto custa?":** "Em 2026, os avisos por WhatsApp custariam cerca de R$ 1,50 por mês. Para 2027, a tabela da Meta ainda não mostra mudança para o Brasil, e mesmo com 25% de aumento seriam menos de R$ 2. O custo real é configurar, uma vez."
- **Pergunta "e o Telegram?":** "É só a demonstração, porque é gratuito e rápido de montar. O produto final usa o WhatsApp, que a coordenadora já usa."
- **Pergunta "isso não vai mudar?":** "A Meta só muda preços no início de trimestre e avisa com pelo menos um mês. Deixamos uma margem de 25% na conta."

### 7. Pendências para fechar

- [ ] **Abrir no navegador** a calculadora de taxas em https://whatsappbusiness.com/pt-br/products/platform-pricing/ (escolher Brasil, Real brasileiro e a categoria Utilidade) e confirmar os R$ 0,035. A página precisa de JavaScript, por isso eu não consegui ler. **Fazer isso anotando a data de vigência (2026 e 2027).**
- [ ] Confirmar se o **BRL muda em 01/01/2027** (arquivo "BRL rates effective Jan. 1, 2027" na página de preços do desenvolvedor).
- [ ] Verificar se a **Casa da Criança** é elegível ao tratamento de organização sem fins lucrativos (só afeta as mensagens de serviço).
- [ ] Confirmar o **custo e o prazo** do número de telefone, da verificação e da aprovação dos modelos.
- [ ] Reconferir se o preço **inclui impostos**.
- [ ] Alinhar com o Pedro que o texto do slide e o do charter usem a mesma faixa.

### 8. Fontes (consultadas em 12/12/2026)

- Meta, preços da plataforma (inclui a lista de mudanças de jan/2027, o cronograma de BRL e a política para organizações sem fins lucrativos): https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing
- Meta, mensagens que não são modelo (serviço e utilidade): https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing/non-template-messages
- Meta, calculadora de taxas (carrega só com JavaScript): https://whatsappbusiness.com/pt-br/products/platform-pricing/
- Terceiros (preços em reais e cronograma de mudanças, **não oficiais**): https://payperwa.com/whatsapp-business-api/brazil · https://www.go4whatsup.com/brazil/whatsapp-business-api-pricing/ · https://zynfo.ai/whatsapp-pricing/brazil · https://agentdeals.dev/whatsapp-business-api-pricing-2026
- Câmbio: US$ 1 ≈ R$ 5,68 (fechamento de 07/12/2026, Brasil 61)
