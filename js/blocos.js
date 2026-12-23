// =====================================================================
//  blocos.js — blocos do construtor de páginas e biblioteca de fontes.
//  Usado pelo site (para mostrar) e pelo painel /admin (para editar).
//
//  Cada página guarda no banco (site_blocos, chave "pagina.<nome>"):
//    { secoes: [ { id: 'hero' }, { id: 'b_ab12', tipo: 'texto', ... }, ... ] }
//  Sem "tipo" = seção original da página. Com "tipo" = bloco criado no painel.
// =====================================================================
window.OlivaBlocos = (function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function ehVideo(u) { return /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(String(u || '')); }
  function urlMidia(u) { u = String(u || '').trim(); return /^(https?:\/\/|\/(?!\/))/i.test(u) ? u : ''; }
  // links: site, e-mail, telefone ou página interna. Qualquer outra coisa é ignorada.
  function urlLink(u) {
    u = String(u || '').trim();
    if (!u) return '';
    if (/^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i.test(u)) return u;
    if (/^[^\s@\/:]+@[^\s@]+\.[^\s@]+$/.test(u)) return 'mailto:' + u;
    if (/^[\w-]+(\.[\w-]+)+([\/?#]\S*)?$/.test(u)) return 'https://' + u;
    return '';
  }
  function externo(u) { return /^https?:/i.test(u) && (function () { try { return new URL(u).origin !== location.origin; } catch (e) { return true; } })(); }
  function attrsLink(u) { return ' href="' + esc(u) + '"' + (externo(u) ? ' target="_blank" rel="noopener"' : ''); }

  // **negrito**, *itálico* e [texto](link)
  function rico(t) {
    return esc(t)
      .replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, function (tudo, nome, u) {
        var l = urlLink(u.replace(/&amp;/g, '&')); return l ? '<a' + attrsLink(l) + '>' + nome + '</a>' : nome;
      })
      .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
  }

  // -------------------------------------------------------------------
  //  FONTES. arq = arquivos em /fonts/biblioteca (só baixam se usados)
  // -------------------------------------------------------------------
  var DUAS = [400, 700], UMA = [400];
  var FONTES = {
    jakarta:   { nome: 'Plus Jakarta Sans', css: "'Jakarta', system-ui, sans-serif", cat: 'Sem serifa' },
    inter:     { nome: 'Inter', arq: 'inter', pesos: DUAS, cat: 'Sem serifa' },
    dmsans:    { nome: 'DM Sans', css: "'DM Sans', system-ui, sans-serif", cat: 'Sem serifa' },
    poppins:   { nome: 'Poppins', arq: 'poppins', pesos: DUAS, cat: 'Sem serifa' },
    montserrat:{ nome: 'Montserrat', arq: 'montserrat', pesos: DUAS, cat: 'Sem serifa' },
    outfit:    { nome: 'Outfit', arq: 'outfit', pesos: DUAS, cat: 'Sem serifa' },
    sora:      { nome: 'Sora', arq: 'sora', pesos: DUAS, cat: 'Sem serifa' },
    manrope:   { nome: 'Manrope', arq: 'manrope', pesos: DUAS, cat: 'Sem serifa' },
    worksans:  { nome: 'Work Sans', arq: 'work-sans', pesos: DUAS, cat: 'Sem serifa' },
    grotesk:   { nome: 'Space Grotesk', css: "'Space Grotesk', system-ui, sans-serif", cat: 'Sem serifa' },
    bricolage: { nome: 'Bricolage Grotesque', arq: 'bricolage-grotesque', pesos: DUAS, cat: 'Sem serifa' },
    syne:      { nome: 'Syne', arq: 'syne', pesos: DUAS, cat: 'Sem serifa' },
    fraunces:  { nome: 'Fraunces', css: "'Fraunces', Georgia, serif", cat: 'Com serifa' },
    playfair:  { nome: 'Playfair Display', arq: 'playfair-display', pesos: DUAS, cat: 'Com serifa', serifa: 1 },
    cormorant: { nome: 'Cormorant Garamond', arq: 'cormorant-garamond', pesos: DUAS, cat: 'Com serifa', serifa: 1 },
    lora:      { nome: 'Lora', arq: 'lora', pesos: DUAS, cat: 'Com serifa', serifa: 1 },
    dmserif:   { nome: 'DM Serif Display', arq: 'dm-serif-display', pesos: UMA, cat: 'Com serifa', serifa: 1 },
    instrument:{ nome: 'Instrument Serif', arq: 'instrument-serif', pesos: UMA, cat: 'Com serifa', serifa: 1 },
    titan:     { nome: 'Titan One', arq: 'titan-one', pesos: UMA, cat: 'De destaque' },
    abril:     { nome: 'Abril Fatface', arq: 'abril-fatface', pesos: UMA, cat: 'De destaque', serifa: 1 },
    bebas:     { nome: 'Bebas Neue', arq: 'bebas-neue', pesos: UMA, cat: 'De destaque' },
    anton:     { nome: 'Anton', arq: 'anton', pesos: UMA, cat: 'De destaque' },
    caveat:    { nome: 'Caveat', arq: 'caveat', pesos: DUAS, cat: 'Manuscritas' },
    dancing:   { nome: 'Dancing Script', arq: 'dancing-script', pesos: DUAS, cat: 'Manuscritas' },
    pacifico:  { nome: 'Pacifico', arq: 'pacifico', pesos: UMA, cat: 'Manuscritas' }
  };
  var carregadas = {};

  // fontes enviadas pela cliente: [{ id: 'p_ab12', nome, url, negrito }]
  function registrarProprias(json) {
    var l = [];
    try { l = JSON.parse(json || '[]') || []; } catch (e) { l = []; }
    Object.keys(FONTES).forEach(function (k) { if (FONTES[k].propria) delete FONTES[k]; });
    if (!Array.isArray(l)) return;
    l.forEach(function (f) {
      if (!f || !/^p_[a-z0-9]{1,20}$/.test(f.id) || !urlMidia(f.url)) return;
      FONTES[f.id] = { nome: String(f.nome || 'Minha fonte').slice(0, 60), url: f.url, negrito: urlMidia(f.negrito), propria: true, cat: 'Suas fontes' };
    });
  }
  function familia(id) { return 'Oliva ' + id; }
  function regra(id, url, peso) {
    return "@font-face{font-family:'" + familia(id) + "';src:url('" + url.replace(/['\\\n]/g, encodeURIComponent) + "');font-weight:" + peso + ';font-display:swap}';
  }
  // devolve o font-family pronto e garante que o arquivo da fonte seja carregado
  function usarFonte(id) {
    var f = FONTES[id];
    if (!f) return '';
    if (f.css) return f.css;
    var chave = id + '|' + (f.url || '') + '|' + (f.negrito || '');
    if (!carregadas[chave]) {
      carregadas[chave] = true;
      var css;
      if (f.propria) css = f.negrito ? regra(id, f.url, '100 500') + regra(id, f.negrito, '600 900') : regra(id, f.url, '100 900');
      else css = f.pesos.map(function (p) { return regra(id, '/fonts/biblioteca/' + f.arq + '-' + p + '.woff2', f.pesos.length === 1 ? '100 900' : (p === 400 ? '100 500' : '600 900')); }).join('');
      var st = document.createElement('style'); st.setAttribute('data-fonte', id); st.textContent = css;
      document.head.appendChild(st);
    }
    return "'" + familia(id) + "', " + (f.serifa ? 'Georgia, serif' : 'system-ui, sans-serif');
  }

  // -------------------------------------------------------------------
  //  PÁGINAS e suas seções originais, na ordem padrão
  // -------------------------------------------------------------------
  var NATIVAS = {
    inicio: ['hero', 'sobre', 'servicos', 'portfolio', 'contato'],
    projetos: ['portfolio', 'contato'],
    sobre: ['sobre', 'servicos', 'contato'],
    contato: ['contato'],
    projeto: ['conteudo', 'navegacao', 'contato']
  };
  function nativasDe(pagina) { return NATIVAS[/^projeto_/.test(pagina) ? 'projeto' : pagina] || []; }

  var NOMES = {
    hero: 'Banner', sobre: 'Sobre', servicos: 'Serviços', portfolio: 'Projetos', contato: 'Contato', conteudo: 'Imagens e texto do projeto', navegacao: 'Próximo projeto',
    texto: 'Texto', imagem: 'Imagem', imagem_texto: 'Imagem + texto', galeria: 'Galeria', video: 'Vídeo', chamada: 'Chamada com botão',
    citacao: 'Depoimento', perguntas: 'Perguntas', logos: 'Logos', letreiro: 'Letreiro', espaco: 'Espaço'
  };

  // lê o que está salvo e completa: seção original que faltar volta para o lugar dela
  function normalizar(json, pagina) {
    var salvo = [];
    try { var o = typeof json === 'string' ? JSON.parse(json || 'null') : json; salvo = (o && o.secoes) || []; } catch (e) { salvo = []; }
    var nat = nativasDe(pagina), vistos = {};
    var lista = (Array.isArray(salvo) ? salvo : []).filter(function (s) {
      if (!s || !/^[a-z0-9_]{1,24}$/.test(s.id) || vistos[s.id]) return false;
      if (!s.tipo && nat.indexOf(s.id) < 0) return false;
      if (s.tipo && !RENDER[s.tipo]) return false;
      vistos[s.id] = true; return true;
    });
    nat.forEach(function (id, i) {
      if (vistos[id]) return;
      var pos = 0;
      for (var k = i - 1; k >= 0; k--) {
        var j = lista.findIndex(function (s) { return s.id === nat[k]; });
        if (j >= 0) { pos = j + 1; break; }
      }
      lista.splice(pos, 0, { id: id });
      vistos[id] = true;
    });
    return lista;
  }

  // -------------------------------------------------------------------
  //  DESENHO DE CADA BLOCO
  // -------------------------------------------------------------------
  var midia = function (desk, alt) {            // o site troca por uma versão com imagem de celular
    return ehVideo(desk) ? '<video src="' + esc(desk) + '" autoplay muted loop playsinline></video>'
      : '<img src="' + esc(desk) + '" alt="' + esc(alt) + '" loading="lazy" decoding="async">';
  };
  var ed = false;   // desenhando dentro do editor?

  function campo(tag, nome, valor, classe, dica) {
    if (!String(valor || '').trim() && !ed) return '';
    return '<' + tag + ' class="' + classe + '"' + (ed ? ' data-campo="' + nome + '" data-dica="' + esc(dica || 'Escreva aqui') + '"' : '') + '>' + rico(valor || '') + '</' + tag + '>';
  }
  function titulo(b, dica) { return campo('h2', 'titulo', b.titulo, 'bl-titulo tam-' + (/^[pmg]$/.test(b.tam) ? b.tam : 'm'), dica || 'Título'); }
  function texto(b) { return campo('div', 'texto', b.texto, 'bl-texto', 'Escreva o texto aqui'); }
  function botao(b) {
    var l = urlLink(b.link);
    if (!String(b.botao || '').trim() || (!l && !ed)) return '';
    return '<a class="bl-botao"' + (l ? attrsLink(l) : ' href="#"') + '>' + esc(b.botao) + '</a>';
  }
  function foto(url, cel, alt, vazio) {
    url = urlMidia(url);
    if (!url) return ed ? '<div class="bl-vazio">' + vazio + '</div>' : '';
    return midia(url, alt || '', '', urlMidia(cel));
  }
  function itens(b) { return Array.isArray(b.itens) ? b.itens : []; }
  function embed(u) {
    var m;
    u = String(u || '').trim();
    if ((m = u.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/i))) return 'https://www.youtube-nocookie.com/embed/' + m[1];
    if ((m = u.match(/vimeo\.com\/(?:video\/)?(\d{5,})/i))) return 'https://player.vimeo.com/video/' + m[1];
    return '';
  }

  var RENDER = {
    texto: function (b) {
      return '<div class="bl-grade ' + (b.layout === 'lado' ? 'bl-lado' : 'bl-coluna') + '">' + titulo(b) + '<div class="bl-corpo">' + texto(b) + botao(b) + '</div></div>';
    },
    imagem: function (b) {
      return '<figure class="bl-imagem' + (b.largura === 'tela' ? ' bl-tela' : b.largura === 'media' ? ' bl-media' : '') + '">' +
        foto(b.url, b.cel, b.alt || b.legenda, 'Escolha uma imagem ou vídeo no painel') + campo('figcaption', 'legenda', b.legenda, 'bl-legenda', 'Legenda (opcional)') + '</figure>';
    },
    imagem_texto: function (b) {
      return '<div class="bl-dupla' + (b.lado === 'direita' ? ' bl-inverte' : '') + '"><div class="bl-dupla-foto">' + foto(b.url, b.cel, b.alt || b.titulo, 'Escolha uma imagem no painel') + '</div>' +
        '<div class="bl-dupla-texto">' + titulo(b) + texto(b) + botao(b) + '</div></div>';
    },
    galeria: function (b) {
      var l = itens(b), col = Math.min(4, Math.max(1, Number(b.colunas) || 3));
      return titulo(b, 'Título (opcional)') + (l.length
        ? '<div class="bl-galeria pr-' + (/^(quadrada|paisagem|retrato|original)$/.test(b.proporcao) ? b.proporcao : 'quadrada') + '" style="--col:' + col + '">' + l.map(function (i) { return '<div>' + foto(i.url, '', i.alt || '', '') + '</div>'; }).join('') + '</div>'
        : (ed ? '<div class="bl-vazio">Adicione imagens no painel</div>' : ''));
    },
    logos: function (b) {
      var l = itens(b);
      return titulo(b, 'Título (opcional)') + (l.length
        ? '<div class="bl-logos">' + l.map(function (i) { return '<div>' + foto(i.url, '', i.alt || '', '') + '</div>'; }).join('') + '</div>'
        : (ed ? '<div class="bl-vazio">Adicione as logos no painel</div>' : ''));
    },
    video: function (b) {
      var e = embed(b.url), u = urlMidia(b.url), v = '';
      if (e) v = '<div class="bl-video-caixa"><iframe src="' + e + '" title="' + esc(b.titulo || 'Vídeo') + '" loading="lazy" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>';
      else if (ehVideo(u)) v = '<video class="bl-video" src="' + esc(u) + '" playsinline ' + (b.auto ? 'autoplay muted loop' : 'controls preload="metadata"') + '></video>';
      else if (ed) v = '<div class="bl-vazio">Envie um vídeo ou cole um link do YouTube ou Vimeo no painel</div>';
      return titulo(b, 'Título (opcional)') + v;
    },
    chamada: function (b) { return '<div class="bl-chamada">' + titulo(b, 'Chamada') + texto(b) + botao(b) + '</div>'; },
    citacao: function (b) {
      return '<figure class="bl-citacao">' + campo('blockquote', 'texto', b.texto, 'bl-titulo tam-' + (/^[pmg]$/.test(b.tam) ? b.tam : 'm'), 'O que a pessoa disse') +
        '<figcaption>' + (urlMidia(b.url) ? '<span class="bl-rosto">' + foto(b.url, '', '', '') + '</span>' : '') + '<span>' + campo('strong', 'autor', b.autor, 'bl-autor', 'Nome') + campo('span', 'cargo', b.cargo, 'bl-cargo', 'Cargo ou empresa') + '</span></figcaption></figure>';
    },
    perguntas: function (b) {
      return '<div class="bl-grade bl-lado">' + titulo(b, 'Perguntas frequentes') + '<div class="bl-perguntas">' + itens(b).map(function (i, n) {
        var p = campo('span', 'itens.' + n + '.p', i.p, 'bl-p', 'Pergunta'), r = campo('div', 'itens.' + n + '.r', i.r, 'bl-r', 'Resposta');
        return ed ? '<div class="bl-qa">' + p + r + '</div>' : (p ? '<details class="bl-qa"><summary>' + p + '</summary>' + r + '</details>' : '');
      }).join('') + '</div></div>';
    },
    letreiro: function (b) {
      var t = String(b.texto || '').trim();
      if (!t && !ed) return '';
      var um = '<span>' + esc(t || 'Seu texto passando') + '</span>', meio = new Array(9).join(um);
      return '<p class="sr-only">' + esc(t) + '</p><div class="bl-letreiro bl-titulo tam-' + (/^[pmg]$/.test(b.tam) ? b.tam : 'm') + '" aria-hidden="true" style="--vel:' + ({ devagar: 60, rapido: 18 }[b.vel] || 34) + 's"><div>' + meio + meio + '</div></div>';
    },
    espaco: function (b) { return '<div class="bl-espaco alt-' + (/^[pmg]$/.test(b.alt) ? b.alt : 'm') + '">' + (b.linha ? '<hr>' : '') + '</div>'; }
  };

  // -------------------------------------------------------------------
  //  GOOGLE: textos padrão de cada página (servidor e painel usam os mesmos)
  // -------------------------------------------------------------------
  var PADRAO = {
    inicio: ['Oliva Design | Identidade visual e design gráfico por Luisa Felix', 'Identidade visual, embalagens, campanhas e direção de arte por Luisa Felix, designer gráfico. Conheça os projetos da Oliva Design e entre em contato.'],
    projetos: ['Projetos de identidade visual e design gráfico | Oliva Design', 'Portfólio da Oliva Design: projetos de identidade visual, design de stands, campanhas e artes gráficas criados por Luisa Felix.'],
    sobre: ['Sobre Luisa Felix, designer gráfico | Oliva Design', 'Conheça Luisa Felix, designer gráfico por trás da Oliva Design, e os serviços de estratégia, marca e desdobramento.'],
    contato: ['Contato | Oliva Design', 'Fale com Luisa Felix, da Oliva Design, sobre identidade visual, embalagem, campanha ou direção de arte. Envie uma mensagem pelo site ou WhatsApp.']
  };
  function linha(t) { return String(t || '').replace(/[*_]+/g, '').replace(/\s+/g, ' ').trim(); }
  function cortar(t, n) {
    t = linha(t); if (t.length <= n) return t;
    var c = t.slice(0, n - 1); return c.slice(0, Math.max(c.lastIndexOf(' '), n - 30)).replace(/[\s,.;:–-]+$/, '') + '…';
  }
  // título e descrição usados quando ela não escreve os dela na aba Google
  function seoPadrao(o) {
    if (!o.projeto) { var x = PADRAO[o.rota] || PADRAO.inicio; return { titulo: x[0], descricao: x[1] }; }
    var p = o.projeto, tags = p.tags || [], nome = linha(p.titulo);
    return {
      titulo: nome + (tags.length ? ': ' + tags[0] : '') + ' | Oliva Design',
      descricao: cortar(p.descricao || nome + ', projeto' + (tags.length ? ' de ' + tags.join(', ').toLowerCase() : '') + ' por Luisa Felix, da Oliva Design.', 160)
    };
  }

  function html(b, editando) {
    ed = !!editando;
    var dentro = RENDER[b.tipo] ? RENDER[b.tipo](b) : '';
    var fonte = b.fonte ? usarFonte(b.fonte) : '';
    ed = false;
    // bloco ainda vazio não aparece no site
    if (!dentro || (!editando && b.tipo !== 'espaco' && !/<(img|video|iframe)/.test(dentro) && !dentro.replace(/<[^>]+>/g, '').trim())) return '';
    return '<section class="bloco bloco-' + b.tipo + ' fundo-' + (/^(lima|lavanda|roxo)$/.test(b.fundo) ? b.fundo : 'branco') +
      ' ar-' + (/^(pouco|muito)$/.test(b.ar) ? b.ar : 'normal') + (b.alinhar === 'centro' ? ' centro' : '') + '" data-bloco="' + b.id + '"' +
      (fonte ? ' style="--fonte-bloco:' + esc(fonte) + '"' : '') + '><div class="bloco-dentro sobe' + (editando ? ' visivel' : '') + '">' + dentro + '</div></section>';
  }

  return {
    FONTES: FONTES, registrarProprias: registrarProprias, usarFonte: usarFonte,
    NOMES: NOMES, nativasDe: nativasDe, normalizar: normalizar, html: html, linha: linha, cortar: cortar, seoPadrao: seoPadrao, rico: rico, ehVideo: ehVideo, embed: embed, urlLink: urlLink,
    definirMidia: function (f) { midia = f; }
  };
})();
