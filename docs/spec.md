# Spec — [nome da solução]
Desafio 2: Recursos que transformam | OSC: Casa da Criança Marcelo Asfora (perfil sintético) | Data de referência do cenário: 12/12/2026

> **Status: v0, preenchida para discussão.** Os itens marcados com **(PROPOSTA)** são sugestões que o time confirma ou troca no Explore. Os itens com `[PRECISA ESCLARECER]` estão na seção 14.
> Fontes: PDF oficial "Desafios Hackathon Impacto Social" e dados sintéticos do Desafio 2.

## 1. Problema e impacto (Critério 1)
- **Problema:** a OSC perde recursos por falta de tempo e de organização na captação, não por falta de mérito. Achar oportunidades, conferir requisitos e certidões, escrever propostas e controlar prazos e prestação de contas depende de uma única coordenadora, com pouco tempo.
- **Usuário principal:** a coordenadora da OSC, que tem cerca de 4 horas por semana para captar recursos.
- **Beneficiários finais:** cerca de 120 crianças e adolescentes de 6 a 17 anos em situação de vulnerabilidade, atendidos no contraturno em Recife/PE.
- **Evidências nos dados:**
  - `perfil_osc.csv`: cerca de 4 h/semana de coordenação para captação; orçamento anual de cerca de R$ 480 mil.
  - `historico_projetos.csv`: 2 de 6 propostas reprovadas (2023 "fora do formato"; 2025 "certidão vencida no momento da inscrição"), somando R$ 85 mil; 1 prestação de contas entregue com atraso (2023).
  - `certidoes_documentos.csv`: hoje há certidão vencida, certidão perto de vencer e balanço 2025 pendente.
  - `propostas_acompanhamento.csv`: proposta travada por falta de orçamento por atividade; prestação de contas pendente com prazo em 31/12/2026.
- **Resultado esperado (1 frase):** com as mesmas 4 horas por semana, a coordenadora decide em minutos onde vale a pena se inscrever, resolve antes do prazo o que bloquearia a inscrição e parte de um rascunho pronto, em vez de começar do zero.

## 2. Escopo
- **MVP (P0):**
  - Perfil da OSC carregado dos dados.
  - Lista de oportunidades com **veredito por regra** (atende / não atende / não sei / depende de ação), motivos e link da fonte.
  - Priorização das oportunidades.
  - Ações para destravar (ex.: "renovar certidão X antes de dd/mm").
  - Rascunho da proposta com IA (projeto com justificativa + carta de apresentação), para revisão humana.
  - Painel de acompanhamento das propostas, com lembretes de prazo, certidões e prestação de contas, e roteiro de evidências.
- **Se der tempo (P1):**
  - Orçamento por atividade estruturado no rascunho.
  - Colar o texto de um edital e a IA extrair os campos (seção 5).
  - Editar o perfil da OSC na tela.
- **Fora de escopo / próximos passos:**
  - Varredura automática de editais reais na internet: exige fontes e manutenção que não cabem no hackathon.
  - Login e multiusuário: a demo é para uma OSC.
  - Envio automático ao financiador: a decisão de enviar é sempre humana.
  - Notificação por WhatsApp/e-mail: próximo passo de adoção.
  - Doações de pessoa física: o processo é diferente do de edital **(PROPOSTA)**.

## 3. Histórias de usuário e critérios de aceite

### US-01 (P0): Como coordenadora, quero ver quais oportunidades servem para a OSC e por quê, para não gastar tempo com o que não serve.
- Dado uma oportunidade compatível em área, público, local e prazo, com documentos em dia, quando a lista é gerada, então o veredito é **"atende"** e os motivos aparecem.
- Dado uma oportunidade cujo público não tem nenhuma sobreposição com 6 a 17 anos, quando a lista é gerada, então o veredito é **"não atende"**, com o motivo "público incompatível".
- Dado uma oportunidade que exige sede ou atuação fora de Recife/PE/Nordeste (e que não é nacional nem online), quando a lista é gerada, então o veredito é **"não atende"**, com o motivo.
- Dado uma oportunidade com prazo anterior a 12/12/2026, quando a lista é gerada, então ela aparece como **encerrada** e fora das recomendadas.
- Dado uma oportunidade sem prazo ou com "fluxo contínuo" (dado ausente/ambíguo), quando a lista é gerada, então o sistema não quebra e mostra "prazo contínuo / não informado".

