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

---

## Site novo (dezembro/2026)

O site novo (páginas Início, Projetos, Sobre, Contato e a página de cada projeto) lê do Supabase:

| Tabela | O que guarda |
|---|---|
| `projetos` | Cada projeto: nome, endereço (slug), formato (banner/quadrado), capa, imagens da página, se aparece no **slide do topo** e em que ordem, visível ou não. |
| `site_novo` | E-mail, WhatsApp, Instagram e LinkedIn do rodapé. |

Estrutura em `supabase/site-novo.sql`. As tabelas antigas (`site_conteudo`, `midias`, `redes_sociais`) não foram mexidas.

**No painel /admin:**
- **Projetos**: criar, editar, reordenar, ocultar e excluir projetos. A estrela ★ coloca o projeto no slide do topo da página inicial (pode marcar vários). A ordem do slide é ajustada no quadro "Slide do topo".
- **Contato e redes**: e-mail, WhatsApp, Instagram, LinkedIn. Campo vazio esconde o link.
- **Equipe** e **Mensagens**: iguais a antes.

Se o Supabase estiver fora do ar ou sem projetos, o site usa `js/oliva-dados.js` como reserva.

**Backup do painel antigo:** pasta `backup-painel-antigo-2026-12-17/` (painel, scripts, SQL e os dados das tabelas antigas em JSON). A página antiga continua em `index-antigo.html`.

## Editor visual (aba "Editar site" no painel)

A tabela `site_blocos` guarda o que for editado na aba **Editar site**: textos do Sobre, dos Serviços e do rodapé, o logo (normal e claro) e o tema (cores e fontes). Estrutura em `supabase/site-blocos.sql`.

- Clique num texto da prévia e escreva por cima. Clique no logo para trocar.
- Cores e fontes ficam no painel ao lado. Se o roxo ficar difícil de ler sobre o fundo, aparece um aviso.
- Nada vai para o ar até clicar em **Salvar e publicar**. **Descartar** desfaz o que não foi salvo.
- **Restaurar textos e visual originais** apaga tudo da tabela e o site volta ao conteúdo do HTML.

## Ajustes pedidos pela cliente (22/12/2026)

- **Sobre** e **Serviços** com tamanhos e posições do PDF "SITE OLIVA" (variáveis `--fs-secao-titulo` e `--fs-secao-texto` em `css/oliva.css`).
- **Transição entre páginas**: clicar em qualquer link interno sobe a cortina com a logo (`js/oliva.js`, bloco "Transição ao trocar de página").
- **Flor** no mouse e no ícone da aba: `assets/oliva/flor-*.png`.
- Versão anterior em `backup-antes-ajustes-2026-12-22/`.

## Portfólio (23/12/2026)

- Projetos em **retângulos iguais**, um embaixo do outro, com **nome e tags** em cima. O padrão da grade agora é Lista (dá para trocar em Editar site → Portfólio).
- Página do projeto: 1ª imagem (mais comprida no celular), depois nome, tags e texto, depois as outras imagens.
- Tags e texto são escritos no painel, dentro de cada projeto (colunas `tags` e `descricao` da tabela `projetos`).

## Banner do topo e imagens de celular (23/12/2026)

- O banner agora é **separado do portfólio**: Editar site → Banner do topo. Aceita imagens e vídeos, uma versão para computador e outra para celular, link opcional para um projeto e o tempo de troca. Fica em `site_blocos`, chave `banner`.
- A estrela ★ dos projetos saiu. Enquanto o banner não for editado, o site usa os projetos que já estavam marcados (`na_hero`).
- Cada projeto pode ter capa e 1ª imagem próprias para o celular (`capa_celular_url`, `abertura_celular_url`).

## Construtor de páginas e fontes (23/12/2026)

- **Blocos** em qualquer página e dentro de cada projeto: texto, imagem, imagem + texto, galeria, vídeo, chamada com botão, depoimento, perguntas, logos, letreiro e espaço. Dá para arrastar, duplicar, esconder e excluir. As seções originais também mudam de ordem e podem ser escondidas.
- Cada página fica em `site_blocos`, chave `pagina.<nome>` (projetos: `pagina.projeto_<id>`), em JSON. Chave vazia ou ausente = página original.
- `js/blocos.js`: desenho dos blocos e biblioteca de fontes (site e painel). `admin/tipos.js`: campos de cada bloco no painel. `js/editor.js` e `css/editor.css`: ferramentas da prévia, só carregadas no painel.
- **Fontes**: 25 prontas em `fonts/biblioteca/` (licença OFL) mais as enviadas pela cliente (`site_blocos`, chave `fontes`; arquivos no Storage, pasta `fontes/`).
- **Painel**: desfazer/refazer (Ctrl+Z / Ctrl+Shift+Z), Ctrl+S publica, rascunho guardado no navegador, fotos acima de 1,2 MB viram WebP com até 2800 px.

## Google / SEO (23/12/2026)

- As páginas chegam **prontas do servidor** (título, descrição, imagem de compartilhamento, dados estruturados e textos): `middleware.js` direciona para `api/pagina.mjs`; o `js/oliva.js` assume depois. O que for publicado no painel aparece para o Google em cerca de 1 minuto.
- Cada projeto tem endereço próprio: `/projetos/<nome>/`. Os antigos `/projeto/?p=<nome>` redirecionam (301).
- **Aba Google no painel** (e dentro de cada projeto): título, descrição e imagem de compartilhamento, com prévia. Fica em `site_blocos`, chave `seo`. Vazio = texto automático.
- `/sitemap.xml` é gerado de `api/sitemap.mjs`; `robots.txt`, `404.html` e `vercel.json` completam.
- `google7138c33e6d41fd98.html` comprova o site no Search Console: **não apagar**.
- `.vercelignore` tira do ar arquivos do site antigo; eles continuam no repositório.
- **Domínio próprio**: ao ligar na Vercel, os endereços oficiais passam para ele sozinhos. Depois, criar a nova propriedade no Search Console, trocar o endereço do sitemap em `robots.txt` e reenviar o sitemap.
