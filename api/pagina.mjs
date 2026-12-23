// Monta a página no servidor: título, descrição, compartilhamento, dados estruturados e o
// conteúdo do painel já no HTML. No navegador, js/oliva.js assume e anima como sempre.
import { ler, esc, site, dados, blocosLib, capaDe, ehVideo, absoluta } from './_oliva.mjs';

const MODELO = { inicio: 'index.html', projetos: 'projetos/index.html', sobre: 'sobre/index.html', contato: 'contato/index.html', projeto: 'projeto/index.html' };
const CAMINHO = { inicio: '/', projetos: '/projetos/', sobre: '/sobre/', contato: '/contato/' };
const NOME = { inicio: 'Início', projetos: 'Projetos', sobre: 'Sobre', contato: 'Contato' };
const linkProjeto = (p) => `/projetos/${encodeURIComponent(p.slug)}/`;
const tagsHtml = (t) => (t || []).length ? `<span class="projeto-tags">${t.map((x) => `<span class="projeto-tag">${esc(x)}</span>`).join('')}</span>` : '';
const midia = (u, alt) => !u ? '' : ehVideo(u) ? `<video src="${esc(u)}" muted loop playsinline preload="metadata"></video>` : `<img src="${esc(u)}" alt="${esc(alt)}" loading="lazy" decoding="async">`;

const linha = (t) => blocosLib().linha(t);

export default async function handler(req, res) {
  const rota = MODELO[req.query.rota] ? req.query.rota : 'inicio', slug = String(req.query.slug || '');
  let html = ler(MODELO[rota]);
  res.setHeader('content-type', 'text/html; charset=utf-8');
  try {
    const d = await dados(), base = site(req, d.seo);
    const p = rota === 'projeto' ? d.projetos.find((x) => x.slug === slug) : null;
    if (rota === 'projeto' && !p) {
      const novo = d.projetos.find((x) => x.id === d.seo.antigos?.[slug]);      // o endereço do projeto mudou
      if (novo) { res.setHeader('cache-control', 'public, s-maxage=300'); res.setHeader('location', linkProjeto(novo)); return res.status(301).end(); }
      res.setHeader('cache-control', 'public, s-maxage=60');
      return res.status(404).send(ler('404.html'));
    }
    html = montar(html, { rota, p, d, base });
    res.setHeader('cache-control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=86400');
    return res.status(200).send(html);
  } catch (e) {
    console.error('[pagina]', e);
    res.setHeader('cache-control', 'no-store');
    // sem banco: a página original funciona sozinha (projeto não tem o que mostrar)
    return res.status(rota === 'projeto' ? 503 : 200).send(html);
  }
}

