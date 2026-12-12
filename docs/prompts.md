# Histórico de prompts

> Todo código foi gerado por IA. Registro em ordem cronológica.

| # | Hora | Quem | Ferramenta | Objetivo | Resultado |
|---|---|---|---|---|---|
| 1 | 11:26 | Manuela | Claude Code (Claude Sonnet 5.5) | Instalar React com TypeScript via Vite em `frontend/` e verificar as configurações | Sucesso: `npm install` sem vulnerabilidades; `npm run build`, `npm run lint` e servidor de desenvolvimento (HTTP 200) verificados |
| 2 | 11:31 | Manuela | Claude Code (Claude Sonnet 5.5) | Criar uma branch com os arquivos do setup do frontend para poderem subir ao repositório | Sucesso: branch `feat/setup-react-vite-typescript` criada com commit local `e01e5cc`; sem push |
| 3 | 11:56 | Manuela | Claude Code (Claude Sonnet 5.5) | Criar nova branch e o design das telas em HTML (fluxo A), baseado na spec, simples, de fácil leitura e com cores neutras | Sucesso: branch `feat/design-telas-html` e arquivo `docs/design/telas.html` com 7 telas, aguardando aprovação da equipe; sem commit e sem push |
| 4 | 12:00 | Manuela | Claude Code (Claude Sonnet 5.5) | Criar versões do design com outro posicionamento, 2 paletas extras, telas de login com variações e menos texto na tela | Sucesso: `docs/design/telas.html` v1 com 3 layouts, 3 paletas e 3 logins, com seletor para comparar; sem commit e sem push |
| 5 | 12:20 | Manuela | Claude Code (Claude Sonnet 5.5) | Ajustar as versões do design para mobile first, com tamanhos e leitura responsivos para smartphone | Sucesso: `docs/design/telas.html` v2 com base para celular, menu inferior/gaveta, cartões em coluna única e visualização em moldura de celular; sem rolagem horizontal em 320, 360 e 390 px; sem commit e sem push |

## Prompts completos

### #1 — Instalar React com TypeScript via Vite em `frontend/` e verificar as configurações
**Ferramenta:** Claude Code (Claude Sonnet 5.5) · **Autor:** Manuela · **Hora:** 11:26
```
Instale no projeto utilizando vite o react e typescript, verifique se o arquivo de configurações que irá aparecer está correto e informe caso a instalação seja um sucesso.
```

### #2 — Criar uma branch com os arquivos do setup do frontend para poderem subir ao repositório
**Ferramenta:** Claude Code (Claude Sonnet 5.5) · **Autor:** Manuela · **Hora:** 11:31
```
faça uma branch para que seja colocado estes arquivos para que possam subir
```

### #3 — Criar nova branch e o design das telas em HTML (fluxo A), baseado na spec
**Ferramenta:** Claude Code (Claude Sonnet 5.5) · **Autor:** Manuela · **Hora:** 11:56
```
Muito bem, crie uma nova branch para realizar as próximas ações: seguindo o fluxo A, um arquivo HTML com o design das telas de acordo com o spec do projeto. Após a criação do arquivo ele irá passar por análise e aprovação da equipe. Leve em consideração que é esperado que as telas sejam simples e de fácil leitura pelo usuário, que não dificulte sua rotina ou sua avaliação dos dados com informações desnecessárias ou poluição visual. As cores devem ser neutras e permitir utilização por horas prolongadas.
```

### #4 — Criar versões do design (layouts e paletas) e telas de login com variações
**Ferramenta:** Claude Code (Claude Sonnet 5.5) · **Autor:** Manuela · **Hora:** 12:00
```
Crie mais de uma versão reposicionando elementos, permitindo que seja possível para a equipe mais duas escolhas com paletas de cores diferentes. A troca de padrões deve ser fácil para que a equipe possa avaliar cada uma das versões as comparando, também é necessário que seja criado o design para a tela de login com variações também. Mantendo o design simples e intuitivo. se possível diminuir a quantidade de textos desnecessários na tela e informações pertinentes primeiro.
```

### #5 — Ajustar o design para mobile first
**Ferramenta:** Claude Code (Claude Sonnet 5.5) · **Autor:** Manuela · **Hora:** 12:20
```
Foi instruido pelo líder da equipe que as telas fossem pensadas seguindo a premissa do mobile first. Realize os ajustes necessários para que as versões de avaliação atendam este pedido, lembrando que a leitura no smartphone é diferente de telas maiores e necessita de tamanhos diferentes e responsivos.  A maioria dos usuários utilizará esta solução no celular e não no computador.
```