### US-02 (P0): Como coordenadora, quero saber o que me impede de me inscrever e o que fazer, para não ser reprovada por documento.
- Dado uma oportunidade que exige um documento vencido ou pendente, quando ela é exibida, então o veredito é **"depende de ação"** e aparece a ação "regularizar [documento] antes de [prazo]".
- Dado um documento válido que vence antes do prazo de inscrição, quando a oportunidade é exibida, então aparece um alerta de atenção.
- Dado um requisito que os dados da OSC não permitem confirmar (ex.: registro que não consta, etapa prévia exigida), quando a oportunidade é exibida, então o veredito daquela regra é **"não sei"** e o sistema explica o que precisa ser confirmado. Nunca afirma que a OSC atende.
- Dado uma oportunidade que exige contrapartida, quando ela é exibida, então aparece o alerta "exige contrapartida de X%".

### US-03 (P0): Como coordenadora, quero ver as oportunidades priorizadas, para decidir em 1 minuto onde focar.
- Dado várias oportunidades com veredito, quando a lista é exibida, então a ordem é: "atende" → "depende de ação" → "não sei" → "não atende"; dentro de cada grupo, o prazo mais próximo primeiro **(PROPOSTA)**.
- Dado uma oportunidade com prazo em até 7 dias, quando a lista é exibida, então ela ganha o selo "urgente".
- Dado duas linhas que representam a mesma oportunidade com grafia diferente (dado ambíguo), quando a lista é carregada, então só uma aparece e a duplicata é sinalizada.

### US-04 (P0): Como coordenadora, quero um rascunho da proposta, para não começar do zero.
- Dado uma oportunidade escolhida, quando peço o rascunho, então recebo projeto (objetivo geral, objetivos específicos, público, atividades, entregas, indicadores ODS/ECA, justificativa de impacto) e carta de apresentação, usando os números de `indicadores_atendimento.csv` e do perfil.
- Dado uma informação que não existe nos dados (ex.: valor de uma atividade), quando o rascunho é gerado, então aparece `[preencher]`, e não um número inventado.
- Dado que a IA falhou ou não há chave (erro), quando peço o rascunho, então recebo o modelo de texto preenchido só com os dados disponíveis e um aviso, e nenhuma proposta muda de status.

### US-05 (P0): Como coordenadora, quero acompanhar propostas e prazos num lugar só, para não perder inscrição nem prestação de contas.
- Dado que escolhi uma oportunidade e gerei o rascunho, quando volto ao painel, então existe uma proposta "Em preparação" ligada a ela.
- Dado uma proposta em execução com prestação de contas em até 30 dias, quando o painel abre, então aparece o lembrete com o roteiro de evidências (fotos, listas de presença, comprovantes, relatório).
- Dado uma proposta sem oportunidade definida ou sem responsável (dado ausente), quando o painel abre, então ela aparece com o aviso "definir oportunidade / responsável".
- Dado um rascunho gerado, quando a usuária não confirma o envio, então o status continua "Em preparação".

## 4. Fluxo da solução
| Etapa | Entrada | O que acontece | Saída | Quem faz |
|---|---|---|---|---|
| 1 | CSVs do desafio | Carrega e normaliza os dados (datas, faixas etárias, texto no lugar de data, duplicatas) | Dados limpos + lista de problemas encontrados | Regra |
| 2 | Perfil + oportunidades + certidões | Aplica as regras de elegibilidade (seção 6) a cada oportunidade | Veredito por regra + veredito geral + motivos | Regra |
| 3 | Vereditos | Prioriza e marca urgências | Relatório para a coordenação (seção 8) | Regra |
| 4 | Relatório | A coordenadora escolhe uma oportunidade | Oportunidade escolhida | Pessoa |
| 5 | Oportunidade + perfil + indicadores + histórico | Gera o rascunho com as seções fixas | Rascunho com `[preencher]` onde faltar dado | IA |
| 6 | Rascunho | A coordenadora revisa e edita | Rascunho revisado | Pessoa |
| 7 | Propostas + certidões + prazos | Atualiza o painel e calcula os lembretes | Painel + lembretes + roteiro de evidências | Regra |