export function montar(html, { rota, p, d, base }) {
  const s = (p ? d.seo.projetos?.[p.id] : d.seo.paginas?.[rota]) || {};
  const caminho = p ? linkProjeto(p) : CAMINHO[rota], url = base + caminho;
  const tags = p?.tags || [];
  const padrao = blocosLib().seoPadrao(p ? { projeto: p } : { rota });
  const titulo = linha(s.titulo) || padrao.titulo, desc = blocosLib().cortar(s.descricao || padrao.descricao, 160);
  const foto = s.imagem || (p && !ehVideo(capaDe(p)) ? capaDe(p) : '');
  const img = absoluta(base, foto || '/assets/oliva/compartilhar.jpg');

  // ---------- cabeça ----------
  let banner = null;
  if (rota === 'inicio') {
    try { banner = JSON.parse(d.blocos.banner || 'null')?.itens?.[0]; } catch { banner = null; }
    if (!d.blocos.banner) { const h = d.projetos.find((x) => x.na_hero) || d.projetos[0]; if (h) banner = { url: h.hero_url || h.capa_url }; }
  }
  const pre = (u, m) => u && !ehVideo(u) ? `<link rel="preload" as="image" href="${esc(u)}"${m ? ` media="${m}"` : ''} fetchpriority="high">` : '';
  const cabeca = [
    `<title>${esc(titulo)}</title>`, `<meta name="description" content="${esc(desc)}">`, `<link rel="canonical" href="${esc(url)}">`,
    '<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">', '<meta name="author" content="Luisa Felix">', '<meta name="theme-color" content="#3D104B">',
    `<meta property="og:type" content="${p ? 'article' : 'website'}">`, '<meta property="og:site_name" content="Oliva Design">', '<meta property="og:locale" content="pt_BR">',
    `<meta property="og:title" content="${esc(titulo)}">`, `<meta property="og:description" content="${esc(desc)}">`, `<meta property="og:url" content="${esc(url)}">`,
    `<meta property="og:image" content="${esc(img)}">`, foto ? '' : '<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">', `<meta property="og:image:alt" content="${esc(p ? linha(p.titulo) : 'Oliva Design')}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    '<link rel="preconnect" href="https://mjwvicyuuinaxpzekeoy.supabase.co" crossorigin>',
    banner ? (banner.cel ? pre(banner.url, '(min-width: 761px)') + pre(banner.cel, '(max-width: 760px)') : pre(banner.url)) : '',
    `<script type="application/ld+json">${json(estruturados({ rota, p, d, base, url, titulo, desc, img }))}</script>`
  ].filter(Boolean).join('\n');
  html = html.replace(/<title>[\s\S]*?<\/title>\s*<meta name="description"[^>]*>/, () => cabeca).replace('<html lang="pt-BR">', '<html lang="pt-BR" data-servidor>');

  // ---------- corpo ----------
  const b = d.blocos, B = blocosLib();
  html = html.replace(/(<(\w+)[^>]*\sdata-editavel="([^"]+)"[^>]*>)([\s\S]*?)(<\/\2>)/g, (t, abre, _n, k, dentro, fecha) => (b[k] ? abre + esc(b[k]).replace(/\n/g, '<br>') + fecha : t));
  const c = d.contato;
  if (c.email) html = html.replace(/(<a class="contato-email"[^>]*href=")[^"]*("[^>]*>)[^<]*/g, (_t, x, y) => `${x}mailto:${esc(c.email)}${y}${esc(c.email)}`);
  const redes = { whatsapp: c.whatsapp ? 'https://wa.me/' + String(c.whatsapp).replace(/\D/g, '') : '', instagram: c.instagram, linkedin: c.linkedin };
  for (const [k, u] of Object.entries(redes)) if (u) html = html.replace(new RegExp(`(data-rede="${k}" href=")#`, 'g'), (_t, x) => x + esc(u));

  const cartoes = d.projetos.map((x) => `<a class="projeto-item banner sobe" href="${linkProjeto(x)}"><span class="projeto-cab"><span class="projeto-nome">${esc(x.titulo)}</span>${tagsHtml(x.tags)}</span><span class="projeto-card">${midia(capaDe(x), 'Capa do projeto ' + x.titulo)}</span></a>`).join('');
  html = html.replace(/<div class="grade-projetos" data-grade-projetos><\/div>/, () => `<div class="grade-projetos grade--lista" data-grade-projetos>${cartoes}</div>`);

  if (p) {
    const pars = String(p.descricao || '').trim().split(/\n\s*\n/).filter(Boolean).map((t) => `<p>${esc(t.trim()).replace(/\n/g, '<br>')}</p>`).join('');
    const texto = `<div class="projeto-texto sobe largo"><div class="projeto-texto-cab"><h1>${esc(p.titulo)}</h1>${tagsHtml(tags)}</div>${pars ? `<div class="projeto-descricao">${pars}</div>` : ''}</div>`;
    const m = (p.midias || []).length ? p.midias : [capaDe(p)];
    const corpo = m.map((u, i) => `<div class="sobe midia-bloco${i ? '' : ' primeira'} largo">${midia(u, `${p.titulo}, imagem ${i + 1}`)}</div>${i ? '' : texto}`).join('');
    html = html.replace('<div class="projeto-midias" data-projeto></div>', () => `<div class="projeto-midias projeto--empilhado" data-projeto>${corpo}</div>`);
    const prox = d.projetos[(d.projetos.indexOf(p) + 1) % d.projetos.length];
    html = html.replace(/<a class="link-seta" href="[^"]*" data-projeto-proximo><span>[^<]*/, () => `<a class="link-seta" href="${linkProjeto(prox)}" data-projeto-proximo><span>Próximo: ${esc(prox.titulo)}`);
  }

  // ordem das seções e blocos criados no painel
  const chave = p ? 'projeto_' + p.id : rota;
  if (b['pagina.' + chave]) {
    const partes = {};
    const vazio = html.replace(/<(section|article|nav)\b[^>]*\sdata-secao="([a-z]+)"[\s\S]*?<\/\1>/g, (t, _n, id) => { partes[id] = t; return Object.keys(partes).length === 1 ? '<!--SECOES-->' : ''; });
    const lista = B.normalizar(b['pagina.' + chave], chave).filter((x) => !x.oculto).map((x) => (x.tipo ? B.html(x, false) : partes[x.id] || '')).join('\n');
    if (vazio.includes('<!--SECOES-->')) html = vazio.replace('<!--SECOES-->', () => lista);
  }

  // cópia dos dados: se o banco demorar no navegador, o site usa esta em vez da reserva antiga
  const copia = { projetos: d.projetos, contato: c, blocos: b };
  return html.replace('<script src="/js/supabase-config.js">', () => `<script type="application/json" id="oliva-dados">${json(copia)}</script>\n<script src="/js/supabase-config.js">`);
}

const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' ');

function estruturados({ rota, p, d, base, url, titulo, desc, img }) {
  const c = d.contato;
  // só entram perfis de verdade (o endereço genérico do Instagram não conta)
  const perfis = [c.instagram, c.linkedin].filter((u) => { try { return new URL(u).pathname.replace(/\//g, '').length > 1; } catch { return false; } });
  const marca = { '@id': base + '/#oliva' }, pessoa = { '@id': base + '/#luisa' };
  const g = [
    { '@type': 'ProfessionalService', ...marca, name: 'Oliva Design', url: base + '/', logo: base + '/assets/oliva/logo-oliva.png', image: base + '/assets/oliva/compartilhar.jpg', description: blocosLib().seoPadrao({ rota: 'inicio' }).descricao, founder: pessoa,
      ...(c.email ? { email: c.email } : {}), ...(c.whatsapp ? { telephone: '+' + String(c.whatsapp).replace(/\D/g, '') } : {}), ...(perfis.length ? { sameAs: perfis } : {}),
      knowsAbout: ['Identidade visual', 'Design gráfico', 'Direção de arte', 'Embalagens', 'Campanhas'] },
    { '@type': 'Person', ...pessoa, name: 'Luisa Felix', jobTitle: 'Designer gráfico', worksFor: marca, url: base + '/sobre/' },
    { '@type': 'WebSite', '@id': base + '/#site', name: 'Oliva Design', url: base + '/', inLanguage: 'pt-BR', publisher: marca },
    { '@type': rota === 'contato' ? 'ContactPage' : rota === 'sobre' ? 'AboutPage' : rota === 'projetos' ? 'CollectionPage' : 'WebPage', '@id': url + '#pagina', url, name: titulo, description: desc, inLanguage: 'pt-BR', isPartOf: { '@id': base + '/#site' }, about: p ? { '@id': url + '#projeto' } : marca, primaryImageOfPage: { '@type': 'ImageObject', url: img } }
  ];
  if (rota !== 'inicio') {
    const m = [['Início', base + '/'], ...(p ? [['Projetos', base + '/projetos/'], [linha(p.titulo), url]] : [[NOME[rota], url]])];
    g.push({ '@type': 'BreadcrumbList', itemListElement: m.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) });
  }
  if (rota === 'inicio' || rota === 'projetos') g.push({ '@type': 'ItemList', name: 'Projetos da Oliva Design', itemListElement: d.projetos.map((x, i) => ({ '@type': 'ListItem', position: i + 1, url: base + linkProjeto(x), name: linha(x.titulo) })) });
  if (p) g.push({ '@type': 'CreativeWork', '@id': url + '#projeto', name: linha(p.titulo), url, description: desc, inLanguage: 'pt-BR', creator: pessoa, publisher: marca, dateModified: p.updated_at,
    ...(p.tags?.length ? { keywords: p.tags.join(', ') } : {}), image: [capaDe(p), ...(p.midias || [])].filter((u, i, l) => u && !ehVideo(u) && l.indexOf(u) === i).slice(0, 10).map((u) => absoluta(base, u)) });
  return { '@context': 'https://schema.org', '@graph': g };
}
