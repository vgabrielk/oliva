// =====================================================================
//  cms.js — conecta o site ao Supabase
//  - Lê textos, mídias e redes sociais cadastrados no painel (/admin)
//  - Envia o formulário de contato para a tabela "mensagens"
//  Se o Supabase não estiver configurado ou falhar, o site mantém o
//  conteúdo fixo do index.html (nada quebra).
// =====================================================================
(function () {
  'use strict';

  var cfg = window.SUPABASE_CONFIG || {};
  if (!cfg.url || !cfg.anonKey) return;

  var API = cfg.url.replace(/\/+$/, '') + '/rest/v1/';
  var HEADERS = {
    apikey: cfg.anonKey,
    Authorization: 'Bearer ' + cfg.anonKey
  };

  function get(path) {
    return fetch(API + path, { headers: HEADERS }).then(function (r) {
      if (!r.ok) throw new Error('Supabase ' + r.status);
      return r.json();
    });
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function safeUrl(u) {
    u = String(u || '').trim();
    if (/^(https?:|mailto:|tel:)/i.test(u) || /^[\w./-]+$/.test(u)) return u;
    return '#';
  }

  // Gera a mesma marcação "splitting" que o tema usa nos títulos animados.
  // Quebras de linha (\n) viram <br class="no-mobile">.
  function splitMarkup(text) {
    var lines = String(text || '').split(/\n/);
    var html = '';
    var idx = 0;
    var totalWords = 0;
    lines.forEach(function (line, li) {
      var words = line.trim().split(/\s+/).filter(Boolean);
      words.forEach(function (w, wi) {
        var cls = 'word wrapper-mask';
        if (wi === 0) cls = 'word first-word wrapper-mask';
        if (li === lines.length - 1 && wi === words.length - 1) cls += ' last-word';
        html += '<span class="' + cls + '" data-word="' + esc(w) + '" style="--word-index: ' + idx +
          '; --line-index: ' + li + ';"><span class="line-' + li + '">' + esc(w) + '<span>&nbsp;</span></span></span>';
        idx++;
      });
      totalWords += words.length;
      if (li < lines.length - 1) html += ' <br class="no-mobile"> ';
    });
    return { html: html, words: totalWords, lines: lines.length };
  }

  function applySplit(el, text) {
    if (!el || !text) return;
    var s = splitMarkup(text);
    el.innerHTML = s.html;
    el.style.setProperty('--word-total', s.words);
    el.style.setProperty('--line-total', s.lines);
  }

  function setText(el, text) { if (el && text != null && text !== '') el.textContent = text; }

  function q(sel) { return document.querySelector(sel); }
  function qa(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }

  // ------------------------------------------------------------------
  // Conteúdo principal
  // ------------------------------------------------------------------
  function renderConteudo(c) {
    if (!c) return;

    applySplit(q('.projetos-post-intro h1.title > .split-words'), c.titulo);
    setText(q('.projetos-post-intro .number span'), c.numero);

    var list = q('.projetos-post-intro .list-services');
    if (list && c.servicos && c.servicos.length) {
      list.innerHTML = c.servicos.map(function (s) {
        return '<li><span>' + esc(s) + '</span></li>';
      }).join('');
    }

    var bio = q('.projetos-post-intro .editor');
    if (bio && c.bio) {
      bio.innerHTML = c.bio.split(/\n{2,}/).map(function (p) {
        return '<p>' + esc(p).replace(/\n/g, '<br>') + '</p>';
      }).join('');
    }

    var hero = q('.projetos-post-intro video.hero-media-video');
    if (hero && c.hero_video_url && hero.getAttribute('src') !== c.hero_video_url) {
      hero.src = safeUrl(c.hero_video_url);
      hero.setAttribute('data-src', hero.src);
      hero.muted = true;
      hero.play && hero.play().catch(function () {});
    }

    var footTitles = qa('.projetos-post-footer .container-titles h2');
    applySplit(footTitles[0], c.titulo_rodape);
    applySplit(footTitles[1], c.data_rodape);
    applySplit(q('.projetos-post-footer h2.font-2'), c.frase);

    // Rodapé: contato
    if (c.email) {
      qa('#footer a[href^="mailto:"]').forEach(function (a) {
        a.href = 'mailto:' + c.email;
        setText(a.querySelector('span'), c.email);
      });
    }
    if (c.whatsapp_numero) {
      qa('#footer .number-link a').forEach(function (a) {
        a.href = 'https://api.whatsapp.com/send?phone=' + String(c.whatsapp_numero).replace(/\D/g, '');
        setText(a.querySelector('span'), c.whatsapp_exibicao || c.whatsapp_numero);
      });
    }
    var addr = q('#footer address');
    if (addr && c.endereco) addr.innerHTML = esc(c.endereco).replace(/\n/g, '<br>');

    if (c.designer) qa('#footer .fw-500').forEach(function (el) { el.textContent = c.designer; });
    if (c.estudio) {
      qa('#footer .fw-500').forEach(function (el) {
        var n = el.nextElementSibling;
        if (n && n.tagName === 'SPAN') n.textContent = c.estudio;
      });
    }
    if (c.copyright) {
      // Troca o texto "2026 © ..." que fica logo após o link "Todos os direitos reservados."
      qa('#footer a.btn-underline-black.d-inline-block').forEach(function (a) {
        var node = a.parentNode && a.parentNode.lastChild;
        if (node && node.nodeType === 3 && /©/.test(node.textContent)) node.textContent = ' ' + c.copyright;
      });
    }
  }

  // ------------------------------------------------------------------
  // Mídias do projeto
  // ------------------------------------------------------------------
  function renderMidias(items) {
    var wrap = q('.projetos-post-content .wrapper-modules');
    if (!wrap || !items || !items.length) return;

    wrap.innerHTML = items.map(function (m) {
      var url = esc(safeUrl(m.url));
      if (m.tipo === 'video') {
        return '<div class="module-big-media"><video src="' + url + '" class="media" autoplay loop muted playsinline ' +
          'disablepictureinpicture controlslist="nodownload nofullscreen noremoteplayback"></video></div>';
      }
      return '<div class="module-big-media"><img src="' + url + '" alt="' + esc(m.alt) + '" loading="lazy" class="media"></div>';
    }).join('');

    wrap.querySelectorAll('video').forEach(function (v) {
      v.muted = true;
      v.play && v.play().catch(function () {});
    });
    // Recalcula as animações de scroll conforme as mídias carregam
    wrap.querySelectorAll('img, video').forEach(function (el) {
      el.addEventListener(el.tagName === 'IMG' ? 'load' : 'loadedmetadata', refreshLayout, { once: true });
    });
    refreshLayout();
  }

  // ------------------------------------------------------------------
  // Redes sociais
  // ------------------------------------------------------------------
  function renderRedes(items) {
    var ul = q('#footer .list-social-media');
    if (!ul || !items || !items.length) return;
    ul.innerHTML = items.map(function (r) {
      return '<li><a href="' + esc(safeUrl(r.url)) + '" class="btn-underline-black" rel="noopener noreferrer" target="_blank">' +
        '<span>' + esc(r.nome) + '</span><i class="icon-arrow-up"></i></a></li>';
    }).join('');
  }

  var refreshTimer;
  function refreshLayout() {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(function () {
      window.dispatchEvent(new Event('resize'));
      if (window.ScrollTrigger && window.ScrollTrigger.refresh) window.ScrollTrigger.refresh();
    }, 150);
  }

  function load() {
    Promise.all([
      get('site_conteudo?id=eq.1&select=*').catch(function () { return []; }),
      get('midias?ativo=eq.true&select=tipo,url,alt,ordem&order=ordem.asc,id.asc').catch(function () { return null; }),
      get('redes_sociais?ativo=eq.true&select=nome,url,ordem&order=ordem.asc,id.asc').catch(function () { return null; })
    ]).then(function (r) {
      try { renderConteudo(r[0] && r[0][0]); } catch (e) { console.warn('[cms] conteudo', e); }
      try { renderMidias(r[1]); } catch (e) { console.warn('[cms] midias', e); }
      try { renderRedes(r[2]); } catch (e) { console.warn('[cms] redes', e); }
      refreshLayout();
    });
  }

  // ------------------------------------------------------------------
  // Formulário de contato → tabela "mensagens"
  // Ouve em fase de captura para substituir o envio antigo do tema.
  // ------------------------------------------------------------------
  function onSubmit(ev) {
    var form = ev.target;
    if (!form || !form.closest || !form.closest('.container-contato')) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();

    var box = form.closest('.container-contato');
    var V = window.VARS || {};
    var fb = box.querySelector('.feedback-contato');
    var label = box.querySelector('.submit-text');
    var btn = box.querySelector('.bt-submit');

    if (fb) fb.classList.add('d-none');
    if (label) label.innerHTML = V.contactSending || 'Enviando...';
    if (btn) btn.classList.add('pointer-events-none');

    var fd = new FormData(form);
    var payload = {
      nome: String(fd.get('nome') || '').trim().slice(0, 200),
      email: String(fd.get('email') || '').trim().slice(0, 200),
      telefone: String(fd.get('telefone') || '').trim().slice(0, 50),
      mensagem: String(fd.get('mensagem') || '').trim().slice(0, 5000)
    };

    fetch(API + 'mensagens', {
      method: 'POST',
      headers: Object.assign({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }, HEADERS),
      body: JSON.stringify(payload)
    }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      box.classList.add('feedback-sucesso');
      if (label) label.innerHTML = V.contactSent || 'Enviado!';
      if (fb) { fb.innerHTML = V.contactSent || 'Enviado!'; fb.classList.remove('d-none'); }
      form.reset();
    }).catch(function (err) {
      console.warn('[cms] contato', err);
      if (label) label.innerHTML = V.contactSend || 'Enviar';
      if (fb) { fb.innerHTML = V.contactError || 'Erro ao enviar.'; fb.classList.remove('d-none'); }
      if (btn) btn.classList.remove('pointer-events-none');
    });
  }
  document.addEventListener('submit', onSubmit, true);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load);
  else load();
})();