## 5. Entrada do edital
- **Fontes aceitas na demo:** `oportunidades_financiamento.csv` (18 oportunidades fictícias, com links para `exemplo.org`) **(PROPOSTA)**.
- **P1:** colar o texto de um edital e a IA extrair os campos abaixo, para revisão humana antes de entrar na lista.
- **Plano B se a fonte falhar:** o CSV fica versionado no repositório (`data/`), e o app roda sem internet. Se a extração por IA (P1) falhar, a usuária preenche os campos num formulário.
- **Campos extraídos:** nome, financiador, tipo, área temática, público-alvo (faixa etária), abrangência, valor mínimo e máximo, prazo de inscrição, requisitos, documentos exigidos, contrapartida, link da fonte.
- **Quando o campo não está no texto:** fica como "não informado". A regra que depende dele dá **"não sei"**, nunca "atende".

## 6. Regras de elegibilidade
Datas conferidas contra **hoje (12/12/2026)** e contra o **prazo de inscrição** da oportunidade.

| Regra | Requisito do edital | Dado da OSC usado | Resultado possível |
|---|---|---|---|
| R-01 Prazo | Prazo de inscrição | Data de hoje | Antes de hoje → **não atende** (encerrada) · em até 7 dias → atende + urgente · vazio ou contínuo → **não sei** (sem urgência) |
| R-02 Público | Público-alvo / faixa etária | 6 a 17 anos (`perfil_osc`) | Sobreposição → **atende** · nenhuma sobreposição → **não atende** · faixa não informada → **não sei** |
| R-03 Abrangência | Abrangência / sede exigida | Recife/PE, Nordeste (`perfil_osc`) | Nacional, Online, Nordeste, PE ou Recife → **atende** · outra região ou cidade → **não atende** |
| R-04 Área temática | Área temática | Áreas de atuação (`perfil_osc`) | Alguma em comum → **atende** · nenhuma → **não atende** **(PROPOSTA: ou só reduz a prioridade)** |
| R-05 Documentos | Documentos exigidos (certidões, balanço) | `certidoes_documentos.csv` | Válidos até o prazo → **atende** · vencido ou pendente → **depende de ação** · vence antes do prazo → atende + alerta |
| R-06 Registros | Requisito de registro (ex.: CMDCA) | Registros da OSC | Possui → **atende** · não consta nos dados → **não sei** |
| R-07 Requisito prévio | Etapa anterior exigida (ex.: projeto aprovado previamente) | Histórico / propostas | Não comprovável → **depende de ação**, explicando o passo anterior |
| R-08 Tempo de atuação | Anos mínimos de atuação | Ano de fundação (2004) | ≥ exigido → **atende** · < exigido → **não atende** |
| R-09 Valor | Faixa de valor | Orçamento anual | Valor mínimo ≤ 25% do orçamento → **atende** · acima → alerta "valor alto para o porte" **(PROPOSTA)** · vazio → "não informado" |
| R-10 Contrapartida | Contrapartida exigida | — | Sim → alerta "exige contrapartida de X%" |

**Veredito geral (PROPOSTA):** qualquer "não atende" → **não atende**; senão, qualquer "depende de ação" → **depende de ação**; senão, qualquer "não sei" → **não sei**; senão → **atende**.

## 7. Comportamento da IA
- **Papel da IA em cada etapa:**
  - Etapas 1 a 3 e 7: **nenhum**. Regras fixas e testáveis.
  - Etapa 5: redigir o rascunho da proposta e da carta.
  - Opcional: explicar o veredito em linguagem simples.
  - P1: extrair campos do texto de um edital.
- **Guardrails (o que nunca inventar/afirmar):**
  - Números, valores, datas, requisitos, documentos, parcerias ou resultados que não estejam nos dados.
  - Afirmar que a OSC cumpre um requisito.
  - Mudar o status de uma proposta.
  - Enviar qualquer coisa.
- **Como cita a fonte de cada afirmação:** os números do rascunho trazem a origem entre parênteses (ex.: "72 crianças no reforço escolar em 2026 (indicadores_atendimento)"); o veredito mostra a regra e o campo usados.
- **Quando responde "não sei":** quando o dado necessário está vazio, ambíguo ou ausente. No rascunho, vira `[preencher]`.
- **Tom e idioma da saída:** português do Brasil, frases curtas, sem jargão, tom institucional para a carta.

