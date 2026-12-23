// =====================================================================
//  oliva.js — comportamento do site (banner, grade, projeto, animações,
//  formulário de contato → Supabase)
// =====================================================================
(function () {
  'use strict';
  var D = window.OLIVA || { projetos: [], contato: {} };
  // a página veio pronta do servidor (api/pagina.mjs)?
  var doServidor = document.documentElement.hasAttribute('data-servidor');
  // no computador (localhost) não há servidor: usa o endereço antigo
  var LOCAL = /^(localhost|127\.|\[::1\])/.test(location.hostname);
  function linkProjeto(slug) { return LOCAL ? '/projeto/?p=' + encodeURIComponent(slug) : '/projetos/' + encodeURIComponent(slug) + '/'; }
  function slugAtual() {
    var m = location.pathname.match(/^\/projetos\/([^\/]+)\/?$/);
    return m ? decodeURIComponent(m[1]) : new URLSearchParams(location.search).get('p');
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function ehVideo(u) { return /\.(mp4|webm|mov)(\?|#|$)/i.test(String(u || '')); }
  // Imagens e vídeos podem ter uma versão só para o celular (cel). A certa é
  // escolhida pela largura da tela; se a tela mudar, trocarMidias() troca.
  var telaCel = window.matchMedia ? window.matchMedia('(max-width: 760px)') : { matches: false };
  function daTela(desk, cel) { return telaCel.matches && cel ? cel : desk; }
  function guardar(desk, cel) { return cel ? ' data-desk="' + esc(desk) + '" data-cel="' + esc(cel) + '"' : ''; }
  function midia(desk, alt, extra, cel) {
    var u = daTela(desk, cel);
    extra = (extra || '') + guardar(desk, cel);
    if (ehVideo(u)) return '<video src="' + esc(u) + '" autoplay muted loop playsinline ' + extra + '></video>';
    return '<img src="' + esc(u) + '" alt="' + esc(alt) + '" loading="lazy" decoding="async" ' + extra + '>';
  }
  function heroMidia(desk, cel, i) {
    var u = daTela(desk, cel);
    return ehVideo(u)
      ? '<video class="hero-media" src="' + esc(u) + '" muted loop playsinline preload="' + (i === 0 ? 'auto' : 'metadata') + '"' + guardar(desk, cel) + '></video>'
      : '<img class="hero-media" src="' + esc(u) + '" alt="" ' + (i === 0 ? 'fetchpriority="high"' : '') + guardar(desk, cel) + '>';
  }
  function trocarMidias() {
    document.querySelectorAll('[data-cel]').forEach(function (el) {
      var desk = el.dataset.desk, cel = el.dataset.cel, u = daTela(desk, cel);
      if (el.getAttribute('src') === u) return;
      if (ehVideo(u) === (el.tagName === 'VIDEO')) el.src = u;
      else el.outerHTML = el.classList.contains('hero-media') ? heroMidia(desk, cel, 0) : midia(desk, el.getAttribute('alt') || '', '', cel);
    });
    var hero = document.querySelector('[data-hero]');
    if (hero) hero.dispatchEvent(new Event('midia-trocada'));
  }
  if (telaCel.addEventListener) telaCel.addEventListener('change', trocarMidias);

  // ---------- Cabeçalho com sombra ao rolar ----------
  var header = document.querySelector('.site-header');
  function onScroll() { if (header) header.classList.toggle('is-scrolled', window.scrollY > 10); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // =================================================================
  //  DADOS: lê projetos e contatos do Supabase (editados no painel /admin).
  //  Se o Supabase falhar ou demorar, usa o js/oliva-dados.js como reserva.
  // =================================================================
  var C = D.contato || {};

  function doBancoProjeto(p) {
    return { id: p.id, slug: p.slug, titulo: p.titulo, capa: p.capa_url, layout: p.layout,
        midias: p.midias || [], naHero: !!p.na_hero, hero: p.hero_url,
        tags: p.tags || [], descricao: p.descricao || '',
        capaCel: p.capa_celular_url || '', aberturaCel: p.abertura_celular_url || '' };
  }

  // cópia dos dados que veio dentro da página: reserva melhor do que o oliva-dados.js
  (function () {
    var el = document.getElementById('oliva-dados');
    try {
      var o = el && JSON.parse(el.textContent);
      if (o && o.projetos.length) D = { projetos: o.projetos.map(doBancoProjeto), contato: o.contato, blocos: o.blocos, blocosDoBanco: true };
    } catch (e) {}
  })();

  function carregarDados() {
    var cfg = window.SUPABASE_CONFIG || {};
    if (!cfg.url || !cfg.anonKey || !window.fetch) return Promise.resolve(D);
    var base = cfg.url.replace(/\/+$/, '') + '/rest/v1/';
    var h = { apikey: cfg.anonKey, Authorization: 'Bearer ' + cfg.anonKey };
    function get(q) {
      return fetch(base + q, { headers: h }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
    }
    var pedido = Promise.all([
      get('projetos?ativo=eq.true&select=*&order=ordem.asc,id.asc'),
      get('site_novo?id=eq.1&select=email,whatsapp,instagram,linkedin').catch(function () { return []; }),
      get('site_blocos?select=chave,valor').catch(function () { return null; })
    ]).then(function (r) {
      var blocos = {};
      var doBanco = Array.isArray(r[2]);
      (r[2] || []).forEach(function (b) { blocos[b.chave] = b.valor; });
      var lista = r[0] || [];
      if (!lista.length) return Object.assign({}, D, { blocos: blocos, blocosDoBanco: doBanco });   // sem projetos: mantém a reserva
      var c = r[1] && r[1][0];
      return {
        blocos: blocos, blocosDoBanco: doBanco,
        projetos: lista.map(doBancoProjeto),
        contato: c ? { email: c.email, whatsapp: c.whatsapp, instagram: c.instagram, linkedin: c.linkedin } : D.contato
      };
    });
    var limite = new Promise(function (ok) { setTimeout(function () { ok(D); }, 3500); });
    return Promise.race([pedido, limite]).catch(function (e) { console.warn('[oliva] usando dados locais', e); return D; });
  }

  // =================================================================
  //  BANNER DO TOPO: imagens e vídeos escolhidos no painel (Banner do topo)
  // =================================================================
  var reduzirMov = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var TEMPO_PADRAO = 3.5;   // segundos de cada imagem

  // Banner salvo no painel (bloco "banner"). Sem ele, usa os projetos marcados no banco.
  function lerBanner(json, projetos) {
    var b = null;
    try { b = json ? JSON.parse(json) : null; } catch (e) { b = null; }
    if (b && Array.isArray(b.itens)) {
      return {
        tempo: Math.min(20, Math.max(1.5, Number(b.tempo) || TEMPO_PADRAO)),
        itens: b.itens.filter(function (i) { return i && i.url; }).map(function (i) {
          var p = projetos.filter(function (x) { return x.id != null && x.id === i.projeto; })[0];
          return { url: i.url, cel: i.cel || '', slug: p ? p.slug : '', titulo: p ? p.titulo : '' };
        })
      };
    }
    var itens = projetos.filter(function (p) { return p.naHero; });
    if (!itens.length) itens = projetos.slice(0, 1);
    return { tempo: TEMPO_PADRAO, itens: itens.map(function (p) { return { url: p.hero || p.capa, cel: '', slug: p.slug, titulo: p.titulo }; }) };
  }

  function montarSlide(hero, banner) {
    if (hero.__desligar) hero.__desligar();      // redesenho dentro do editor
    var itens = banner.itens;
    hero.hidden = !itens.length;
    if (!itens.length) { hero.innerHTML = ''; return; }

    hero.innerHTML =
      '<div class="slides">' + itens.map(function (p, i) {
        var nome = p.titulo ? ': ' + esc(p.titulo) : '';
        var attrs = ' class="slide' + (i === 0 ? ' ativo' : '') + '" aria-label="Banner ' + (i + 1) + ' de ' + itens.length + nome + '"' +
          (i === 0 ? '' : ' aria-hidden="true"' + (p.slug ? ' tabindex="-1"' : ''));
        var m = heroMidia(p.url, p.cel, i);
        return p.slug ? '<a' + attrs + ' href="' + linkProjeto(p.slug) + '">' + m + '</a>' : '<div role="group"' + attrs + '>' + m + '</div>';
      }).join('') + '</div>' +
      (itens.length > 1
        ? '<div class="slide-controles">' +
            '<div class="slide-pontos">' + itens.map(function (p, i) {
              return '<button type="button" class="slide-ponto' + (i === 0 ? ' ativo' : '') + '" data-i="' + i + '" aria-label="Ver ' + (p.titulo ? esc(p.titulo) : 'banner ' + (i + 1)) + '"' +
                (i === 0 ? ' aria-current="true"' : '') + '><span></span></button>';
            }).join('') + '</div>' +
            '<button type="button" class="slide-pausa" aria-label="Pausar troca" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="p" d="M9 6v12M15 6v12"/><path class="t" d="m9 6 9 6-9 6z"/></svg></button>' +
          '</div>'
        : '');

    var slides = hero.querySelectorAll('.slide');
    var pontos = hero.querySelectorAll('.slide-ponto');
    var atual = 0, timer = null, pausado = false, parado = false, ligado = true, comecou = false;
    var fim = window.AbortController ? new AbortController() : null;
    function ouvir(alvo, tipo, fn, op) { alvo.addEventListener(tipo, fn, Object.assign({}, op, fim ? { signal: fim.signal } : null)); }
    hero.__desligar = function () { ligado = false; clearTimeout(timer); hero.classList.remove('contando'); if (fim) fim.abort(); };

    function tocarVideo(i) {
      slides.forEach(function (s, j) {
        var v = s.querySelector('video'); if (!v) return;
        if (j === i) {
          v.muted = true;
          try { v.currentTime = 0; } catch (e) {}
          var t = v.play && v.play(); if (t && t.catch) t.catch(function () {});
        } else if (v.pause) v.pause();
      });
    }
    function ir(i) {
      i = (i + slides.length) % slides.length;
      if (i === atual) return;
      slides[atual].classList.remove('ativo'); slides[atual].setAttribute('aria-hidden', 'true');
      if (slides[atual].tagName === 'A') slides[atual].tabIndex = -1;
      slides[i].classList.add('ativo'); slides[i].removeAttribute('aria-hidden'); slides[i].removeAttribute('tabindex');
      pontos.forEach(function (p, j) { p.classList.toggle('ativo', j === i); if (j === i) p.setAttribute('aria-current', 'true'); else p.removeAttribute('aria-current'); });
      atual = i; tocarVideo(i); agendar();
    }
    // imagem: tempo escolhido no painel. Vídeo: fica até terminar (no máximo 60s).
    function duracao() {
      var v = slides[atual].querySelector('video');
      if (!v) return banner.tempo * 1000;
      if (isFinite(v.duration) && v.duration > 0) return Math.min(60000, Math.max(1000, (v.duration - v.currentTime) * 1000));
      if (!v.__espera) {
        v.__espera = true;
        v.addEventListener('loadedmetadata', function () { if (ligado && comecou && slides[atual].contains(v)) agendar(); }, { once: true });
      }
      return 8000;
    }
    function agendar() {
      if (!ligado) return;
      comecou = true;
      clearTimeout(timer);
      hero.classList.remove('contando'); void hero.offsetWidth;
      if (slides.length < 2 || pausado || parado || reduzirMov) return;
      var ms = duracao();
      hero.style.setProperty('--slide-tempo', ms + 'ms');
      hero.classList.add('contando');
      timer = setTimeout(function () { ir(atual + 1); }, ms);
    }
    function pausar(on) { pausado = on; if (on) { clearTimeout(timer); hero.classList.remove('contando'); } else agendar(); }

    ouvir(hero, 'click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      e.preventDefault();
      if (b.classList.contains('slide-pausa')) {
        parado = !parado;
        b.setAttribute('aria-pressed', String(parado)); b.setAttribute('aria-label', parado ? 'Continuar troca' : 'Pausar troca');
        var v = slides[atual].querySelector('video'); if (v) { if (parado) v.pause(); else v.play(); }
        clearTimeout(timer); hero.classList.remove('contando'); if (!parado) agendar();
        return;
      }
      ir(Number(b.dataset.i));
    });
    // pausa só com o mouse nos pontos ou navegando pelo teclado (o banner ocupa a
    // tela quase toda: pausar com o mouse em qualquer lugar dele travava a troca)
    var controles = hero.querySelector('.slide-controles');
    if (controles) {
      ouvir(controles, 'mouseenter', function () { pausar(true); });
      ouvir(controles, 'mouseleave', function () { pausar(false); });
    }
    ouvir(hero, 'focusin', function (e) { if (e.target.matches(':focus-visible')) pausar(true); });
    ouvir(hero, 'focusout', function (e) { if (pausado && !hero.contains(e.relatedTarget)) pausar(false); });
    ouvir(hero, 'keydown', function (e) {
      if (e.key === 'ArrowRight') { ir(atual + 1); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { ir(atual - 1); e.preventDefault(); }
    });
    ouvir(document, 'visibilitychange', function () { if (document.hidden) clearTimeout(timer); else if (!pausado && comecou) agendar(); });
    // arrastar no celular
    var x0 = null, y0 = null;
    ouvir(hero, 'touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    ouvir(hero, 'touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) ir(atual + (dx < 0 ? 1 : -1));
      x0 = null;
    }, { passive: true });
    // a tela passou de computador para celular (ou o contrário) e a mídia foi trocada
    ouvir(hero, 'midia-trocada', function () { tocarVideo(atual); if (comecou && !pausado) agendar(); });

    tocarVideo(0);
    // o tempo só começa a contar depois da abertura
    aberturaFim.then(agendar);
  }

  // =================================================================
  //  TEXTOS, IMAGENS E TEMA EDITADOS NO EDITOR VISUAL (/admin)
  // =================================================================
  var B = window.OlivaBlocos;
  B.definirMidia(midia);
  var CORES = ['--roxo', '--lima', '--lavanda', '--lima-abertura'];

  function textoHtml(v) { return esc(v).replace(/\n/g, '<br>'); }

  function aplicarTexto(el, valor) {
    if (valor == null) return;
    el.innerHTML = textoHtml(valor);
    if (el.hasAttribute('data-linhas')) el.__orig = el.innerHTML;
  }
  function aplicarImagem(chave, url) {
    if (!url) return;
    document.querySelectorAll('[data-editavel-img="' + chave + '"], [data-img="' + chave + '"]').forEach(function (img) { img.src = url; });
  }
  function aplicarTema(json) {
    var raiz = document.documentElement.style;
    var t = null;
    try { t = json ? JSON.parse(json) : null; } catch (e) { t = null; }
    var limpo = {};
    CORES.forEach(function (k) { raiz.removeProperty(k); });
    raiz.removeProperty('--fonte-titulo'); raiz.removeProperty('--fonte-texto'); raiz.removeProperty('--fonte-projeto');
    if (t) {
      CORES.forEach(function (k) { if (/^#[0-9a-f]{6}$/i.test(t[k] || '')) limpo[k] = t[k]; });
      [['fonteTitulo', '--fonte-titulo'], ['fonteTexto', '--fonte-texto'], ['fonteProjeto', '--fonte-projeto']].forEach(function (f) {
        var css = t[f[0]] ? B.usarFonte(t[f[0]]) : '';
        if (css) limpo[f[1]] = css;
      });
      if (limpo['--lima'] && !limpo['--lima-abertura']) limpo['--lima-abertura'] = limpo['--lima'];
    }
    Object.keys(limpo).forEach(function (k) { raiz.setProperty(k, limpo[k]); });
    try {
      if (Object.keys(limpo).length) localStorage.setItem('olivaTema', JSON.stringify(limpo));
      else localStorage.removeItem('olivaTema');
    } catch (e) {}
  }
  function aplicarBlocos(b, doBanco) {
    if (!b) return;
    if (doBanco || Object.prototype.hasOwnProperty.call(b, 'fontes')) B.registrarProprias(b.fontes);
    document.querySelectorAll('[data-editavel]').forEach(function (el) {
      var k = el.getAttribute('data-editavel');
      if (Object.prototype.hasOwnProperty.call(b, k)) aplicarTexto(el, b[k]);
    });
    ['logo', 'logo_branca'].forEach(function (k) { aplicarImagem(k, b[k]); });
    // vindo do banco, o tema sempre vale (vazio = cores e fontes originais)
    if (doBanco || Object.prototype.hasOwnProperty.call(b, 'tema')) aplicarTema(b.tema || '');
  }

  // =================================================================
  //  CONSTRUTOR: ordem das seções, seções escondidas e blocos novos
  // =================================================================
  var principal = document.querySelector('main');
  var pagina = principal ? principal.dataset.pagina || '' : '';      // projeto vira "projeto_<id>"
  var secoes = [];
  function elemento(s) { return principal.querySelector(s.tipo ? '[data-bloco="' + s.id + '"]' : '[data-secao="' + s.id + '"]'); }

  function aplicarPagina(json) {
    if (!principal) return;
    secoes = B.normalizar(json, pagina);
    var vivos = {}, ativo = document.activeElement;
    secoes.forEach(function (s) { if (s.tipo) vivos[s.id] = true; });
    principal.querySelectorAll('[data-bloco]').forEach(function (el) { if (!vivos[el.dataset.bloco]) el.remove(); });
    var depois = null;      // último elemento já no lugar
    secoes.forEach(function (s) {
      var el = elemento(s);
      if (s.tipo) {
        if (s.oculto && !modoEdicao) { if (el) el.remove(); return; }
        var assinatura = JSON.stringify(s);
        // só redesenha o bloco que mudou (e nunca o que está sendo digitado na prévia)
        if (!el || (el.__assinatura !== assinatura && !(ativo && el.contains(ativo)))) {
          var caixa = document.createElement('div');
          caixa.innerHTML = B.html(s, modoEdicao);
          var novo = caixa.firstElementChild;
          if (!novo) { if (el) el.remove(); return; }
          if (el) el.replaceWith(novo);
          el = novo;
          el.__assinatura = assinatura;
        }
      }
      if (!el) return;
      el.classList.toggle('secao-oculta', !!s.oculto);
      var lugar = depois ? depois.nextElementSibling : principal.querySelector('[data-secao], [data-bloco]');
      if (lugar !== el) { if (depois) depois.after(el); else principal.insertBefore(el, lugar); }
      depois = el;
    });
  }

  // ---------- Modo edição: o site aberto dentro do editor do painel ----------
  var modoEdicao = document.documentElement.classList.contains('modo-edicao');
  function avisarPainel(msg) { if (modoEdicao) window.parent.postMessage(Object.assign({ oliva: true }, msg), location.origin); }

  // como a página é sem nada salvo: usado pelo "desfazer" do painel
  function guardarOriginais0() {
    document.querySelectorAll('[data-editavel]').forEach(function (el) { el.__html0 = el.innerHTML; });
    document.querySelectorAll('[data-editavel-img], [data-img]').forEach(function (el) { el.__src0 = el.getAttribute('src'); });
  }
  function aplicarEstado(b) {
    document.querySelectorAll('[data-editavel]').forEach(function (el) {
      if (!Object.prototype.hasOwnProperty.call(b, el.getAttribute('data-editavel')) && el.innerHTML !== el.__html0) el.innerHTML = el.__html0;
    });
    document.querySelectorAll('[data-editavel-img], [data-img]').forEach(function (el) {
      if (!b[el.getAttribute('data-editavel-img') || el.getAttribute('data-img')]) el.setAttribute('src', el.__src0);
    });
    aplicarBlocos(b, true);
    if (document.querySelector('[data-grade-projetos]')) desenharGrade(projetosAtuais, layoutGrade(b));
    aplicarPagina(b['pagina.' + pagina]);
  }

  function ligarModoEdicao() {
    // ferramentas do construtor (contornos, botões de inserir): só no editor
    window.OlivaEdicao = { avisar: avisarPainel, aplicarPagina: aplicarPagina, secoes: function () { return secoes; }, elemento: elemento, rico: B.rico };
    var st = document.createElement('link'); st.rel = 'stylesheet'; st.href = '/css/editor.css'; document.head.appendChild(st);
    var sc = document.createElement('script'); sc.src = '/js/editor.js'; document.body.appendChild(sc);
    var suportaTextoPuro = (function () { var d = document.createElement('div'); d.contentEditable = 'plaintext-only'; return d.contentEditable === 'plaintext-only'; })();
    document.querySelectorAll('[data-linhas]').forEach(function (el) { el.classList.add('linhas', 'visivel'); });
    document.querySelectorAll('.sobe').forEach(function (el) { el.classList.add('visivel'); });
    document.querySelectorAll('[data-editavel]').forEach(function (el) {
      el.contentEditable = suportaTextoPuro ? 'plaintext-only' : 'true';
      el.spellcheck = true;
      el.setAttribute('aria-label', 'Texto editável');
      el.addEventListener('paste', function (e) {
        if (suportaTextoPuro) return;
        e.preventDefault();
        document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text'));
      });
      el.addEventListener('input', function () {
        avisarPainel({ tipo: 'texto', chave: el.getAttribute('data-editavel'), valor: el.innerText.replace(/\n{3,}/g, '\n\n').replace(/\s+$/, '') });
      });
      el.addEventListener('focus', function () { avisarPainel({ tipo: 'foco', chave: el.getAttribute('data-editavel') }); });
    });
    // links e envio de formulário não funcionam no editor; clique em imagem pede troca
    document.addEventListener('click', function (e) {
      var img = e.target.closest('[data-editavel-img]');
      if (img) { e.preventDefault(); avisarPainel({ tipo: 'pedir-img', chave: img.getAttribute('data-editavel-img') }); return; }
      var card = e.target.closest('[data-projeto-slug]');
      if (card) { e.preventDefault(); avisarPainel({ tipo: 'abrir-projeto', slug: card.getAttribute('data-projeto-slug') }); return; }
      var a = e.target.closest('a, button[type=submit]');
      if (a && !e.target.closest('[data-editavel]')) e.preventDefault();
      if (a && e.target.closest('[data-editavel]')) e.preventDefault();
    }, true);
    document.addEventListener('submit', function (e) { e.preventDefault(); }, true);
    window.addEventListener('message', function (e) {
      if (e.origin !== location.origin || !e.data || !e.data.oliva) return;
      var m = e.data;
      if (m.tipo === 'blocos') {
        aplicarBlocos(m.blocos);
        if (m.blocos && m.blocos['layout.grade']) desenharGrade(projetosAtuais, layoutGrade(m.blocos));
      }
      var hero = document.querySelector('[data-hero]');
      var bannerNovo = m.tipo === 'banner' ? m.banner : ((m.tipo === 'blocos' || m.tipo === 'estado') && m.blocos ? (m.tipo === 'estado' ? m.blocos.banner || '' : m.blocos.banner) : null);
      if (hero && typeof bannerNovo === 'string') montarSlide(hero, lerBanner(bannerNovo, projetosAtuais));
      if (m.tipo === 'estado') aplicarEstado(m.blocos || {});
      if (m.tipo === 'pagina' && m.pagina === pagina) aplicarPagina(m.json);
      if (m.tipo === 'blocos' && m.blocos && m.blocos['pagina.' + pagina] != null) aplicarPagina(m.blocos['pagina.' + pagina]);
      if (m.tipo === 'projetos') { projetosAtuais = (m.projetos || []).map(doBancoProjeto); var g = document.querySelector('[data-grade-projetos]'); if (g) desenharGrade(projetosAtuais, (g.className.match(/grade--(\w+)/) || [])[1] || 'lista'); }
      if (m.tipo === 'fontes') { B.registrarProprias(m.fontes); }
      if (m.tipo === 'tema') aplicarTema(m.tema);
      if (m.tipo === 'img') aplicarImagem(m.chave, m.url);
      if (m.tipo === 'grade' && LAYOUTS_GRADE.indexOf(m.layout) >= 0) desenharGrade(projetosAtuais, m.layout);
      if (m.tipo === 'projeto' && m.projeto) {
        var alvo = document.querySelector('[data-projeto]');
        if (alvo) desenharMidiasProjeto(alvo, m.projeto);
      }
    });
  }

  // =================================================================
  //  GRADE DO PORTFÓLIO — 3 layouts escolhidos no editor (padrão: lista)
  //  alternado: banner, 2 quadrados, banner... | grade: 2 colunas | lista: 1 coluna
  // =================================================================
  var LAYOUTS_GRADE = ['alternado', 'grade', 'lista'];
  var LAYOUTS_PROJETO = ['empilhado', 'colunas', 'destaque'];
  var projetosAtuais = [];
  function layoutGrade(b) { var v = b && b['layout.grade']; return LAYOUTS_GRADE.indexOf(v) >= 0 ? v : 'lista'; }

  function tagsHtml(tags) {
    var t = (tags || []).filter(function (x) { return String(x || '').trim(); });
    if (!t.length) return '';
    return '<span class="projeto-tags">' + t.map(function (x) { return '<span class="projeto-tag">' + esc(x) + '</span>'; }).join('') + '</span>';
  }

  function formatosGrade(n, layout) {
    var f = [];
    for (var i = 0; i < n; i++) {
      if (layout === 'lista') f.push('banner');
      else if (layout === 'grade') f.push('quadrado');
      else f.push(i % 3 === 0 ? 'banner' : 'quadrado');
    }
    // no alternado, um quadrado sozinho no fim vira banner (não fica buraco)
    if (layout === 'alternado' && n > 1 && n % 3 === 2) f[n - 1] = 'banner';
    // na grade, se sobrar um sozinho no fim, ele ocupa a linha toda
    if (layout === 'grade' && n % 2 === 1) f[n - 1] = 'banner';
    return f;
  }

  function desenharGrade(projetos, layout) {
    var f = formatosGrade(projetos.length, layout);
    document.querySelectorAll('[data-grade-projetos]').forEach(function (grade) {
      grade.className = 'grade-projetos grade--' + layout;
      grade.innerHTML = projetos.map(function (p, i) {
        return '<a class="projeto-item ' + f[i] + ' sobe' + (modoEdicao ? ' visivel' : '') + '" style="--d:' + ((i % 2) * 120) + 'ms" href="' + linkProjeto(p.slug) + '"' + (modoEdicao ? ' data-projeto-slug="' + esc(p.slug) + '"' : '') + '>' +
          '<span class="projeto-cab"><span class="projeto-nome">' + esc(p.titulo) + '</span>' + tagsHtml(p.tags) + '</span>' +
          '<span class="projeto-card">' + midia(p.capa, 'Capa do projeto ' + p.titulo, '', p.capaCel) + '</span></a>';
      }).join('');
      // capa em pé (mais alta que larga): centraliza o corte
      grade.querySelectorAll('.projeto-card img').forEach(function (img) {
        function ver() { img.classList.toggle('em-pe', img.naturalHeight > img.naturalWidth); }
        if (img.complete) ver(); else img.addEventListener('load', ver);
      });
    });
  }

  // =================================================================
  //  PÁGINA DE UM PROJETO — 3 layouts por projeto
  //  Sempre: 1ª imagem grande (no celular, mais comprida), depois nome, tags e texto.
  //  O layout vale para as outras imagens:
  //  empilhado: um embaixo do outro | colunas: duas colunas | destaque: 2 lado a lado + 1 grande
  // =================================================================
  function textoProjeto(p) {
    var pars = String(p.descricao || '').trim().split(/\n\s*\n/).filter(Boolean);
    return '<div class="projeto-texto sobe largo' + (modoEdicao ? ' visivel' : '') + '">' +
      '<div class="projeto-texto-cab"><h1>' + esc(p.titulo || 'Projeto') + '</h1>' + tagsHtml(p.tags) + '</div>' +
      (pars.length ? '<div class="projeto-descricao">' + pars.map(function (t) { return '<p>' + textoHtml(t.trim()) + '</p>'; }).join('') + '</div>' : '') +
      '</div>';
  }

  function desenharMidiasProjeto(alvo, p) {
    var layout = LAYOUTS_PROJETO.indexOf(p.layout) >= 0 ? p.layout : 'empilhado';
    var meds = (p.midias && p.midias.length) ? p.midias : (p.capa ? [p.capa] : []);
    alvo.className = 'projeto-midias projeto--' + layout;
    if (!meds.length) {
      alvo.innerHTML = (modoEdicao ? '<p class="projeto-vazio largo">Adicione imagens no painel ao lado.</p>' : '') + textoProjeto(p);
      return;
    }
    alvo.innerHTML = meds.map(function (u, i) {
      var largo = i === 0 || layout === 'empilhado' || (layout === 'destaque' && i % 3 === 0) ||
        // sobrou uma sozinha no fim: ocupa a largura toda
        (layout === 'colunas' && i === meds.length - 1 && i % 2 === 1) ||
        (layout === 'destaque' && i === meds.length - 1 && i % 3 === 1);
      return '<div class="sobe midia-bloco' + (i === 0 ? ' primeira' : '') + (largo ? ' largo' : '') + (modoEdicao ? ' visivel' : '') + '">' +
        midia(u, (p.titulo || 'Projeto') + ' — imagem ' + (i + 1), i === 0 ? 'fetchpriority="high"' : '', i === 0 ? p.aberturaCel : '') + '</div>' +
        (i === 0 ? textoProjeto(p) : '');
    }).join('');
  }

  function desenharProjeto(projetos) {
    var alvo = document.querySelector('[data-projeto]');
    if (!alvo) return;
    var slug = slugAtual();
    var idx = -1;
    projetos.forEach(function (p, i) { if (p.slug === slug) idx = i; });
    var nav = document.querySelector('[data-projeto-proximo]');
    if (idx < 0) {
      if (modoEdicao) { desenharMidiasProjeto(alvo, { titulo: 'Novo projeto', midias: [] }); if (nav) nav.hidden = true; return; }
      location.replace('/projetos/');
      return;
    }
    var p = projetos[idx];
    if (!doServidor) document.title = p.titulo + ' | Oliva Design';
    desenharMidiasProjeto(alvo, p);
    var prox = projetos[(idx + 1) % projetos.length];
    if (nav && prox && prox !== p) {
      nav.href = linkProjeto(prox.slug);
      nav.querySelector('span').textContent = 'Próximo: ' + prox.titulo;
    } else if (nav) { nav.remove(); }
  }

  // =================================================================
  //  DESENHA A PÁGINA COM OS DADOS
  // =================================================================
  function desenhar(dados) {
    if (modoEdicao) guardarOriginais0();
    aplicarBlocos(dados.blocos, !!dados.blocosDoBanco);
    var projetos = dados.projetos || [];

    var hero = document.querySelector('[data-hero]');
    if (hero) montarSlide(hero, lerBanner(dados.blocos && dados.blocos.banner, projetos));

    projetosAtuais = projetos;
    desenharGrade(projetos, layoutGrade(dados.blocos));
    desenharProjeto(projetos);
    if (pagina === 'projeto') {
      var este = projetos.filter(function (p) { return p.slug === slugAtual(); })[0];
      if (este && este.id != null) pagina = 'projeto_' + este.id;
    }
    aplicarPagina((dados.blocos || {})['pagina.' + pagina]);

    C = dados.contato || C;
    document.querySelectorAll('[data-email]').forEach(function (a) {
      if (!C.email) return; a.href = 'mailto:' + C.email; a.textContent = C.email;
    });
    var links = {
      whatsapp: C.whatsapp ? 'https://wa.me/' + String(C.whatsapp).replace(/\D/g, '') : '',
      instagram: C.instagram, linkedin: C.linkedin
    };
    Object.keys(links).forEach(function (k) {
      document.querySelectorAll('[data-rede="' + k + '"]').forEach(function (a) {
        var li = a.closest('li');
        if (links[k]) { a.href = links[k]; li.hidden = false; } else { li.hidden = true; }
      });
    });
  }

  // ---------- Texto que sobe linha por linha ----------
  // Divide o texto em linhas conforme a largura da tela e anima cada linha.
  var linhasEls = Array.prototype.slice.call(document.querySelectorAll('[data-linhas]'));
  function guardarOriginais() { linhasEls.forEach(function (el) { if (el.__orig == null) el.__orig = el.innerHTML; }); }

  function quebrarLinhas(el) {
    el.innerHTML = el.__orig;
    // envolve cada palavra (sem perder <br>)
    var palavras = [];
    (function walk(n) {
      Array.prototype.slice.call(n.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var frag = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach(function (t) {
            if (!t) return;
            if (/^\s+$/.test(t)) { frag.appendChild(document.createTextNode(' ')); return; }
            var s = document.createElement('span'); s.textContent = t; s.style.display = 'inline-block';
            palavras.push(s); frag.appendChild(s);
          });
          n.replaceChild(frag, c);
        } else if (c.nodeType === 1 && c.tagName === 'BR') {
          // mantém a quebra real durante a medição; o marcador só separa os grupos
          var m = document.createElement('span'); m.dataset.br = '1'; palavras.push(m); n.insertBefore(m, c);
        } else if (c.nodeType === 1) { walk(c); }
      });
    })(el);
    // agrupa por linha (posição vertical)
    var grupos = [], topo = null, atual = null;
    palavras.forEach(function (s) {
      if (s.dataset.br) { atual = null; topo = null; return; }
      var t = s.offsetTop;
      if (atual === null || Math.abs(t - topo) > 3) { atual = []; grupos.push(atual); topo = t; }
      atual.push(s.textContent);
    });
    el.innerHTML = grupos.map(function (g, i) {
      return '<span class="linha"><span class="linha-int" style="--i:' + i + '">' + esc(g.join(' ')) + '</span></span>';
    }).join('');
    el.classList.add('linhas');
  }

  function prepararLinhas() {
    if (modoEdicao) return;
    guardarOriginais();
    linhasEls.forEach(function (el) {
      var vis = el.classList.contains('visivel');
      quebrarLinhas(el);
      if (vis) el.classList.add('visivel');
    });
  }

  var larguraAnterior = window.innerWidth, tmr;
  window.addEventListener('resize', function () {
    if (window.innerWidth === larguraAnterior) return;
    larguraAnterior = window.innerWidth;
    clearTimeout(tmr); tmr = setTimeout(prepararLinhas, 200);
  });

  // ---------- Observador de entrada na tela ----------
  function observar() {
    var els = document.querySelectorAll('[data-linhas], .sobe');
    if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('visivel'); }); return; }
    var io = new IntersectionObserver(function (ents) {
      ents.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('visivel'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.05 });
    els.forEach(function (e) { io.observe(e); });
  }

  // ---------- Abertura (cortinas) ----------
  // Só roda na primeira página aberta da visita. As animações da página
  // começam quando a cortina verde sobe (1,5s depois do início da saída).
  var html = document.documentElement;
  var comAbertura = html.classList.contains('com-abertura');
  var rapida = html.classList.contains('abertura-rapida');
  var aberturaFim = new Promise(function (resolve) {
    var reduzir = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!comAbertura || reduzir) { html.classList.remove('com-abertura'); document.body.dataset.load = 'done'; resolve(); return; }
    // Bloqueia a rolagem durante a abertura SEM esconder a barra de rolagem
    // (esconder a barra faz a página mudar de largura e "tremer" no final).
    var teclas = { ' ': 1, PageDown: 1, PageUp: 1, ArrowDown: 1, ArrowUp: 1, Home: 1, End: 1 };
    function travar(e) { if (e.type !== 'keydown' || teclas[e.key]) e.preventDefault(); }
    ['wheel', 'touchmove', 'keydown'].forEach(function (t) { window.addEventListener(t, travar, { passive: false }); });
    function destravar() {
      ['wheel', 'touchmove', 'keydown'].forEach(function (t) { window.removeEventListener(t, travar, { passive: false }); });
    }
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
    setTimeout(destravar, 6000); // segurança

    var foi = false;
    function sair() {
      if (foi) return; foi = true;
      setTimeout(function () {
        document.body.dataset.load = 'first-leaving';
        setTimeout(resolve, rapida ? 700 : 1500);  // cortina verde começa a subir
        setTimeout(destravar, rapida ? 700 : 1500); // já dá para rolar quando a cortina verde sobe
        setTimeout(function () {                   // fim da subida
          document.body.dataset.load = 'done';
        }, rapida ? 1400 : 2400);
      }, rapida ? 60 : 250);
    }
    if (rapida) {
      // troca de página: só espera as logos da cortina, sem esperar todas as imagens
      var logos = Array.prototype.map.call(document.querySelectorAll('#loader img'), function (i) {
        return i.decode ? i.decode().catch(function () {}) : null;
      });
      Promise.race([Promise.all(logos), new Promise(function (ok) { setTimeout(ok, 700); })]).then(sair);
    }
    else if (document.readyState === 'complete') sair();
    else { window.addEventListener('load', sair); setTimeout(sair, 2000); }
  });

  // ---------- Transição ao trocar de página ----------
  // Clique em qualquer link do próprio site: a cortina sobe e só então a página troca.
  document.addEventListener('click', function (e) {
    if (modoEdicao || reduzirMov || e.defaultPrevented) return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;   // abrir em nova aba continua normal
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
    var u; try { u = new URL(a.href, location.href); } catch (err) { return; }
    if (u.origin !== location.origin || /^\/admin(\/|$)/.test(u.pathname)) return;
    if (u.hash && u.pathname === location.pathname && u.search === location.search) return;
    e.preventDefault();
    if (html.classList.contains('saindo')) return;
    try { sessionStorage.setItem('olivaTransicao', String(Date.now())); } catch (err) {}
    html.classList.add('saindo');
    setTimeout(function () { location.href = u.href; }, 520);
  });
  // botão "voltar" do navegador: não deixa a página presa atrás da cortina
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    html.classList.remove('saindo');
    try { sessionStorage.removeItem('olivaTransicao'); } catch (err) {}
  });

  var dadosProntos = carregarDados().then(function (dados) {
    desenhar(dados);
    if (modoEdicao) { ligarModoEdicao(); avisarPainel({ tipo: 'pronto', pagina: pagina }); }
  });
  function iniciar() {
    // divide as linhas só depois de os textos do banco entrarem (evita piscar o texto antigo)
    dadosProntos.then(prepararLinhas);
    Promise.all([aberturaFim, dadosProntos]).then(function () { if (!modoEdicao) observar(); });
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(iniciar); else window.addEventListener('load', iniciar);

  // ---------- Formulário de contato → Supabase (tabela "mensagens") ----------
  document.querySelectorAll('[data-form-contato]').forEach(function (form) {
    var btn = form.querySelector('button[type="submit"]');
    // Mensagem cresce conforme a pessoa escreve
    var ta = form.querySelector('textarea');
    if (ta) ta.addEventListener('input', function () { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; });
    // tira o aviso de erro assim que o campo é corrigido
    form.addEventListener('input', function (ev) {
      var c = ev.target;
      if (c.getAttribute('aria-invalid') === 'true' && c.value.trim()) {
        c.removeAttribute('aria-invalid'); c.removeAttribute('aria-describedby');
        var m = c.parentNode.querySelector('.erro-campo'); if (m) m.remove();
      }
    });
    var ret = form.querySelector('.form-retorno');
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var fd = new FormData(form);
      var dados = {
        nome: String(fd.get('nome') || '').trim().slice(0, 200),
        email: String(fd.get('email') || '').trim().slice(0, 200),
        telefone: String(fd.get('telefone') || '').trim().slice(0, 50),
        mensagem: String(fd.get('mensagem') || '').trim().slice(0, 5000)
      };
      // validação por campo: marca o campo, diz o que falta e leva o cursor até ele
      form.querySelectorAll('.erro-campo').forEach(function (e) { e.remove(); });
      form.querySelectorAll('[aria-invalid]').forEach(function (e) { e.removeAttribute('aria-invalid'); e.removeAttribute('aria-describedby'); });
      var erros = [];
      if (!dados.nome) erros.push(['nome', 'Escreva seu nome.']);
      if (!dados.email) erros.push(['email', 'Escreva seu e-mail.']);
      else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(dados.email)) erros.push(['email', 'Confira o e-mail: falta o @ ou o domínio.']);
      if (!dados.mensagem) erros.push(['mensagem', 'Escreva sua mensagem.']);
      if (erros.length) {
        erros.forEach(function (e) {
          var campo = form.elements[e[0]];
          var msg = document.createElement('p');
          msg.className = 'erro-campo'; msg.id = 'erro-' + e[0]; msg.textContent = e[1];
          campo.setAttribute('aria-invalid', 'true'); campo.setAttribute('aria-describedby', msg.id);
          campo.parentNode.appendChild(msg);
        });
        form.elements[erros[0][0]].focus();
        ret.textContent = '';
        return;
      }
      var cfg = window.SUPABASE_CONFIG || {};
      if (!cfg.url || !cfg.anonKey) {
        // Sem Supabase: abre o e-mail com a mensagem pronta
        location.href = 'mailto:' + (C.email || '') + '?subject=' + encodeURIComponent('Contato pelo site — ' + dados.nome) +
          '&body=' + encodeURIComponent(dados.mensagem + '\n\n' + dados.nome + '\n' + dados.email + '\n' + dados.telefone);
        return;
      }
      btn.disabled = true; btn.textContent = 'Enviando...'; ret.textContent = '';
      fetch(cfg.url.replace(/\/+$/, '') + '/rest/v1/mensagens', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal', apikey: cfg.anonKey, Authorization: 'Bearer ' + cfg.anonKey },
        body: JSON.stringify(dados)
      }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        form.reset(); if (ta) ta.style.height = ''; btn.textContent = 'Enviado!'; ret.textContent = 'Obrigada! Respondo em breve.';
        setTimeout(function () { btn.disabled = false; btn.textContent = 'Enviar'; }, 4000);
      }).catch(function () {
        btn.disabled = false; btn.textContent = 'Enviar';
        ret.textContent = 'Não foi possível enviar agora. Escreva para ' + (C.email || 'o e-mail ao lado') + '.';
      });
    });
  });
})();
