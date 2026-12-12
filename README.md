# Capta Certo — Equipe FIBRA-Social

Hackathon de Impacto Social: IA & Gestão de Projetos · Edição Piloto 2026 (12/12/2026)

> Todo o código deste repositório foi gerado por IA, a partir de prompts (edital, item 6.1).
> O histórico de prompts está em [`docs/prompts.md`](docs/prompts.md).

## O problema
No cenário do desafio (perfil sintético criado pela organização do hackathon), a **Casa da Criança Marcelo Asfora** (Recife/PE, 120 crianças e adolescentes de 6 a 17 anos) perde recursos por falhas de processo, não por falta de mérito. Achar editais, conferir requisitos e certidões, escrever propostas e controlar prazos depende de uma única coordenadora, com cerca de 4 horas por semana. Nos dados sintéticos: 2 de 6 propostas reprovadas, R$ 60 mil perdidos por certidão vencida na inscrição e uma prestação de contas entregue com atraso. Detalhes em [`docs/spec.md`](docs/spec.md).

## A solução
O **Capta Certo** diz à coordenadora, em minutos, **onde vale a pena se inscrever**, **o que precisa ser resolvido antes do prazo**, e entrega **um rascunho de proposta pronto para revisar**. Depois avisa dos prazos pelo Telegram (na demo; no produto final, WhatsApp) e por e-mail.

### Funcionalidades (telas)
| Tela | O que faz |
|---|---|
| **Login** | Entrada com e-mail e senha (um único usuário por organização). |
| **Hoje** | Resumo do dia em cinco blocos que funcionam como **filtros** (atendem, dependem de ação, não sei, urgentes, documentos a regularizar). Abas Recomendadas, Acompanhando, Descartadas e Campanhas. Cada oportunidade mostra veredito, Score, prazo e motivo; o detalhe explica "o que fazer", o que está certo e **por que aquela nota**. Botão **Acompanhar** e **Gerar rascunho**. |
| **Destravar** | Ações em ordem de data (por exemplo, renovar uma certidão) com as oportunidades que cada uma libera. "Marcar como feita" grava o documento como válido e reavalia tudo na hora. |
| **Propostas** | Etapas da proposta (Ideia até Concluída) com as regras de cada mudança de status, feitas pelo servidor. Roteiro de evidências para a prestação de contas. |
| **Rascunho** | Nove seções (carta, objetivos, público, justificativa, atividades, indicadores, orçamento, cronograma e evidências), com `[PREENCHER]` destacado onde a IA não sabe. Editar, gerar de novo por seção, orçamento por atividade e "Revisei o rascunho". |
| **Avisos** | Conectar ou desconectar o Telegram, escolher os tipos de lembrete e o e-mail do resumo semanal. |
| **Perfil** | Dados da OSC, situação das certidões e o interruptor **Usar IA**. |

Regras de elegibilidade (R-01 a R-09), Score e priorização ficam num módulo puro e testado em `frontend/src/regras/`. A IA (Claude) só redige o texto e **nunca recebe** nome, CNPJ, e-mail, certidões nem valores da OSC; sem IA, o rascunho sai por um modelo de texto.

### O que ainda não está nas telas
Cadastro de edital novo por formulário e o painel "Prazos e propostas" (a regra existe em `frontend/src/regras/painel.ts`, falta a tela).

## Tecnologias
React 19 + TypeScript + Vite · CSS em **Sass** · React Router · Supabase (PostgreSQL com RLS, Auth e Edge Functions) · Vitest.

```
frontend/            app web (telas, regras, scripts)
  src/styles/        Sass (paleta da logo em _tokens.scss)
  src/regras/        regras de negócio, sem React nem Supabase
  scripts/           carga dos CSVs, roteiro da P01 e modo simulado
supabase/            migrações, Edge Functions e configuração do Auth
data/                CSVs sintéticos do desafio
docs/                spec, charter, protótipo (docs/design/telas.html) e prompts
```

## Como executar
**Pré-requisito:** Node.js 24 ou superior (os scripts usam arquivos `.ts` direto no Node) e npm.

```bash
git clone https://github.com/pedro-hsandrade/fibra-social-hackathon-2026.git
cd fibra-social-hackathon-2026/frontend
npm install
```

### Opção A: modo simulado (sem banco, ideal para a banca)
```bash
npm run dev:simulado
```
Sobe um Supabase de mentira com os dados dos CSVs, só em memória, e o app apontando para ele. **Entre com qualquer e-mail e senha.** Ao parar (Ctrl+C), tudo volta ao início. Nesse modo o rascunho sai pelo modelo de texto (sem IA) e o Telegram devolve só um link de exemplo.

### Opção B: com o Supabase de verdade
1. Copie o exemplo de variáveis e preencha **só** as duas do front, que são públicas:
   ```bash
   cp ../.env.example .env
   ```
   ```
   VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
   VITE_SUPABASE_ANON_KEY=<chave publicável>
   ```
   Nunca coloque chave secreta (`service_role`, IA, Telegram, Resend) no front.
2. Com o banco publicado (migrações, usuário e funções: veja [`supabase/README.md`](supabase/README.md)), rode:
   ```bash
   npm run dev
   ```
3. Abra o endereço mostrado (normalmente `http://localhost:5173`) e entre com o usuário da OSC. Para as Edge Functions aceitarem o app, `ORIGENS_PERMITIDAS` precisa incluir esse endereço.

### Outros comandos (dentro de `frontend/`)
| Comando | Para que serve |
|---|---|
| `npm run build` | Confere os tipos e gera a versão de produção em `dist/`. |
| `npm run preview` | Serve a versão gerada pelo build. |
| `npm test` | Roda os testes das regras e do banco em memória. Em máquina lenta, use `npx vitest run --hookTimeout=120000`. |
| `npm run lint` | Verifica o código com o Oxlint. |
| `npm run carga` | Carrega os CSVs no Supabase. **Apaga e recria a organização de demonstração**: só rode com autorização de quem cuida do projeto. |
| `npm run roteiro:p01` | Roteiro de teste do back-end contra o Supabase real ([`docs/roteiro-teste-p01.md`](docs/roteiro-teste-p01.md)). |

## Documentos
- [Especificação](docs/spec.md)
- [Histórico de prompts](docs/prompts.md)
- [Project Charter](docs/charter.md)
- [Segurança](docs/seguranca.md)
- [Custos](docs/custos.md): para manter, de ≈ R$ 1,50 a ≈ R$ 144 por mês, conforme o plano do Supabase

## Dados
Somente dados sintéticos (LGPD). Nenhum dado real de beneficiários. O app mostra esse aviso em todas as telas e pede para não digitar nome de criança, de família ou de funcionário nos campos de texto livre.

## Equipe
| Pessoa | Papel |
|---|---|
| Pedro | Líder, gestão do projeto e pitch |
| Ana Beatriz | Problema e especificação |
| João Marcelo | Piloto de IA 1 (backend) |
| Manuela | Piloto de IA 2 (telas e dados sintéticos) |
| Lucas Andrade | QA, custos, prompts e apresentação |

## Licença
- Código: [MIT](LICENSE)
- Documentação (`docs/`, `README.md`): [CC BY 4.0](LICENSE-docs)