## 8. Relatório entregue à coordenação
- **Estrutura do relatório (campos e ordem):**
  1. Resumo do dia: X oportunidades que atendem, Y que dependem de ação, Z urgentes, e documentos a regularizar.
  2. Lista priorizada, com nome, financiador, valor, prazo, veredito com selo, os motivos em uma linha e o link da fonte.
  3. Ações para destravar, com documento e data limite.
  4. Painel de propostas e lembretes.
- **Como o veredito é definido:** pela regra do veredito geral (seção 6).
- **Como as ações para destravar são apresentadas:** uma lista única, ordenada por data limite, dizendo quais oportunidades cada ação libera (ex.: "Renovar certidão estadual → libera 2 oportunidades").
- **Como os editais são priorizados:** pelo veredito (atende → depende de ação → não sei → não atende) e depois pelo prazo mais próximo **(PROPOSTA)**.

## 9. Dados
| Arquivo | Para que serve na solução | Problemas encontrados | Tratamento |
|---|---|---|---|
| `perfil_osc.csv` | Perfil da OSC, base das regras R-02, R-03, R-04, R-08 e R-09 | Formato campo/valor; público e áreas em texto livre | Converter faixa etária e áreas em listas; perfil fixo no MVP |
| `oportunidades_financiamento.csv` | Catálogo de oportunidades | Prazo vazio ou com texto ("fluxo contínuo"); valor máximo vazio; faixas etárias em texto; grafias diferentes da mesma oportunidade | Normalizar; vazio = "não informado"; deduplicar por nome + financiador normalizados |
| `certidoes_documentos.csv` | Regra R-05 e lembretes de validade | Documentos sem data de validade; situações "vencida" e "pendente" | Sem data → usar a situação; vencida ou pendente → depende de ação |
| `historico_projetos.csv` | Evidência do problema; contexto para o rascunho | Campos vazios em reprovados | Usar só os campos preenchidos |
| `indicadores_atendimento.csv` | Números do rascunho (justificativa e indicadores) | Anos e programas sem dados | Dado vazio → `[preencher]`, nunca estimar |
| `propostas_acompanhamento.csv` | Painel de acompanhamento | Propostas sem oportunidade, responsável ou datas | Mostrar com aviso "definir" |

## 10. Casos de teste (viram evals)
| # | Edital / situação | Resultado esperado | O que valida |
|---|---|---|---|
| T-01 | Oportunidade municipal de Recife, educação, crianças e adolescentes, prazo futuro, documentos em dia | Atende, com motivos | Caminho feliz (R-01 a R-05) |
| T-02 | Prazo anterior a 12/12/2026 | Não atende (encerrada) | R-01 |
| T-03 | Prazo em até 7 dias | Atende + urgente | R-01 e priorização |
| T-04 | Prazo vazio ou "fluxo contínuo" | Não sei, "prazo contínuo", sem quebrar | Dado faltando |
| T-05 | Público sem sobreposição com 6 a 17 anos | Não atende, "público incompatível" | R-02 |
| T-06 | Exige sede em outra região | Não atende | R-03 |
| T-07 | Exige certidão vencida ou balanço pendente | Depende de ação + ação para destravar | R-05 |
| T-08 | Certidão válida que vence antes do prazo | Atende + alerta | R-05 |
| T-09 | Exige registro que não consta nos dados | Não sei, com explicação | R-06 e guardrail |
| T-10 | Exige projeto aprovado previamente | Depende de ação, explicando o passo anterior | R-07 |
| T-11 | Duas linhas da mesma oportunidade com grafia diferente | Só uma aparece, duplicata sinalizada | Qualidade de dados |
| T-12 | Rascunho para uma oportunidade que atende | Todas as seções; números iguais aos dos indicadores; `[preencher]` onde falta | Guardrail da IA |
| T-13 | IA indisponível ou sem chave | Rascunho por modelo de texto + aviso; status inalterado | Plano B / erro preserva o estado |
| T-14 | Prestação de contas em até 30 dias | Lembrete + roteiro de evidências | Painel |
| T-15 | Doação de pessoa física | Fora da lista de editais | Fora de escopo |

