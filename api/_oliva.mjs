// Funções usadas por api/pagina.mjs e api/sitemap.mjs
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';

export const SITE_PADRAO = 'https://site-oliva.vercel.app';
export const ler = (f) => readFileSync(join(process.cwd(), f), 'utf8');
export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Domínio próprio, quando houver, vira o endereço oficial sozinho. Os vários
// endereços .vercel.app apontam todos para o principal.
export function site(req, seo) {
  if (/^https:\/\/[a-z0-9.-]+$/i.test(seo?.dominio || '')) return seo.dominio;
  const h = String(req.headers['x-forwarded-host'] || req.headers.host || '').toLowerCase();
  return !h || h.endsWith('.vercel.app') || h.startsWith('localhost') ? SITE_PADRAO : 'https://' + h;
}

export async function dados() {
  const cfg = ler('js/supabase-config.js');
  const url = cfg.match(/url:\s*['"]([^'"]+)/)[1].replace(/\/+$/, ''), key = cfg.match(/anonKey:\s*['"]([^'"]+)/)[1];
  const get = async (q) => {
    const r = await fetch(`${url}/rest/v1/${q}`, { headers: { apikey: key, Authorization: 'Bearer ' + key }, signal: AbortSignal.timeout(4000) });
    if (!r.ok) throw new Error('Supabase ' + r.status);
    return r.json();
  };
  const [projetos, contato, blocos] = await Promise.all([
    get('projetos?ativo=eq.true&select=*&order=ordem.asc,id.asc'),
    get('site_novo?id=eq.1&select=email,whatsapp,instagram,linkedin'),
    get('site_blocos?select=chave,valor,updated_at')
  ]);
  const b = Object.fromEntries(blocos.map((x) => [x.chave, x.valor]));
  let seo = {}; try { seo = JSON.parse(b.seo || '{}') || {}; } catch { seo = {}; }
  const mudou = Object.fromEntries(blocos.map((x) => [x.chave, x.updated_at]));
  return { projetos, contato: contato[0] || {}, blocos: b, seo, mudou };
}

// js/blocos.js é feito para o navegador: aqui roda com um "document" de mentira
let B;
export function blocosLib() {
  if (B) return B;
  const window = {}, document = { createElement: () => ({ setAttribute() {} }), head: { appendChild() {} } };
  vm.runInNewContext(ler('js/blocos.js'), { window, document, location: { origin: SITE_PADRAO }, URL });
  return (B = window.OlivaBlocos);
}

export const capaDe = (p) => p.capa_url || (p.midias || [])[0] || '';
export const ehVideo = (u) => /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(String(u || ''));
export const absoluta = (base, u) => (/^https?:/i.test(u) ? u : base + u);
