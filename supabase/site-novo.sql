-- =====================================================================
--  Oliva · Site novo (dezembro/2026)
--  Tabelas que o site novo e o painel /admin usam.
--  As tabelas antigas (site_conteudo, midias, redes_sociais) NÃO são
--  alteradas: ficam como backup do site antigo.
--  Pode ser executado mais de uma vez sem quebrar (idempotente).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Projetos (grade do portfólio, página de cada projeto e slide do topo)
-- ---------------------------------------------------------------------
create table if not exists public.projetos (
  id          bigint generated always as identity primary key,
  slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  titulo      text not null check (char_length(titulo) between 1 and 120),
  formato     text not null default 'quadrado' check (formato in ('banner', 'quadrado')),
  capa_url    text not null default '',
  midias      text[] not null default '{}',
  na_hero     boolean not null default false,   -- aparece no slide do topo
  hero_url    text not null default '',          -- imagem/vídeo do slide (vazio = usa a capa)
  hero_ordem  int  not null default 0,
  ordem       int  not null default 0,
  ativo       boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists projetos_ordem_idx on public.projetos (ordem, id);

drop trigger if exists projetos_touch on public.projetos;
create trigger projetos_touch before update on public.projetos
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- 2. Contatos do site novo (uma linha só, id = 1)
-- ---------------------------------------------------------------------
create table if not exists public.site_novo (
  id         int primary key default 1 check (id = 1),
  email      text not null default '',
  whatsapp   text not null default '',
  instagram  text not null default '',
  linkedin   text not null default '',
  updated_at timestamptz not null default now()
);

drop trigger if exists site_novo_touch on public.site_novo;
create trigger site_novo_touch before update on public.site_novo
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- 3. Segurança: visitantes só leem; só admins editam
-- ---------------------------------------------------------------------
alter table public.projetos  enable row level security;
alter table public.site_novo enable row level security;

drop policy if exists "projetos: leitura publica" on public.projetos;
create policy "projetos: leitura publica" on public.projetos
  for select to anon using (ativo);
drop policy if exists "projetos: leitura logado" on public.projetos;
create policy "projetos: leitura logado" on public.projetos
  for select to authenticated using (ativo or public.is_admin());
drop policy if exists "projetos: admin edita" on public.projetos;
create policy "projetos: admin edita" on public.projetos
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "site_novo: leitura publica" on public.site_novo;
create policy "site_novo: leitura publica" on public.site_novo
  for select to anon, authenticated using (true);
drop policy if exists "site_novo: admin edita" on public.site_novo;
create policy "site_novo: admin edita" on public.site_novo
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

grant select on public.projetos, public.site_novo to anon, authenticated;
grant insert, update, delete on public.projetos, public.site_novo to authenticated;

-- ---------------------------------------------------------------------
-- 4. Conteúdo inicial (o que está no site hoje)
-- ---------------------------------------------------------------------
insert into public.site_novo (id, email, whatsapp, instagram, linkedin)
values (1, 'luisafelix.designer@gmail.com', '5551995081719', 'https://www.instagram.com/', 'https://www.linkedin.com/')
on conflict (id) do nothing;

insert into public.projetos (slug, titulo, formato, capa_url, midias, na_hero, hero_url, hero_ordem, ordem)
select * from (values
  ('secret-garden', 'Secret Garden', 'banner', '/assets/oliva/secret-garden-banner.jpg',
    array['/assets/oliva/secret-garden-banner.jpg','/assets/oliva/secret-garden-icones.jpg','/assets/oliva/secret-garden-cores.jpg'],
    true, '/assets/oliva/secret-garden-banner.jpg', 2, 1),
  ('natal', 'Projeto de Natal', 'quadrado', '/assets/oliva/natal-foto.jpg',
    array['/assets/oliva/natal-foto.jpg'], false, '', 0, 2),
  ('group', 'Group', 'quadrado', '/assets/oliva/group.jpg',
    array['/assets/oliva/group.jpg'], false, '', 0, 3),
  ('vita-lenta', 'Vita Lenta', 'banner', '/assets/oliva/vita-lenta-banner.jpg',
    array['/assets/oliva/vita-lenta-1.jpg','/assets/oliva/vita-lenta-2.jpg','/assets/oliva/vita-lenta-3.jpg','/assets/oliva/vita-lenta-4.jpg'],
    true, '/assets/oliva/vita-lenta-banner.jpg', 1, 4)
) as v(slug, titulo, formato, capa_url, midias, na_hero, hero_url, hero_ordem, ordem)
where not exists (select 1 from public.projetos);

-- ---------------------------------------------------------------------
-- 5. Layout da página de cada projeto (editor visual)
--    empilhado = retângulos um embaixo do outro (padrão)
--    colunas   = duas colunas
--    destaque  = uma imagem grande, depois duas lado a lado, e repete
-- ---------------------------------------------------------------------
alter table public.projetos add column if not exists layout text not null default 'empilhado';
alter table public.projetos drop constraint if exists projetos_layout_check;
alter table public.projetos add constraint projetos_layout_check check (layout in ('empilhado', 'colunas', 'destaque'));

-- ---------------------------------------------------------------------
-- 6. Tags e texto de cada projeto (dezembro/2026)
-- ---------------------------------------------------------------------
alter table public.projetos add column if not exists tags text[] not null default '{}';
alter table public.projetos add column if not exists descricao text not null default '';

-- ---------------------------------------------------------------------
-- 7. Versões para celular (vazio = usa a imagem do computador)
--    O banner do topo fica na tabela site_blocos, chave 'banner'.
-- ---------------------------------------------------------------------
alter table public.projetos add column if not exists capa_celular_url text not null default '';
alter table public.projetos add column if not exists abertura_celular_url text not null default '';
