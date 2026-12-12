# Desafio 2 · Recursos que transformam: dados sintéticos

**Todos os dados desta pasta são fictícios.** Foram criados para simular a realidade de uma OSC e não representam pessoas, números, documentos ou oportunidades reais. Os financiadores e editais são inventados e os links apontam para `exemplo.org`. Não os use fora do hackathon.

**Data de referência do cenário:** 12/12/2026 (considere "hoje" essa data).

## O cenário em poucas palavras

Uma organização que atende crianças e adolescentes de 6 a 17 anos no contraturno escolar. Precisa de recursos para manter e ampliar as ações, mas a coordenação tem poucas horas por semana para buscar oportunidades, conferir requisitos, escrever propostas e controlar prazos.

## Arquivos

| Arquivo | O que tem | Para que pode servir |
|---|---|---|
| `perfil_osc.csv` | Perfil da organização (campo / valor) | Cadastro do perfil e base para os filtros |
| `certidoes_documentos.csv` | Certidões e documentos, com situação e validade | Alertas de elegibilidade |
| `oportunidades_financiamento.csv` | 18 oportunidades (editais, leis de incentivo, fundações, empresas, prêmio, doação) | Busca, filtro e compatibilidade |
| `historico_projetos.csv` | Projetos enviados de 2022 a 2025, aprovados e reprovados | Aprender com o histórico e reaproveitar conteúdo |
| `indicadores_atendimento.csv` | Atendimentos e resultados por programa (2024–2026) | Justificativas e indicadores das propostas |
| `propostas_acompanhamento.csv` | Propostas em preparação, em execução e concluídas | Acompanhamento de status, prazos e prestação de contas |

## Observações técnicas

- Codificação UTF-8, separador vírgula, datas no formato `AAAA-MM-DD`. Valores em reais (BRL), sem separador de milhar.
- Campos vazios ou com texto no lugar de data (ex.: "fluxo contínuo") fazem parte do cenário.
- O arquivo Excel desta pasta traz os mesmos dados, uma aba por arquivo.
