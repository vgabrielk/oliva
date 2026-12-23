// =====================================================================
//  editor.js — ferramentas do construtor dentro da prévia do painel.
//  Só é carregado no modo edição (quem visita o site nunca baixa isto).
// =====================================================================
(function () {
  'use strict';
  var E = window.OlivaEdicao, B = window.OlivaBlocos;
  var principal = document.querySelector('main');
  if (!E || !principal) return;

  var IC = {
    cima: '<path d="m6 15 6-6 6 6"/>', baixo: '<path d="m6 9 6 6 6-6"/>', mais: '<path d="M12 5v14M5 12h14"/>',
    copia: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h10"/>',
    olho: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    lixo: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'
  };
  function ic(n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + IC[n] + '</svg>'; }
  function bt(acao, icone, nome) { return '<button type="button" data-ed="' + acao + '" title="' + nome + '" aria-label="' + nome + '">' + ic(icone) + '</button>'; }

  var camada = document.createElement('div');
  camada.id = 'ed-camada';
  camada.innerHTML = '<div class="ed-contorno ed-passa"></div><div class="ed-contorno ed-sel"></div>' +
    '<div class="ed-barra"><strong></strong>' + bt('subir', 'cima', 'Subir') + bt('descer', 'baixo', 'Descer') + bt('duplicar', 'copia', 'Duplicar') + bt('ocultar', 'olho', 'Mostrar ou esconder') + bt('excluir', 'lixo', 'Excluir') + '</div>' +
    '<button type="button" class="ed-mais" data-ed="antes" title="Adicionar bloco aqui" aria-label="Adicionar bloco acima">' + ic('mais') + '</button>' +
    '<button type="button" class="ed-mais" data-ed="depois" title="Adicionar bloco aqui" aria-label="Adicionar bloco abaixo">' + ic('mais') + '</button>';
  document.body.appendChild(camada);
  var passa = camada.children[0], sel = camada.children[1], barra = camada.children[2], antes = camada.children[3], depois = camada.children[4];
  var idSel = null, idPassa = null;

  function secaoDe(el) { return el && el.closest ? el.closest('main > [data-secao], main > [data-bloco]') : null; }
  function idDe(el) { return el ? el.dataset.bloco || el.dataset.secao : null; }
  function achar(id) { var l = E.secoes(); for (var i = 0; i < l.length; i++) if (l[i].id === id) return { s: l[i], i: i, n: l.length }; return null; }
  function caixa(alvo, el) {
    if (!el || !el.offsetHeight) { alvo.style.display = 'none'; return null; }
    var r = el.getBoundingClientRect(), y = r.top + window.scrollY;
    alvo.style.cssText = 'display:block;top:' + y + 'px;left:' + r.left + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
    return { y: y, x: r.left, w: r.width, h: r.height };
  }
  function desenhar() {
    var aSel = idSel && achar(idSel), aPassa = idPassa && achar(idPassa);
    var c = caixa(sel, aSel ? E.elemento(aSel.s) : null);
    if (idPassa !== idSel) caixa(passa, aPassa ? E.elemento(aPassa.s) : null); else passa.style.display = 'none';
    // barra do bloco selecionado
    barra.classList.toggle('on', !!c);
    if (c) {
      barra.querySelector('strong').textContent = B.NOMES[aSel.s.tipo || aSel.s.id] + (aSel.s.oculto ? ' (escondido)' : '');
      barra.style.top = (c.y + 8) + 'px'; barra.style.right = (document.documentElement.clientWidth - c.x - c.w + 8) + 'px';
      barra.querySelector('[data-ed=subir]').disabled = aSel.i === 0;
      barra.querySelector('[data-ed=descer]').disabled = aSel.i === aSel.n - 1;
      barra.querySelector('[data-ed=duplicar]').hidden = barra.querySelector('[data-ed=excluir]').hidden = !aSel.s.tipo;
      barra.querySelector('[data-ed=ocultar]').classList.toggle('on', !!aSel.s.oculto);
    }
    // botões de inserir: na seção com o mouse em cima (ou na selecionada)
    var alvo = aPassa || aSel, el = alvo && E.elemento(alvo.s);
    [antes, depois].forEach(function (b) { b.classList.toggle('on', !!(el && el.offsetHeight)); });
    if (el && el.offsetHeight) {
      var r = el.getBoundingClientRect(), y = r.top + window.scrollY, x = r.left + r.width / 2;
      antes.style.top = Math.max(18, y) + 'px'; depois.style.top = (y + r.height) + 'px';
      antes.style.left = depois.style.left = x + 'px';
      antes.dataset.indice = alvo.i; depois.dataset.indice = alvo.i + 1;
    }
  }
  var pedido = 0;
  function atualizar() { cancelAnimationFrame(pedido); pedido = requestAnimationFrame(desenhar); }

  function selecionar(id, avisar) {
    idSel = id; atualizar();
    if (avisar) E.avisar({ tipo: 'selecionar', id: id });
  }

  document.addEventListener('mousemove', function (e) {
    if (camada.contains(e.target)) return;
    var id = idDe(secaoDe(e.target));
    if (id !== idPassa) { idPassa = id; atualizar(); }
  });
  document.documentElement.addEventListener('mouseleave', function () { idPassa = null; atualizar(); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-ed]');
    if (b && camada.contains(b)) {
      if (b.classList.contains('ed-mais')) E.avisar({ tipo: 'inserir', indice: Number(b.dataset.indice) });
      else E.avisar({ tipo: 'acao', acao: b.dataset.ed, id: idSel });
      return;
    }
    if (e.target.closest('[data-projeto-slug], [data-editavel-img]')) return;   // abrem outra coisa no painel
    var el = secaoDe(e.target);
    if (el) selecionar(idDe(el), true);
  });

  // ---------- textos dos blocos editados direto na prévia ----------
  var puro = (function () { var d = document.createElement('div'); d.contentEditable = 'plaintext-only'; return d.contentEditable === 'plaintext-only'; })();
  function ler(o, caminho) { return caminho.split('.').reduce(function (x, k) { return x == null ? x : x[k]; }, o); }
  function gravar(o, caminho, v) { var p = caminho.split('.'), u = p.pop(); var x = p.reduce(function (y, k) { return y && y[k]; }, o); if (x) x[u] = v; }
  function blocoDe(el) { var b = el.closest('[data-bloco]'), a = b && achar(b.dataset.bloco); return a ? { el: b, s: a.s } : null; }
  function preparar() {
    principal.querySelectorAll('[data-campo]:not([contenteditable])').forEach(function (el) {
      el.contentEditable = puro ? 'plaintext-only' : 'true';
      el.spellcheck = true;
      el.addEventListener('focus', function () {
        var b = blocoDe(el); if (!b) return;
        var cru = String(ler(b.s, el.dataset.campo) || '');
        if (el.textContent !== cru) el.textContent = cru;      // mostra os ** e * enquanto escreve
      });
      el.addEventListener('input', function () {
        var b = blocoDe(el); if (!b) return;
        var v = el.innerText.replace(/\u00a0/g, ' ').replace(/\n{3,}/g, '\n\n').replace(/\s+$/, '');
        if (!v && el.innerHTML) el.innerHTML = '';
        gravar(b.s, el.dataset.campo, v);
        E.avisar({ tipo: 'bloco-campo', id: b.s.id, campo: el.dataset.campo, valor: v });
      });
      el.addEventListener('blur', function () {
        var b = blocoDe(el); if (!b) return;
        el.innerHTML = E.rico(ler(b.s, el.dataset.campo) || '');
        b.el.__assinatura = JSON.stringify(b.s);
      });
      if (!puro) el.addEventListener('paste', function (e) { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text')); });
    });
  }

  // atalhos funcionam também com o foco dentro da prévia
  document.addEventListener('keydown', function (e) {
    if (!(e.ctrlKey || e.metaKey)) return;
    var t = e.key.toLowerCase(), escrevendo = document.activeElement && document.activeElement.isContentEditable;
    if (t === 's') { e.preventDefault(); if (escrevendo) document.activeElement.blur(); E.avisar({ tipo: 'atalho', acao: 'salvar' }); }
    else if (!escrevendo && (t === 'z' || t === 'y')) { e.preventDefault(); E.avisar({ tipo: 'atalho', acao: t === 'y' || e.shiftKey ? 'refazer' : 'desfazer' }); }
  });

  window.addEventListener('message', function (e) {
    if (e.origin !== location.origin || !e.data || !e.data.oliva) return;
    var m = e.data;
    if (m.tipo === 'marcar') {
      selecionar(m.id, false);
      var a = m.id && achar(m.id), el = a && E.elemento(a.s);
      if (el && m.rolar) {
        var r = el.getBoundingClientRect();
        if (r.top < 0 || r.top > innerHeight * .6) window.scrollTo({ top: Math.max(0, r.top + scrollY - 40), behavior: 'smooth' });
      }
    }
    if (m.tipo === 'escala') camada.style.setProperty('--ed-zoom', Math.min(2, 1 / (m.valor || 1)).toFixed(2));
    atualizar();
  });

  new MutationObserver(function () { preparar(); atualizar(); }).observe(principal, { childList: true, subtree: true });
  new ResizeObserver(atualizar).observe(principal);
  window.addEventListener('resize', atualizar);
  preparar(); atualizar();
  E.avisar({ tipo: 'editor-pronto' });
})();
