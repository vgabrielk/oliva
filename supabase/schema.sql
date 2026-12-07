-- =====================================================================
--  Oliva · Luisa Felix — Integração Supabase (gerenciamento do site)
--  Rode este arquivo inteiro no Supabase: SQL Editor → New query → Run
--  Pode ser executado mais de uma vez sem quebrar (idempotente).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Administradores
--    Só usuários listados aqui conseguem editar o site.
-- ---------------------------------------------------------------------
create table if not exists public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

drop policy if exists "admins: ver a si mesmo" on public.admins;
create policy "admins: ver a si mesmo" on public.admins
  for select to authenticated using (user_id = auth.uid());

-- ---------------------------------------------------------------------
-- 2. Conteúdo principal (uma linha só, id = 1)
-- ---------------------------------------------------------------------
create table if not exists public.site_conteudo (
  id                int primary key default 1 check (id = 1),
  titulo            text not null default 'Luisa Felix',
  numero            text not null default '01',
  servicos          text[] not null default '{}',
  bio               text not null default '',
  hero_video_url    text not null default '',
  titulo_rodape     text not null default '',
  data_rodape       text not null default '',
  frase             text not null default '',
  email             text not null default '',
  whatsapp_numero   text not null default '',
  whatsapp_exibicao text not null default '',
  endereco          text not null default '',
  designer          text not null default '',
  estudio           text not null default '',
  copyright         text not null default '',
  updated_at        timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 3. Mídias do projeto (vídeos e imagens da página)
-- ---------------------------------------------------------------------
create table if not exists public.midias (
  id         bigint generated always as identity primary key,
  tipo       text not null check (tipo in ('video', 'imagem')),
  url        text not null,
  alt        text not null default '',
  ordem      int  not null default 0,
  ativo      boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists midias_ordem_idx on public.midias (ordem);

-- ---------------------------------------------------------------------
-- 4. Redes sociais (rodapé)
-- ---------------------------------------------------------------------
create table if not exists public.redes_sociais (
  id         bigint generated always as identity primary key,
  nome       text not null,
  url        text not null,
  ordem      int  not null default 0,
  ativo      boolean not null default true
);

-- ---------------------------------------------------------------------
-- 5. Mensagens do formulário de contato
-- ---------------------------------------------------------------------
create table if not exists public.mensagens (
  id         bigint generated always as identity primary key,
  nome       text not null check (char_length(nome) between 1 and 200),
  email      text not null check (char_length(email) between 3 and 200 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  telefone   text not null default '' check (char_length(telefone) <= 50),
  mensagem   text not null check (char_length(mensagem) between 1 and 5000),
  lida       boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists mensagens_created_idx on public.mensagens (created_at desc);

-- Atualiza updated_at automaticamente
create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end; $$;

drop trigger if exists site_conteudo_touch on public.site_conteudo;
create trigger site_conteudo_touch before update on public.site_conteudo
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- 6. Segurança (Row Level Security)
--    Visitantes: leem o conteúdo público e só ENVIAM mensagens.
--    Admins: fazem tudo.
-- ---------------------------------------------------------------------
alter table public.site_conteudo enable row level security;
alter table public.midias        enable row level security;
alter table public.redes_sociais enable row level security;
alter table public.mensagens     enable row level security;

-- site_conteudo
drop policy if exists "conteudo: leitura publica" on public.site_conteudo;
create policy "conteudo: leitura publica" on public.site_conteudo
  for select to anon, authenticated using (true);
drop policy if exists "conteudo: admin edita" on public.site_conteudo;
create policy "conteudo: admin edita" on public.site_conteudo
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- midias
drop policy if exists "midias: leitura publica" on public.midias;
create policy "midias: leitura publica" on public.midias
  for select to anon using (ativo);
drop policy if exists "midias: leitura logado" on public.midias;
create policy "midias: leitura logado" on public.midias
  for select to authenticated using (ativo or public.is_admin());
drop policy if exists "midias: admin edita" on public.midias;
create policy "midias: admin edita" on public.midias
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- redes_sociais
drop policy if exists "redes: leitura publica" on public.redes_sociais;
create policy "redes: leitura publica" on public.redes_sociais
  for select to anon using (ativo);
drop policy if exists "redes: leitura logado" on public.redes_sociais;
create policy "redes: leitura logado" on public.redes_sociais
  for select to authenticated using (ativo or public.is_admin());
drop policy if exists "redes: admin edita" on public.redes_sociais;
create policy "redes: admin edita" on public.redes_sociais
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- mensagens: qualquer um envia (sem poder marcar como lida); só admin lê/edita/apaga
drop policy if exists "mensagens: envio publico" on public.mensagens;
create policy "mensagens: envio publico" on public.mensagens
  for insert to anon, authenticated with check (lida = false);
drop policy if exists "mensagens: admin le" on public.mensagens;
create policy "mensagens: admin le" on public.mensagens
  for select to authenticated using (public.is_admin());
drop policy if exists "mensagens: admin atualiza" on public.mensagens;
create policy "mensagens: admin atualiza" on public.mensagens
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "mensagens: admin apaga" on public.mensagens;
create policy "mensagens: admin apaga" on public.mensagens
  for delete to authenticated using (public.is_admin());

-- Permissões básicas das roles
grant usage on schema public to anon, authenticated;
grant select on public.site_conteudo, public.midias, public.redes_sociais to anon, authenticated;
grant insert (nome, email, telefone, mensagem) on public.mensagens to anon;
grant select, insert, update, delete on public.site_conteudo, public.midias, public.redes_sociais, public.mensagens to authenticated;
grant select on public.admins to authenticated;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- ---------------------------------------------------------------------
-- 7. Storage: bucket público para uploads de vídeos/imagens
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('site-media', 'site-media', true)
on conflict (id) do update set public = true;

-- (bucket público: arquivos abrem pela URL pública sem precisar de policy de leitura;
--  só o admin pode listar o conteúdo do bucket)
drop policy if exists "site-media: admin lista" on storage.objects;
create policy "site-media: admin lista" on storage.objects
  for select to authenticated using (bucket_id = 'site-media' and public.is_admin());
drop policy if exists "site-media: admin envia" on storage.objects;
create policy "site-media: admin envia" on storage.objects
  for insert to authenticated with check (bucket_id = 'site-media' and public.is_admin());
drop policy if exists "site-media: admin atualiza" on storage.objects;
create policy "site-media: admin atualiza" on storage.objects
  for update to authenticated using (bucket_id = 'site-media' and public.is_admin());
drop policy if exists "site-media: admin apaga" on storage.objects;
create policy "site-media: admin apaga" on storage.objects
  for delete to authenticated using (bucket_id = 'site-media' and public.is_admin());

-- ---------------------------------------------------------------------
-- 8. Conteúdo inicial (o que já está no site hoje)
-- ---------------------------------------------------------------------
insert into public.site_conteudo (
  id, titulo, numero, servicos, bio, hero_video_url, titulo_rodape, data_rodape, frase,
  email, whatsapp_numero, whatsapp_exibicao, endereco, designer, estudio, copyright
) values (
  1,
  'Luisa Felix',
  '01',
  array['Branding & Identidade','Campanhas & Mídias Pagas','Banners & Social Media','Edição de Imagem','Materiais Impressos & Apresentações'],
  'Designer com mais de 2 anos de experiência em branding, campanhas e direção de arte. Foco em soluções visuais criativas e estratégicas que geram impacto real.',
  'images/poster-showcase.mp4',
  'Luisa Felix',
  'Agosto de 2026',
  E'Para nós, o design é o\nmaior vestígio de empresas que optam pelo risco de inovar.',
  'contato@oliva.design',
  '555195081719',
  '+55 51 99508 1719',
  E'Rua Estácio de Sá, Nº 130\nChácara das Pedras\nPorto Alegre, RS. BRASIL',
  'Luisa Felix',
  'Oliva Design Studio',
  '2026 © Oliva · Luisa Felix'
) on conflict (id) do nothing;

insert into public.redes_sociais (nome, url, ordem)
select * from (values
  ('Instagram', 'https://www.instagram.com/', 1),
  ('Behance',   'https://www.behance.net/artefatostudio', 2),
  ('Linkedin',  'https://www.linkedin.com/company/artefato-design-studio/', 3),
  ('Tiktok',    'https://www.tiktok.com/', 4)
) as v(nome, url, ordem)
where not exists (select 1 from public.redes_sociais);

insert into public.midias (tipo, url, alt, ordem)
select * from (values
  ('video',  'https://estudioartefato.com/images/uploads/posts/jordy-motion-logo-reveal-0311-vfinal-v1-1080p.mp4', 'Tela 01', 1),
  ('imagem', 'https://estudioartefato.com/images/uploads/posts/desktop/prancheta-1-copia.jpg', 'Tela 02', 2),
  ('video',  'https://estudioartefato.com/images/uploads/posts/jordy-motion-mascara-mordida-0311-vfinal-v1-1080p.mp4', 'Tela 03', 3),
  ('imagem', 'https://estudioartefato.com/images/uploads/posts/desktop/foto3.jpg', 'Tela 04', 4),
  ('video',  'https://estudioartefato.com/images/uploads/posts/jordy-motion-nascido-do-sol-0311-vfinal-v1-1080p.mp4', 'Tela 05', 5),
  ('imagem', 'https://estudioartefato.com/images/uploads/posts/desktop/prancheta-15.jpg', 'Tela 06', 6),
  ('imagem', 'https://estudioartefato.com/images/uploads/posts/desktop/prancheta-17-copia.jpg', 'Tela 07', 7),
  ('video',  'https://estudioartefato.com/images/uploads/posts/jordy-motion-simbolo-animado-0311-vfinal-v1-1080p.mp4', 'Tela 08', 8),
  ('video',  'https://estudioartefato.com/images/uploads/posts/jordy-motion-fotos-empilhadas-0311-vfinal-v1-1080p.mp4', 'Tela 09', 9),
  ('video',  'https://estudioartefato.com/images/uploads/posts/jordy-motion-keywords-0311-vfinal-v1-1080p.mp4', 'Tela 10', 10),
  ('imagem', 'https://estudioartefato.com/images/uploads/posts/desktop/prancheta-16.jpg', 'Tela 11', 11),
  ('imagem', 'https://estudioartefato.com/images/uploads/posts/desktop/telatela.jpg', 'Tela 12', 12),
  ('imagem', 'https://estudioartefato.com/images/uploads/posts/desktop/telajordy.jpg', 'Tela 13', 13),
  ('video',  'https://estudioartefato.com/images/uploads/posts/jordy-motion-frasegif-0311-vfinal-v1-1080p.mp4', 'Tela 14', 14),
  ('video',  'https://estudioartefato.com/images/uploads/posts/jordy-motion-outofhome-0311-vfinal-1080p.mp4', 'Tela 15', 15),
  ('imagem', 'https://estudioartefato.com/images/uploads/posts/desktop/prancheta-35.jpg', 'Tela 16', 16),
  ('imagem', 'https://estudioartefato.com/images/uploads/posts/desktop/telaout.jpg', 'Tela 17', 17),
  ('imagem', 'https://estudioartefato.com/images/uploads/posts/desktop/telacase.jpg', 'Tela 18', 18),
  ('video',  'https://estudioartefato.com/images/uploads/posts/jordy-motion-site-0311-vfinal-v1-1080p.mp4', 'Tela 19', 19)
) as v(tipo, url, alt, ordem)
where not exists (select 1 from public.midias);

-- ---------------------------------------------------------------------
-- 9. Depois de criar seu usuário em Authentication → Users,
--    rode a linha abaixo trocando o e-mail para torná-lo admin:
--
-- insert into public.admins (user_id)
-- select id from auth.users where email = 'SEU-EMAIL@exemplo.com'
-- on conflict do nothing;
-- ---------------------------------------------------------------------
