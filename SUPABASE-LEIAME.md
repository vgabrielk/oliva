# Site gerenciado pelo Supabase

Projeto Supabase: **analuiza-site** (`mjwvicyuuinaxpzekeoy`, região São Paulo)
Painel do Supabase: https://supabase.com/dashboard/project/mjwvicyuuinaxpzekeoy

## O que foi feito

| Arquivo | Para que serve |
|---|---|
| `js/supabase-config.js` | URL do projeto + chave pública (anon). |
| `js/cms.js` | Lê do banco os textos, mídias e redes e coloca na página. Envia o formulário de contato para a tabela `mensagens`. |
| `admin/` | Painel com login para editar o site (abra `/admin/`). |
| `supabase/schema.sql` | Estrutura do banco (já aplicada no projeto). Serve de backup/documentação. |
| `index.backup-antes-supabase.html` | Cópia do `index.html` antes da mudança. |

No `index.html` só entraram 2 linhas (`supabase-config.js` e `cms.js`). Se o Supabase cair ou a configuração ficar vazia, o site mostra o conteúdo fixo que já estava no HTML.

## O que dá para gerenciar no painel

- **Conteúdo**: nome, número, lista de serviços, bio, vídeo principal (link ou upload), títulos e frase do final, e-mail, WhatsApp, endereço, créditos do rodapé.
- **Mídias**: vídeos e imagens do projeto. Enviar arquivos, colar links, reordenar (↑ ↓), ocultar/mostrar, excluir.
- **Redes sociais**: adicionar, editar, ocultar e remover.
- **Mensagens**: tudo o que chega pelo formulário de contato. Responder por e-mail, marcar como lida, excluir.

## Primeiro acesso (falta só isso)

1. No Supabase, vá em **Authentication → Users → Add user → Create new user**, coloque o e-mail e a senha da administradora e marque **Auto Confirm User**.
2. Em **SQL Editor**, rode (trocando o e-mail):
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'EMAIL-AQUI'
   on conflict do nothing;
   ```
3. Recomendado: em **Authentication → Sign In / Providers**, desligue **Allow new users to sign up**. (Mesmo ligado, quem se cadastrar sozinho não consegue editar nada, porque só quem está na tabela `admins` tem permissão.)

## Segurança

- Visitantes só **leem** o conteúdo público e só **enviam** mensagens. Não leem mensagens de ninguém nem alteram nada.
- Só usuários na tabela `admins` editam conteúdo, mídias, redes e leem mensagens.
- Uploads vão para o bucket público `site-media`. Só admins enviam ou apagam arquivos.
- A chave em `supabase-config.js` é a pública (anon). **Nunca** coloque a `service_role` no site.

## Observações

- Teste o site por um servidor (ex.: `python -m http.server 8420` na pasta e abra `http://localhost:8420`). Abrir o `index.html` direto pelo arquivo não funciona com o painel.
- O plano gratuito do Supabase tem 1 GB de Storage. Para muitos vídeos pesados, prefira links externos (como os atuais) ou comprima os arquivos antes.
- Projetos gratuitos pausam depois de 7 dias sem nenhum acesso. Com o site no ar recebendo visitas, isso não acontece.
