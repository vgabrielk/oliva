# Meta Ads – automação de orçamento dia/noite (Supabase)

Sobe o orçamento diário das suas campanhas/conjuntos de anúncios às 9h e
reduz às 17h (horário de Brasília), pra duas contas de anúncio do Meta.
Tudo configurável depois direto pelo painel do Supabase, sem mexer em código.

## Como funciona

- Uma tabela `ad_budget_schedules` guarda, por conta de anúncio: horário de
  aumento, horário de diminuição, valor de cada um, e um liga/desliga
  (`active`). Você edita essa tabela pelo **Table Editor** do Supabase —
  igual editar uma planilha.
- Uma Edge Function (`meta-budget-scheduler`) roda a cada ~10-15 min. A cada
  execução ela olha a tabela e, se algum horário configurado já passou hoje
  e ainda não foi aplicado, chama a Marketing API do Meta e atualiza o
  orçamento de todas as campanhas/conjuntos **ativos** daquela conta.
- Toda tentativa (sucesso ou erro) fica registrada na tabela
  `ad_budget_run_log`, pra você conferir se rodou certo.
- O token de acesso do Meta fica guardado como *secret* da função — nunca
  aparece na tabela nem no código.

Já vem configurado com as duas contas que você passou:

| Conta | Sobe às 9h | Desce às 17h |
|---|---|---|
| `act_349079720505287` | R$ 25,00 | R$ 5,00 |
| `act_837891844336313` | R$ 200,00 | R$ 5,00 |

## Pré-requisitos

- Um projeto Supabase já criado (o que você vai usar pra hospedar).
- [Supabase CLI](https://supabase.com/docs/guides/cli) instalado
  (`npm install -g supabase` ou `brew install supabase/tap/supabase`).
- O token de acesso do Meta (permissão `ads_management`) — recomendo trocar
  por um **token de Usuário de Sistema** antes de deixar isso rodando de
  verdade, porque token de usuário pessoal pode expirar/invalidar sozinho.

## Passo a passo

### 1. Ligar o projeto local ao seu projeto Supabase

```bash
cd meta-budget-scheduler
supabase login
supabase link --project-ref SEU_PROJECT_REF
```

(`SEU_PROJECT_REF` está em Project Settings > General, no painel do Supabase.)

### 2. Criar as tabelas

```bash
supabase db push
```

Isso roda a migration em `supabase/migrations/`, que cria as tabelas
`ad_budget_schedules` e `ad_budget_run_log` já com as duas contas
cadastradas (em modo `dry_run = true` — ver passo 5).

Alternativa sem CLI: abra o **SQL Editor** no painel do Supabase e cole o
conteúdo do arquivo `supabase/migrations/20260903000000_meta_budget_scheduler.sql`.

### 3. Guardar o token do Meta como secret

```bash
supabase secrets set META_ACCESS_TOKEN=seu_token_aqui
```

### 4. Publicar a Edge Function

```bash
supabase functions deploy meta-budget-scheduler
```

Anote a URL que aparece (algo como
`https://SEU_PROJECT_REF.supabase.co/functions/v1/meta-budget-scheduler`).

### 5. Testar antes de confiar (modo simulação)

As duas contas já entram com `dry_run = true`: a função roda, calcula tudo
certinho, grava no log, mas **não muda orçamento nenhum de verdade**.

No painel do Supabase, vá em **Edge Functions > meta-budget-scheduler** e
clique em "Invoke"/"Test" pra rodar uma vez manualmente (ou espere o
horário de 9h/17h chegar, se já estiver com o Cron Job configurado — passo
6). Depois olhe a tabela `ad_budget_run_log` no Table Editor: confira se os
nomes das campanhas/conjuntos batem com o que você esperava e se o valor em
`requested_budget_cents` está certo (2500 = R$25, 20000 = R$200, 500 = R$5).

Só depois disso, edite as duas linhas em `ad_budget_schedules` e mude
`dry_run` para `false` pra valer de verdade.

### 6. Agendar a execução automática

No painel do Supabase: **Database > Cron Jobs > New Job**.

- Tipo: HTTP Request (ou "Supabase Edge Function", se essa opção aparecer
  no seu projeto — ela já preenche a autenticação sozinha).
- URL: a URL da função do passo 4.
- Método: `POST`.
- Cabeçalho: `Authorization: Bearer <sua anon key>` (a "anon key" fica em
  Project Settings > API — pode usar ela mesma, não precisa da service role
  aqui).
- Agendamento (cron): `*/10 * * * *` (a cada 10 minutos).

Se preferir configurar isso via SQL em vez do painel, dá pra usar
`pg_cron` + `pg_net` — me avisa que eu te passo o script equivalente.

## Como mudar horários, valores ou adicionar/remover conta depois

Tudo isso é só editar a tabela `ad_budget_schedules` pelo Table Editor do
Supabase, sem tocar em código:

- Mudar horário ou valor: edite as colunas `time_increase`, `time_decrease`,
  `budget_high_cents`, `budget_low_cents` da linha da conta.
- Pausar uma conta sem apagar a regra: desmarque `active`.
- Adicionar uma nova conta: insira uma nova linha (Insert row), com o
  `ad_account_id` no formato `act_XXXXXXXXXXX`.
- Remover uma conta: apague a linha.

Lembrete: os valores de orçamento são em **centavos** (R$1,00 = 100).

## Limitações que vale saber

- O Meta não deixa o orçamento mudar toda hora sem afetar a entrega dos
  anúncios: trocar 2x por dia (como aqui) é tranquilo, mas evite adicionar
  trocas extras sem necessidade.
- A automação aplica o orçamento a **todas** as campanhas/conjuntos ativos
  da conta — não dá pra escolher campanha específica com o desenho atual.
  Se precisar disso, dá pra adicionar um campo de filtro na tabela.
- Contas com mais de 200 campanhas ativas simultâneas não são totalmente
  cobertas nesta primeira versão (sem paginação) — não deve ser o caso aqui.
