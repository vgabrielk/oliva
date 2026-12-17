-- =====================================================================
--  Equipe: convites de administradores por link
--  Fluxo: admin cria convite (e-mail) -> recebe link com código único ->
--  a pessoa cria conta (ou entra, se já tiver) pelo link -> vira admin.
-- =====================================================================

create table if not exists public.convites_admin (
  id          bigint generated always as identity primary key,
  email       text not null check (email = lower(email) and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  codigo      text not null unique default replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''),
  criado_por  uuid default auth.uid() references auth.users (id) on delete set null,
  created_at  timestamptz not null default now(),
  expira_em   timestamptz not null default now() + interval '7 days'
);
create unique index if not exists convites_admin_email_idx on public.convites_admin (email);

alter table public.convites_admin enable row level security;
drop policy if exists "convites: admin gerencia" on public.convites_admin;
create policy "convites: admin gerencia" on public.convites_admin
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, delete on public.convites_admin to authenticated;

-- Promove a admin quem cria conta com e-mail + código de convite válidos
create or replace function public.promover_admin_pre_aprovado()
returns trigger language plpgsql security definer set search_path = '' as $f$
declare v_id bigint;
begin
  select c.id into v_id from public.convites_admin c
   where c.email = lower(new.email)
     and c.codigo = coalesce(new.raw_user_meta_data ->> 'convite', '')
     and c.expira_em > now();
  if v_id is not null then
    insert into public.admins (user_id) values (new.id) on conflict do nothing;
    delete from public.convites_admin where id = v_id;
  end if;
  return new;
end; $f$;
revoke execute on function public.promover_admin_pre_aprovado() from public, anon, authenticated;

drop trigger if exists on_auth_user_admin on auth.users;
create trigger on_auth_user_admin after insert on auth.users
  for each row execute function public.promover_admin_pre_aprovado();

-- Quem já tem conta aceita o convite estando logado
create or replace function public.aceitar_convite(p_codigo text)
returns boolean language plpgsql security definer set search_path = '' as $f$
declare v_id bigint; v_email text;
begin
  select lower(email) into v_email from auth.users where id = auth.uid();
  if v_email is null then return false; end if;
  select id into v_id from public.convites_admin
   where codigo = p_codigo and email = v_email and expira_em > now();
  if v_id is null then return false; end if;
  insert into public.admins (user_id) values (auth.uid()) on conflict do nothing;
  delete from public.convites_admin where id = v_id;
  return true;
end; $f$;
revoke execute on function public.aceitar_convite(text) from public, anon;
grant execute on function public.aceitar_convite(text) to authenticated;

-- Lista a equipe (só para admins)
create or replace function public.equipe()
returns table (user_id uuid, email text, desde timestamptz, ultimo_acesso timestamptz, voce boolean)
language plpgsql stable security definer set search_path = '' as $f$
begin
  if not public.is_admin() then raise exception 'sem permissão'; end if;
  return query
    select a.user_id, u.email::text, a.created_at, u.last_sign_in_at, a.user_id = auth.uid()
      from public.admins a join auth.users u on u.id = a.user_id
     order by a.created_at;
end; $f$;
revoke execute on function public.equipe() from public, anon;
grant execute on function public.equipe() to authenticated;

-- Remove acesso de alguém (não permite remover a si mesmo)
create or replace function public.remover_admin(p_user uuid)
returns void language plpgsql security definer set search_path = '' as $f$
begin
  if not public.is_admin() then raise exception 'sem permissão'; end if;
  if p_user = auth.uid() then raise exception 'Você não pode remover o próprio acesso.'; end if;
  delete from public.admins where user_id = p_user;
end; $f$;
revoke execute on function public.remover_admin(uuid) from public, anon;
grant execute on function public.remover_admin(uuid) to authenticated;
