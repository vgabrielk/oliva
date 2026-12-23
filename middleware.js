// Roda antes dos arquivos estáticos: entrega as páginas já prontas para o Google e o
// WhatsApp (api/pagina.mjs) e leva os endereços antigos para os novos.
// Se algo falhar, a página estática original continua funcionando.
export const config = { matcher: ['/', '/projetos/:path*', '/sobre/:path*', '/contato/:path*', '/projeto/:path*'] };

export default function middleware(request) {
  const url = new URL(request.url);
  if (request.method !== 'GET' && request.method !== 'HEAD') return;
  if (url.searchParams.get('editar') === '1') return;          // prévia do painel usa o arquivo estático
  const partes = url.pathname.split('/').filter(Boolean);
  if (partes[partes.length - 1] === 'index.html') return;
  const ir = (destino) => new Response(null, { status: 301, headers: { location: new URL(destino, url).toString() } });
  const mostrar = (consulta) => new Response(null, { headers: { 'x-middleware-rewrite': new URL('/api/pagina?' + consulta, url).toString() } });

  if (partes[0] === 'projeto') {
    const p = url.searchParams.get('p');
    return ir(p ? `/projetos/${encodeURIComponent(p)}/` : '/projetos/');
  }
  if (!partes.length) return mostrar('rota=inicio');
  if (partes.length === 1) return mostrar('rota=' + partes[0]);
  if (partes[0] === 'projetos' && partes.length === 2) return mostrar('rota=projeto&slug=' + encodeURIComponent(decodeURIComponent(partes[1])));
}
