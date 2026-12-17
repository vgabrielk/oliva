-- =====================================================================
--  Oliva · Editor visual (dezembro/2026)
--  Guarda os textos, o logo e o tema (cores e fontes) editados na aba
--  "Editar site" do painel. Cada linha é um item: chave → valor.
--  Linha ausente = o site usa o texto/visual original do HTML.
-- =====================================================================
create table if not exists public.site_blocos (
  chave      text primary key check (chave ~ '^[a-z0-9_.]{1,60}$'),
  valor      text not null default '' check (char_length(valor) <= 20000),
  updated_at timestamptz not null default now()
);
drop trigger if exists site_blocos_touch on public.site_blocos;
create trigger site_blocos_touch before update on public.site_blocos
  for each row execute function public.touch_updated_at();

alter table public.site_blocos enable row level security;
drop policy if exists "blocos: leitura publica" on public.site_blocos;
create policy "blocos: leitura publica" on public.site_blocos for select to anon, authenticated using (true);
drop policy if exists "blocos: admin edita" on public.site_blocos;
create policy "blocos: admin edita" on public.site_blocos for all to authenticated using (public.is_admin()) with check (public.is_admin());

grant select on public.site_blocos to anon, authenticated;
grant insert, update, delete on public.site_blocos to authenticated;
