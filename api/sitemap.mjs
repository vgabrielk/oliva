// /sitemap.xml: sempre com os projetos visíveis no painel
import { esc, site, dados, capaDe, ehVideo, absoluta } from './_oliva.mjs';

export default async function handler(req, res) {
  let d = { projetos: [], seo: {}, mudou: {} }, ok = true;
  try { d = await dados(); } catch (e) { console.error('[sitemap]', e); ok = false; }
  const base = site(req, d.seo);
  const dia = (...x) => { const m = x.filter(Boolean).sort().pop(); return m ? `<lastmod>${new Date(m).toISOString()}</lastmod>` : ''; };
  const imgs = (l) => [...new Set(l)].filter((u) => u && !ehVideo(u)).slice(0, 20).map((u) => `<image:image><image:loc>${esc(absoluta(base, u))}</image:loc></image:image>`).join('');
  const ult = d.projetos.map((p) => p.updated_at), m = d.mudou;
  const l = [
    ['/', dia(...ult, m.banner, m['pagina.inicio'], m['sobre.titulo']), ''], ['/projetos/', dia(...ult, m['pagina.projetos']), imgs(d.projetos.map(capaDe))],
    ['/sobre/', dia(m['pagina.sobre'], m['sobre.titulo'], m['sobre.texto1']), ''], ['/contato/', dia(m['pagina.contato']), ''],
    ...d.projetos.map((p) => [`/projetos/${encodeURIComponent(p.slug)}/`, dia(p.updated_at, m['pagina.projeto_' + p.id]), imgs([capaDe(p), ...(p.midias || [])])])
  ];
  res.setHeader('content-type', 'application/xml; charset=utf-8');
  res.setHeader('cache-control', ok ? 'public, s-maxage=600, stale-while-revalidate=86400' : 'no-store');
  res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${l.map(([u, x, i]) => `<url><loc>${esc(base + u)}</loc>${x}${i}</url>`).join('\n')}\n</urlset>\n`);
}