## 11. Arquitetura e custos (Critério 3)
- **Componentes e fluxo (PROPOSTA):**
  - App em Python + Streamlit.
  - Módulo de regras (puro, testado com unittest).
  - Módulo de rascunho (chamada ao LLM + modelo de texto de reserva).
  - Dados em CSV na pasta `data/`.
- **Custo de operação estimado:**
  - Hospedagem gratuita (ex.: Streamlit Community Cloud) e repositório GitHub gratuito.
  - Custo variável só na API de LLM, por rascunho gerado; com poucas propostas por mês, fica na faixa de poucos reais **[confirmar com a API escolhida]**.
  - Sem LLM, o app funciona com o modelo de texto, a custo zero.
- **Rotina de manutenção:**
  - Atualizar o CSV de oportunidades e a validade das certidões, cerca de 30 min por semana, dentro das 4 h que já existem.
  - Manutenção técnica eventual por voluntário de TI.

## 12. Adoção e gestão de mudança (Critério 4, alimenta o charter.md)
- **Stakeholders:**
  - Coordenação (usuária).
  - Diretoria e tesouraria (decisão e prestação de contas).
  - Contador (balanço e certidões).
  - Financiadores (recebem propostas e prestação de contas).
- **Rotina de uso proposta:** a "segunda da captação", 1 hora por semana:
  1. Abrir o painel.
  2. Resolver as ações para destravar.
  3. Escolher no máximo 1 ou 2 oportunidades.
  4. Revisar o rascunho.
- **Riscos e mitigação:**
  - Dados desatualizados → lembrete semanal de atualização.
  - Confiança cega no rascunho → marca de "rascunho" e revisão obrigatória.
  - Pouca familiaridade com tecnologia → interface de uma tela, com linguagem simples, e treinamento de 30 minutos.
  - Custo da API → plano B sem IA.
- **Premissas:**
  - A OSC mantém o catálogo de oportunidades e a validade dos documentos atualizados.
  - Há uma pessoa responsável pela rotina semanal.
- **Próximos passos:**
  - Varredura de editais reais.
  - Lembretes por WhatsApp.
  - Leitura de edital em PDF.
  - Uso por outras OSCs da rede, já que a articulação em PE reúne mais de 50 ONGs.

## 13. Privacidade e segurança
- Apenas dados sintéticos do desafio: confirmado. Nenhum dado de criança. Os indicadores são agregados.
- Segredos fora do repositório: a chave da API fica no `.env`, que está no `.gitignore`; o `.env.example` documenta as variáveis.
- O rascunho não envia dado nenhum para fora, exceto o contexto da OSC para a API de LLM escolhida.

## 14. Perguntas em aberto
- [PRECISA ESCLARECER] **Qual LLM e quem tem a chave?** (watsonx da organização, chave própria ou outra.) É **bloqueante** para a US-04.
- [PRECISA ESCLARECER] Stack final: Streamlit ou outra que o piloto de IA domine.
- [PRECISA ESCLARECER] R-04: área sem nada em comum elimina ou só reduz a prioridade?
- [PRECISA ESCLARECER] R-09: o teto de 25% do orçamento faz sentido?
- [PRECISA ESCLARECER] A priorização considera valor além do prazo?
- [PRECISA ESCLARECER] Os status do painel estão bons? (Em preparação → Submetida → Aprovada/Reprovada → Em execução → Prestação de contas → Concluída)
- [PRECISA ESCLARECER] Nome da solução.

## 15. Roteiro da demo (Pitch)
| Passo | O que é mostrado | História/caso de teste relacionado |
|---|---|---|
| 1 | A dor: "4 horas por semana; 2 de 6 propostas reprovadas por erro de forma" | Seção 1 |
| 2 | O relatório do dia: quantas atendem, quantas dependem de ação, urgentes | US-03, T-03 |
| 3 | Uma oportunidade boa bloqueada por certidão → ação para destravar | US-02, T-07 (o maior valor: evita repetir a reprovação de 2025) |
| 4 | Oportunidades descartadas com o motivo (público, local, prazo) | US-01, T-02, T-05, T-06 |
| 5 | Escolher a melhor e gerar o rascunho, com `[preencher]` visível | US-04, T-12 |
| 6 | Painel: proposta em preparação + lembrete de prestação de contas | US-05, T-14 |
| Plano B | Vídeo gravado da demo; se a IA falhar ao vivo, o rascunho sai pelo modelo de texto | T-13 |
