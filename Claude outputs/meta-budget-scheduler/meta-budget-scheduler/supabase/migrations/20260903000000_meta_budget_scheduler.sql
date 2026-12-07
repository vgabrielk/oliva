-- Meta Ads budget scheduler: tabelas de configuração e log
-- Rode isso via `supabase db push` (ou cole no SQL Editor do painel do Supabase).

create extension if not exists pgcrypto;

-- ==========================================================================
-- Tabela de configuração: cada linha é uma "regra" de dia/noite para uma
-- conta de anúncios. Edite livremente pelo Table Editor do Supabase --
-- não precisa mexer em código pra mudar horário, valor ou ligar/desligar.
-- ==========================================================================
create table if not exists public.ad_budget_schedules (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  ad_account_id text not null,               -- formato: act_XXXXXXXXXXX
  budget_high_cents integer not null,        -- orçamento "de dia", em centavos (R$25,00 = 2500)
  budget_low_cents integer not null,         -- orçamento "de noite", em centavos (R$5,00 = 500)
  time_increase time not null default '09:00',
  time_decrease time not null default '17:00',
  timezone text not null default 'America/Sao_Paulo',
  active boolean not null default true,      -- desmarque pra pausar a regra sem apagar
  dry_run boolean not null default true,     -- true = só simula e grava no log, não muda nada de verdade
  last_increase_date date,                   -- controle interno, não precisa editar
  last_decrease_date date,                   -- controle interno, não precisa editar
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.ad_budget_schedules is
  'Configuração de horário/valor de orçamento por conta de anúncios do Meta. Edite pelo Table Editor.';
comment on column public.ad_budget_schedules.ad_account_id is
  'ID da conta de anúncios no formato act_XXXXXXXXXXX';
comment on column public.ad_budget_schedules.budget_high_cents is
  'Orçamento diário "de dia", em centavos. R$25,00 = 2500. (Meta usa centavos para BRL.)';
comment on column public.ad_budget_schedules.budget_low_cents is
  'Orçamento diário "de noite", em centavos. R$5,00 = 500.';
comment on column public.ad_budget_schedules.dry_run is
  'Enquanto true, a automação só calcula e grava no log o que faria — não altera orçamento real. Deixe true até conferir o log.';

-- ==========================================================================
-- Log de execução: toda tentativa de alteração fica registrada aqui,
-- pra você conseguir conferir se rodou certo (ou por que não rodou).
-- ==========================================================================
create table if not exists public.ad_budget_run_log (
  id bigint generated always as identity primary key,
  schedule_id uuid references public.ad_budget_schedules(id) on delete set null,
  action text not null check (action in ('increase','decrease')),
  ad_account_id text not null,
  dry_run boolean not null default false,
  target_id text,
  target_type text,               -- 'campaign' (CBO) ou 'adset' (ABO)
  target_name text,
  requested_budget_cents integer,
  status text not null check (status in ('success','error','skipped')),
  detail text,
  run_at timestamptz not null default now()
);

comment on table public.ad_budget_run_log is
  'Histórico de cada alteração (ou tentativa) de orçamento feita pela automação.';

-- ==========================================================================
-- Segurança: mantém essas tabelas fora da API pública do Supabase.
-- Só a service role (usada pela Edge Function) e você (via painel) acessam.
-- ==========================================================================
alter table public.ad_budget_schedules enable row level security;
alter table public.ad_budget_run_log enable row level security;
-- Nenhuma policy criada para "anon"/"authenticated" de propósito:
-- isso bloqueia acesso via API pública por padrão.

-- ==========================================================================
-- Seed inicial com as duas contas que você passou.
-- dry_run começa true de propósito — veja o README antes de desligar.
-- ==========================================================================
insert into public.ad_budget_schedules
  (label, ad_account_id, budget_high_cents, budget_low_cents, time_increase, time_decrease, dry_run)
values
  ('Conta 505287', 'act_349079720505287', 2500,  500, '09:00', '17:00', true),
  ('Conta 336313', 'act_837891844336313', 20000, 500, '09:00', '17:00', true)
on conflict do nothing;
