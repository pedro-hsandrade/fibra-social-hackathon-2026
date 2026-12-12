# Roteiro de teste da P01 (back-end no Supabase)

Mostra, no projeto Supabase de verdade, as regras do back-end funcionando com a proposta **P01** ("Reforço que transforma", edital OP01 "Infância Protegida 2027"). Tudo com dados sintéticos.

O script [`frontend/scripts/roteiro-p01.ts`](../frontend/scripts/roteiro-p01.ts) faz os passos sozinho e mostra ✔ ou ✘. Ele usa só a **chave publicável** e o login de um usuário comum. **Nunca** coloque a chave secreta nem a senha do banco aqui.

## Antes de rodar (uma vez)

1. Aplicar as 6 migrações em `supabase/migrations/` (o último é `20261212120500_usar_ia.sql`).
2. Authentication → Providers → Email: desligar "Allow new users to sign up".
3. Authentication → Users: criar o usuário da ONG (e-mail e senha só com você).
4. Rodar a carga dos CSVs (cria a organização de demonstração, a P01, as 18 oportunidades etc.), com o mesmo e-mail do passo 3 (veja `frontend/scripts/carregar.ts`).
5. Publicar as funções (`supabase/README.md`, seção "Publicar") e cadastrar os segredos. Para ver a IA de verdade, falta o `ANTHROPIC_API_KEY`; sem ele o rascunho sai pelo modelo de texto e o roteiro avisa.

## Rodar (PowerShell, dentro de `frontend/`)

```powershell
$env:SUPABASE_URL = "https://nkczcpfqwngqxylwbarb.supabase.co"
$env:SUPABASE_ANON_KEY = "<chave publicável, sb_publishable_...>"
$env:TESTE_EMAIL = "<e-mail do usuário de teste>"
$s = Read-Host -AsSecureString "Senha"; $env:TESTE_SENHA = [Net.NetworkCredential]::new('', $s).Password
npm run roteiro:p01
```

Ao terminar, feche o terminal (ou rode `Remove-Item Env:TESTE_SENHA`) para a senha não ficar na sessão.

## O que cada parte prova

| Passos | O que mostra | Critério |
|---|---|---|
| 1 a 4 | Login funciona, carga feita (18 oportunidades, P01 em "Em preparação") | — |
| 2, 5 | Sem login, a RLS e as funções recusam | segurança |
| 6, 14 | Campo desconhecido (tentar escolher a organização) é recusado | segurança |
| 7 | Rascunho sem IA: 9 seções, aviso "Rascunho gerado sem IA", status não muda | CA-31 |
| 8, 9 | Rascunho com a IA na proposta que já existe, sem criar outra | CA-27 |
| 10 | O texto não soma programas (nada de "190 crianças") | CA-30 |
| 11 | Nenhum marcador `[NOME_OSC]` sobra no texto final | CA-57 |
| 12, 13 | "Pronta para envio" bloqueada com as faltas; não dá para pular etapas | RN-09 |
| 15 | Depois de tudo, a P01 continua "Em preparação" | — |

O modo padrão **não altera** documentos, orçamento nem status.

## Caminho completo até "Pronta para envio" (altera a demonstração)

Renova as certidões Estadual e FGTS, cria o orçamento (R$ 50.000), resolve os `[PREENCHER]`, marca "Revisei o rascunho", muda a P01 para "Pronta para envio" e volta uma etapa:

```powershell
npm run roteiro:p01 -- --completo --confirmo-host=nkczcpfqwngqxylwbarb.supabase.co
```

Para voltar ao começo, rode de novo a carga. Se o passo 19 falhar, leia as "faltas": o veredito da OP01 precisa ser "Atende".

## Se algo falhar

| Sintoma | Causa provável |
|---|---|
| Passo 1 falha | E-mail ou senha errados, ou o usuário não foi criado |
| Passo 3 mostra 0 | A carga não rodou, ou o usuário não é membro da organização de demonstração |
| Passos 5 a 15 com HTTP 404 | A função não foi publicada |
| Passo 8 com 500 | Falta aplicar a migração `usar_ia` (a função lê `perfil_osc.usar_ia`) |
| Passo 9 avisa "A IA NÃO escreveu nenhuma seção" | Falta `ANTHROPIC_API_KEY`, o limite diário acabou ou o "Usar IA" está desligado. O rascunho por modelo de texto continua valendo |

## O que este roteiro não cobre

E-mail de formalização e lembretes (precisa de Resend e Telegram configurados), o agendamento diário (pg_cron), as telas, e a qualidade do texto da IA (leia o rascunho com os próprios olhos).
