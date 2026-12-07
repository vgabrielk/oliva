// Edge Function: meta-budget-scheduler
//
// Lê a tabela `ad_budget_schedules`, e para cada regra ativa cujo horário de
// aumento/diminuição já passou hoje (e ainda não foi executado hoje), aplica
// o orçamento configurado em todas as campanhas/conjuntos de anúncios ATIVOS
// da conta de anúncios correspondente, via Marketing API do Meta.
//
// Pensada pra ser chamada a cada 10-15 min por um Cron Job do Supabase
// (Database > Cron Jobs) ou por pg_cron + pg_net. Ver README.md.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const GRAPH_API_VERSION = 'v21.0'

const META_ACCESS_TOKEN = Deno.env.get('META_ACCESS_TOKEN')
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

if (!META_ACCESS_TOKEN) {
  console.error('META_ACCESS_TOKEN não configurado. Rode: supabase secrets set META_ACCESS_TOKEN=...')
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

type Schedule = {
  id: string
  label: string
  ad_account_id: string
  budget_high_cents: number
  budget_low_cents: number
  time_increase: string // 'HH:MM:SS'
  time_decrease: string
  timezone: string
  active: boolean
  dry_run: boolean
  last_increase_date: string | null
  last_decrease_date: string | null
}

type Target = { id: string; type: 'campaign' | 'adset'; name: string }

function nowInTz(timeZone: string) {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
  const parts = Object.fromEntries(fmt.formatToParts(new Date()).map((p) => [p.type, p.value]))
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`, // YYYY-MM-DD
    time: `${parts.hour}:${parts.minute}`, // HH:MM
  }
}

function hhmm(t: string) {
  return t.slice(0, 5) // 'HH:MM:SS' -> 'HH:MM'
}

async function metaGet(path: string, params: Record<string, string>) {
  const url = new URL(`https://graph.facebook.com/${GRAPH_API_VERSION}/${path}`)
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)
  url.searchParams.set('access_token', META_ACCESS_TOKEN!)
  const res = await fetch(url.toString())
  const json = await res.json()
  if (!res.ok) throw new Error(`GET ${path} falhou: ${JSON.stringify(json)}`)
  return json
}

async function metaPost(path: string, body: Record<string, string>) {
  const url = `https://graph.facebook.com/${GRAPH_API_VERSION}/${path}`
  const form = new URLSearchParams({ ...body, access_token: META_ACCESS_TOKEN! })
  const res = await fetch(url, { method: 'POST', body: form })
  const json = await res.json()
  if (!res.ok) throw new Error(`POST ${path} falhou: ${JSON.stringify(json)}`)
  return json
}

async function logRun(entry: Record<string, unknown>) {
  const { error } = await supabase.from('ad_budget_run_log').insert(entry)
  if (error) console.error('Falha ao gravar log:', error.message)
}

// Descobre os alvos certos pra alterar orçamento: campanhas ativas que usam
// orçamento no nível de campanha (CBO), e para as demais, os conjuntos de
// anúncios ativos dentro delas (ABO).
async function findTargets(accountId: string): Promise<Target[]> {
  const campaigns = await metaGet(`${accountId}/campaigns`, {
    fields: 'id,name,effective_status,daily_budget',
    effective_status: JSON.stringify(['ACTIVE']),
    limit: '200',
  })

  const targets: Target[] = []

  for (const campaign of campaigns.data ?? []) {
    if (campaign.daily_budget !== undefined && campaign.daily_budget !== null) {
      targets.push({ id: campaign.id, type: 'campaign', name: campaign.name })
    } else {
      const adsets = await metaGet(`${campaign.id}/adsets`, {
        fields: 'id,name,effective_status',
        effective_status: JSON.stringify(['ACTIVE']),
        limit: '200',
      })
      for (const adset of adsets.data ?? []) {
        targets.push({ id: adset.id, type: 'adset', name: adset.name })
      }
    }
  }

  return targets
}

async function applyBudget(schedule: Schedule, action: 'increase' | 'decrease', budgetCents: number) {
  const targets = await findTargets(schedule.ad_account_id)

  for (const target of targets) {
    if (schedule.dry_run) {
      await logRun({
        schedule_id: schedule.id,
        action,
        ad_account_id: schedule.ad_account_id,
        dry_run: true,
        target_id: target.id,
        target_type: target.type,
        target_name: target.name,
        requested_budget_cents: budgetCents,
        status: 'skipped',
        detail: 'dry_run ativo: nenhuma alteração real foi feita (só simulação)',
      })
      continue
    }

    try {
      await metaPost(target.id, { daily_budget: String(budgetCents) })
      await logRun({
        schedule_id: schedule.id,
        action,
        ad_account_id: schedule.ad_account_id,
        dry_run: false,
        target_id: target.id,
        target_type: target.type,
        target_name: target.name,
        requested_budget_cents: budgetCents,
        status: 'success',
        detail: null,
      })
    } catch (err) {
      await logRun({
        schedule_id: schedule.id,
        action,
        ad_account_id: schedule.ad_account_id,
        dry_run: false,
        target_id: target.id,
        target_type: target.type,
        target_name: target.name,
        requested_budget_cents: budgetCents,
        status: 'error',
        detail: err instanceof Error ? err.message : String(err),
      })
    }
  }

  return targets.length
}

Deno.serve(async (_req) => {
  if (!META_ACCESS_TOKEN) {
    return new Response(JSON.stringify({ error: 'META_ACCESS_TOKEN não configurado' }), { status: 500 })
  }

  const { data: schedules, error } = await supabase
    .from('ad_budget_schedules')
    .select('*')
    .eq('active', true)

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 })
  }

  const results: Record<string, unknown>[] = []

  for (const schedule of (schedules ?? []) as Schedule[]) {
    const { date, time } = nowInTz(schedule.timezone)
    const increaseTime = hhmm(schedule.time_increase)
    const decreaseTime = hhmm(schedule.time_decrease)

    const shouldIncrease = time >= increaseTime && schedule.last_increase_date !== date
    const shouldDecrease = time >= decreaseTime && schedule.last_decrease_date !== date

    if (shouldIncrease) {
      const count = await applyBudget(schedule, 'increase', schedule.budget_high_cents)
      await supabase
        .from('ad_budget_schedules')
        .update({ last_increase_date: date, updated_at: new Date().toISOString() })
        .eq('id', schedule.id)
      results.push({ schedule: schedule.label, action: 'increase', targets: count, dry_run: schedule.dry_run })
    }

    if (shouldDecrease) {
      const count = await applyBudget(schedule, 'decrease', schedule.budget_low_cents)
      await supabase
        .from('ad_budget_schedules')
        .update({ last_decrease_date: date, updated_at: new Date().toISOString() })
        .eq('id', schedule.id)
      results.push({ schedule: schedule.label, action: 'decrease', targets: count, dry_run: schedule.dry_run })
    }
  }

  return new Response(JSON.stringify({ ok: true, results }), {
    headers: { 'Content-Type': 'application/json' },
  })
})
