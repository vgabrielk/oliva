// Painel administrativo — Oliva · Luisa Felix
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const cfg = window.SUPABASE_CONFIG || {};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const VIEWS = ['view-boot', 'view-config', 'view-login', 'view-app'];
const show = (id) => VIEWS.forEach((v) => $('#' + v).classList.toggle('hidden', v !== id));
const BUCKET = 'site-media';

if (!cfg.url || !cfg.anonKey) {
  show('view-config');
  throw new Error('Supabase não configurado');
}

const sb = createClient(cfg.url, cfg.anonKey);

// Convite vindo do link (#convite=CODIGO&email=...)
const hashParams = new URLSearchParams(location.hash.slice(1));
let convite = null;
try { convite = JSON.parse(sessionStorage.getItem('convite') || 'null'); } catch { convite = null; }
if (hashParams.get('convite')) {
  convite = { codigo: hashParams.get('convite'), email: (hashParams.get('email') || '').toLowerCase() };
  sessionStorage.setItem('convite', JSON.stringify(convite));
  history.replaceState(null, '', location.pathname);
}

// ---------------------------------------------------------------- ícones
const I = {
  up: '<svg viewBox="0 0 24 24"><path d="m6 15 6-6 6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>',
  eye: '<svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  eyeOff: '<svg viewBox="0 0 24 24"><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
  video: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/></svg>',
  image: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m21 16-5-5-8 8"/></svg>',
  inbox: '<svg viewBox="0 0 24 24"><path d="M4 13h4l2 3h4l2-3h4M4 13l2-8h12l2 8v6H4z"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  reply: '<svg viewBox="0 0 24 24"><path d="M9 14 4 9l5-5M4 9h11a5 5 0 0 1 5 5v6"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>',
  copy: '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h10"/></svg>',
  users: '<svg viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>',
  mail: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>'
};

// ---------------------------------------------------------------- utils
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
let toastT;
function toast(text, err = false) {
  const t = $('#toast');
  t.textContent = text;
  t.classList.toggle('err', err);
  t.classList.add('show');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('show'), 2600);
}
function setMsg(el, text, err = false) {
  el.textContent = text;
  el.classList.toggle('err', err);
}
function fail(el, error) {
  console.error(error);
  const text = 'Erro: ' + (error?.message || error);
  if (el) setMsg(el, text, true);
  toast(text, true);
}
function slug(name) {
  const dot = name.lastIndexOf('.');
  const base = (dot > 0 ? name.slice(0, dot) : name).normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'arquivo';
  const ext = dot > 0 ? name.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, '') : '';
  return ext ? `${base}.${ext}` : base;
}
async function upload(file, folder) {
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${slug(file.name)}`;
  const { error } = await sb.storage.from(BUCKET).upload(path, file, { cacheControl: '31536000', upsert: false, contentType: file.type || undefined });
  if (error) throw error;
  return sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}
const isVideoUrl = (u) => /\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i.test(u);
function busy(btn, on) { btn?.classList.toggle('is-loading', on); }

// ---------------------------------------------------------------- auth
async function boot() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { setAuthMode(convite ? 'signup' : 'login'); return show('view-login'); }

  let tinhaConvite = false;
  if (convite) {
    tinhaConvite = true;
    await sb.rpc('aceitar_convite', { p_codigo: convite.codigo });
    sessionStorage.removeItem('convite');
    convite = null;
  }

  const { data: ok, error } = await sb.rpc('is_admin');
  if (error || !ok) {
    await sb.auth.signOut();
    setAuthMode('login');
    show('view-login');
    setMsg($('#login-msg'), error ? 'Erro ao verificar permissão: ' + error.message
      : tinhaConvite ? 'Convite inválido ou expirado. Peça um novo link.'
      : 'Este usuário não tem permissão de administrador.', true);
    return;
  }
  const email = session.user.email || '';
  $('#user-email').textContent = email;
  $('#user-avatar').textContent = email.charAt(0);
  show('view-app');
  loadProjetos();
  loadContato();
  loadMensagens();
  loadEquipe();
  if (tinhaConvite) toast('Bem-vindo à equipe!');
}

let authMode = 'login';
function setAuthMode(mode) {
  authMode = mode;
  const signup = mode === 'signup';
  $('#auth-title').textContent = signup ? 'Criar sua conta' : 'Entrar no painel';
  $('#auth-sub').textContent = signup ? 'Defina uma senha para acessar o painel.' : 'Gerencie o conteúdo do site.';
  $('#auth-submit').textContent = signup ? 'Criar conta' : 'Entrar';
  $('#field-pass2').classList.toggle('hidden', !signup);
  $('#login-pass').autocomplete = signup ? 'new-password' : 'current-password';
  $('#invite-note').classList.toggle('hidden', !convite);
  const email = $('#login-email');
  if (convite?.email) { email.value = convite.email; email.readOnly = true; } else { email.readOnly = false; }
  const sw = $('#auth-switch');
  sw.classList.toggle('hidden', !convite);
  sw.innerHTML = signup
    ? 'Já tem conta? <button type="button" class="link" data-mode="login">Entrar</button>'
    : 'Primeiro acesso? <button type="button" class="link" data-mode="signup">Criar conta</button>';
  setMsg($('#login-msg'), '');
}
$('#auth-switch').addEventListener('click', (e) => {
  const b = e.target.closest('[data-mode]');
  if (b) setAuthMode(b.dataset.mode);
});

$('#login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const email = String(f.get('email') || '').trim();
  const password = String(f.get('password') || '');
  const msg = $('#login-msg');
  const btn = $('#auth-submit');
  if (!email || !password) return setMsg(msg, 'Preencha e-mail e senha.', true);

  if (authMode === 'signup') {
    if (password.length < 8) return setMsg(msg, 'Use uma senha com pelo menos 8 caracteres.', true);
    if (password !== f.get('password2')) return setMsg(msg, 'As senhas não conferem.', true);
    busy(btn, true);
    setMsg(msg, '');
    const { data, error } = await sb.auth.signUp({ email, password, options: { data: { convite: convite?.codigo || '' } } });
    busy(btn, false);
    if (error) {
      if (/registered|already/i.test(error.message)) {
        setAuthMode('login');
        return setMsg(msg, 'Este e-mail já tem conta. Entre com sua senha para aceitar o convite.', true);
      }
      return setMsg(msg, error.message, true);
    }
    if (!data.session) return setMsg(msg, 'Conta criada. Confirme pelo e-mail que enviamos e depois entre aqui.');
    return boot();
  }

  busy(btn, true);
  setMsg(msg, '');
  const { error } = await sb.auth.signInWithPassword({ email, password });
  busy(btn, false);
  if (error) return setMsg(msg, 'E-mail ou senha inválidos.', true);
  boot();
});

$('#logout').addEventListener('click', async () => {
  await sb.auth.signOut();
  location.reload();
});

// ---------------------------------------------------------------- navegação
function openTab(name) {
  const navName = name === 'editor' ? 'projetos' : name;
  $$('.nav-item[data-tab]').forEach((x) => x.classList.toggle('active', x.dataset.tab === navName));
  $$('.tab').forEach((t) => t.classList.toggle('hidden', t.id !== 'tab-' + name));
  if (name === 'mensagens') loadMensagens();
  if (name === 'equipe') loadEquipe();
  if (name === 'visual') queueMicrotask(() => { if (!visCarregado) loadVisual(); });   // espera o código do editor carregar
  if (name !== 'editor') history.replaceState(null, '', '#' + name);
  window.scrollTo({ top: 0 });
}
$$('.nav-item[data-tab]').forEach((b) => b.addEventListener('click', () => openTab(b.dataset.tab)));
const initial = location.hash.slice(1);
if (['projetos', 'visual', 'contato', 'equipe', 'mensagens'].includes(initial)) openTab(initial);

// ---------------------------------------------------------------- projetos
let projetos = [];

function thumb(url, cls = '') {
  if (!url) return `<div class="thumb-vazia ${cls}">${I.image}</div>`;
  return isVideoUrl(url)
    ? `<video class="${cls}" src="${esc(url)}#t=0.5" muted preload="metadata" playsinline></video>`
    : `<img class="${cls}" src="${esc(url)}" alt="" loading="lazy">`;
}
function slugTitulo(t) {
  return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
}

async function loadProjetos() {
  const { data, error } = await sb.from('projetos').select('*').order('ordem').order('id');
  if (error) {
    $('#proj-list').innerHTML = `<div class="empty">${I.x}<strong>Não foi possível carregar os projetos</strong>${esc(error.message)}</div>`;
    return;
  }
  projetos = data;
  renderProjetos();
}

function renderProjetos() {
  $('#count-projetos').textContent = projetos.length || '';
  const list = $('#proj-list');
  if (!projetos.length) {
    list.innerHTML = `<div class="empty">${I.image}<strong>Nenhum projeto ainda</strong>Clique em "Novo projeto" para começar.</div>`;
  } else {
    list.innerHTML = projetos.map((p, i) => `
      <article class="p-card ${p.ativo ? '' : 'off'}" data-id="${p.id}">
        <button type="button" class="p-thumb ${p.formato}" data-act="edit" aria-label="Editar ${esc(p.titulo)}">
          ${thumb(p.capa_url)}
          <span class="m-pos">${i + 1}</span>
          ${p.ativo ? '' : '<span class="m-hidden">Oculto</span>'}
        </button>
        <div class="p-body">
          <div class="p-info">
            <strong>${esc(p.titulo)}</strong>
            <span class="muted small">${p.formato === 'banner' ? 'Banner' : 'Quadrado'} · ${(p.midias || []).length} ${(p.midias || []).length === 1 ? 'imagem' : 'imagens'} na página</span>
          </div>
          <div class="m-actions">
            <button class="icon-btn estrela ${p.na_hero ? 'on' : ''}" data-act="hero" aria-pressed="${p.na_hero}" title="${p.na_hero ? 'Tirar do slide do topo' : 'Colocar no slide do topo'}" aria-label="${p.na_hero ? 'Tirar do slide do topo' : 'Colocar no slide do topo'}">${I.star}</button>
            <button class="icon-btn" data-act="up" ${i === 0 ? 'disabled' : ''} title="Mover para cima" aria-label="Mover para cima">${I.up}</button>
            <button class="icon-btn" data-act="down" ${i === projetos.length - 1 ? 'disabled' : ''} title="Mover para baixo" aria-label="Mover para baixo">${I.down}</button>
            <button class="icon-btn" data-act="toggle" title="${p.ativo ? 'Ocultar do site' : 'Mostrar no site'}" aria-label="${p.ativo ? 'Ocultar do site' : 'Mostrar no site'}">${p.ativo ? I.eye : I.eyeOff}</button>
            <button class="icon-btn" data-act="edit" title="Editar" aria-label="Editar">${I.edit}</button>
          </div>
        </div>
      </article>`).join('');
  }
  renderHeroLista();
}

function heroItens() {
  return projetos.filter((p) => p.na_hero).sort((a, b) => a.hero_ordem - b.hero_ordem || a.ordem - b.ordem);
}

function renderHeroLista() {
  const itens = heroItens();
  const box = $('#hero-lista');
  if (!itens.length) {
    box.innerHTML = `<p class="hero-vazio muted">Nenhum projeto no slide. O site mostra o primeiro projeto da lista. Clique na ${I.star} de um projeto para incluir.</p>`;
    return;
  }
  box.innerHTML = itens.map((p, i) => `
    <div class="h-item ${p.ativo ? '' : 'off'}" data-id="${p.id}">
      <span class="h-pos">${i + 1}</span>
      <div class="h-thumb">${thumb(p.hero_url || p.capa_url)}</div>
      <div class="h-info"><strong>${esc(p.titulo)}</strong>${p.ativo ? '' : '<span class="muted small">oculto no site, não aparece</span>'}${p.hero_url ? '' : '<span class="muted small">usando a capa</span>'}</div>
      <button class="icon-btn" data-hact="up" ${i === 0 ? 'disabled' : ''} aria-label="Subir no slide">${I.up}</button>
      <button class="icon-btn" data-hact="down" ${i === itens.length - 1 ? 'disabled' : ''} aria-label="Descer no slide">${I.down}</button>
      <button class="icon-btn" data-hact="out" title="Tirar do slide" aria-label="Tirar do slide">${I.x}</button>
    </div>`).join('');
}

async function salvarOrdemProjetos() {
  const mud = projetos.map((p, i) => ({ p, ordem: i + 1 })).filter(({ p, ordem }) => p.ordem !== ordem);
  for (const { p, ordem } of mud) {
    const { error } = await sb.from('projetos').update({ ordem }).eq('id', p.id);
    if (error) throw error;
    p.ordem = ordem;
  }
}
async function salvarOrdemHero(itens) {
  for (const [i, p] of itens.entries()) {
    if (p.hero_ordem === i + 1) continue;
    const { error } = await sb.from('projetos').update({ hero_ordem: i + 1 }).eq('id', p.id);
    if (error) throw error;
    p.hero_ordem = i + 1;
  }
}
async function definirHero(p, on) {
  const hero_ordem = on ? heroItens().reduce((mx, x) => Math.max(mx, x.hero_ordem), 0) + 1 : 0;
  const { error } = await sb.from('projetos').update({ na_hero: on, hero_ordem }).eq('id', p.id);
  if (error) throw error;
  p.na_hero = on; p.hero_ordem = hero_ordem;
}

$('#proj-list').addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-act]');
  if (!btn) return;
  const id = Number(btn.closest('.p-card').dataset.id);
  const i = projetos.findIndex((p) => p.id === id);
  const p = projetos[i];
  try {
    if (btn.dataset.act === 'edit') return abrirEditor(p);
    if (btn.dataset.act === 'up' || btn.dataset.act === 'down') {
      const j = btn.dataset.act === 'up' ? i - 1 : i + 1;
      [projetos[i], projetos[j]] = [projetos[j], projetos[i]];
      renderProjetos();
      await salvarOrdemProjetos();
      toast('Ordem atualizada');
    } else if (btn.dataset.act === 'toggle') {
      const { error } = await sb.from('projetos').update({ ativo: !p.ativo }).eq('id', id);
      if (error) throw error;
      p.ativo = !p.ativo;
      renderProjetos();
      toast(p.ativo ? 'Projeto visível no site' : 'Projeto oculto do site');
    } else if (btn.dataset.act === 'hero') {
      await definirHero(p, !p.na_hero);
      await salvarOrdemHero(heroItens());
      renderProjetos();
      toast(p.na_hero ? 'Incluído no slide do topo' : 'Retirado do slide do topo');
    }
  } catch (err) { fail($('#proj-msg'), err); loadProjetos(); }
});

$('#hero-lista').addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-hact]');
  if (!btn) return;
  const itens = heroItens();
  const i = itens.findIndex((p) => p.id === Number(btn.closest('.h-item').dataset.id));
  try {
    if (btn.dataset.hact === 'out') {
      await definirHero(itens[i], false);
      itens.splice(i, 1);
      toast('Retirado do slide do topo');
    } else {
      const j = btn.dataset.hact === 'up' ? i - 1 : i + 1;
      [itens[i], itens[j]] = [itens[j], itens[i]];
      toast('Ordem do slide atualizada');
    }
    await salvarOrdemHero(itens);
    renderProjetos();
  } catch (err) { fail($('#proj-msg'), err); loadProjetos(); }
});

// ---------------------------------------------------------------- editor de projeto
const formP = $('#form-projeto');
let editando = null;      // projeto sendo editado (null = novo)
let edMidias = [];        // lista de URLs da página do projeto
let slugManual = false;
let edSujo = false;

function marcarSujo(on = true) {
  edSujo = on;
  $('#ed-savebar').classList.toggle('dirty', on);
  $('#ed-msg').textContent = on ? 'Alterações não salvas' : '';
}

function arquivoSet(campo, url) {
  const box = $(`.arquivo[data-campo="${campo}"]`, formP);
  box.dataset.url = url || '';
  box.querySelector('.arquivo-url').value = /^https?:/i.test(url || '') ? url : '';
  box.querySelector('.arquivo-prev').innerHTML = url
    ? (isVideoUrl(url) ? `<video src="${esc(url)}" muted loop autoplay playsinline></video>` : `<img src="${esc(url)}" alt="">`)
    : `<div class="thumb-vazia">${I.image}<span>${campo === 'hero_url' ? 'Usando a capa' : 'Sem capa: usa a 1ª imagem da página'}</span></div>`;
}
const arquivoGet = (campo) => $(`.arquivo[data-campo="${campo}"]`, formP).dataset.url || '';

function renderEdMidias() {
  const box = $('#ed-midias');
  if (!edMidias.length) {
    box.innerHTML = `<div class="empty small">${I.image}<strong>Nenhuma imagem na página</strong>Sem imagens, a página do projeto mostra só a capa.</div>`;
    return;
  }
  box.innerHTML = edMidias.map((u, i) => `
    <div class="pilha-item" data-i="${i}">
      <span class="m-pos">${i + 1}</span>
      <div class="pilha-thumb">${thumb(u)}</div>
      <span class="pilha-tipo muted small">${isVideoUrl(u) ? 'Vídeo' : 'Imagem'}</span>
      <span class="spacer"></span>
      <button type="button" class="icon-btn" data-mact="up" ${i === 0 ? 'disabled' : ''} aria-label="Mover para cima">${I.up}</button>
      <button type="button" class="icon-btn" data-mact="down" ${i === edMidias.length - 1 ? 'disabled' : ''} aria-label="Mover para baixo">${I.down}</button>
      <button type="button" class="icon-btn danger" data-mact="del" aria-label="Remover da página">${I.trash}</button>
    </div>`).join('');
}

function atualizarHeroCampo() {
  $('#ed-hero-campo').classList.toggle('apagado', !formP.elements.na_hero.checked);
}

function abrirEditor(p = null) {
  editando = p;
  slugManual = !!p;
  formP.reset();
  formP.elements.titulo.value = p?.titulo || '';
  formP.elements.slug.value = p?.slug || '';
  formP.elements.formato.value = p?.formato || 'quadrado';
  formP.elements.ativo.checked = p ? p.ativo : true;
  formP.elements.na_hero.checked = !!p?.na_hero;
  arquivoSet('capa_url', p?.capa_url || '');
  arquivoSet('hero_url', p?.hero_url || '');
  edMidias = [...(p?.midias || [])];
  renderEdMidias();
  atualizarHeroCampo();
  $('#ed-titulo-pag').textContent = p ? p.titulo : 'Novo projeto';
  $('#ed-excluir').classList.toggle('hidden', !p);
  marcarSujo(false);
  openTab('editor');
  if (!p) formP.elements.titulo.focus();
}

function fecharEditor() {
  if (edSujo && !confirm('Sair sem salvar as alterações deste projeto?')) return;
  marcarSujo(false);
  openTab('projetos');
}

$('#proj-novo').addEventListener('click', () => abrirEditor(null));
$('#ed-voltar').addEventListener('click', fecharEditor);
$('#ed-cancelar').addEventListener('click', fecharEditor);
window.addEventListener('beforeunload', (e) => { if (edSujo) { e.preventDefault(); e.returnValue = ''; } });

formP.addEventListener('input', (e) => {
  marcarSujo();
  if (e.target.name === 'titulo' && !slugManual) formP.elements.slug.value = slugTitulo(e.target.value);
  if (e.target.name === 'slug') slugManual = true;
  if (e.target.name === 'na_hero') atualizarHeroCampo();
});
formP.elements.slug.addEventListener('blur', (e) => { e.target.value = slugTitulo(e.target.value); });

// Capa e imagem do slide: envio de arquivo ou link
$$('.arquivo', formP).forEach((box) => {
  const campo = box.dataset.campo;
  box.querySelector('input[type=file]').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (!/^(image|video)\//.test(file.type)) return toast('Envie uma imagem ou um vídeo', true);
    $('#ed-msg').textContent = 'Enviando arquivo…';
    box.classList.add('enviando');
    try {
      arquivoSet(campo, await upload(file, 'projetos'));
      marcarSujo();
    } catch (err) { fail(null, err); }
    box.classList.remove('enviando');
  });
  box.querySelector('.arquivo-url').addEventListener('change', (e) => {
    const u = e.target.value.trim();
    if (u && !/^https?:\/\//i.test(u)) return toast('Cole um link começando com https://', true);
    arquivoSet(campo, u);
    marcarSujo();
  });
  box.querySelector('.arquivo-limpar')?.addEventListener('click', () => { arquivoSet(campo, ''); marcarSujo(); });
});

// Imagens da página do projeto
async function edEnviar(files) {
  files = files.filter((f) => /^(image|video)\//.test(f.type));
  if (!files.length) return toast('Envie apenas imagens ou vídeos', true);
  const bar = $('#ed-progress');
  const fill = bar.firstElementChild;
  bar.classList.remove('hidden');
  try {
    for (const [n, file] of files.entries()) {
      fill.style.width = `${(n / files.length) * 100}%`;
      $('#ed-msg').textContent = `Enviando ${n + 1} de ${files.length} · ${file.name}`;
      edMidias.push(await upload(file, 'projetos'));
      renderEdMidias();
    }
    fill.style.width = '100%';
    marcarSujo();
    toast(files.length > 1 ? `${files.length} arquivos adicionados` : 'Arquivo adicionado');
  } catch (err) { fail(null, err); }
  setTimeout(() => { bar.classList.add('hidden'); fill.style.width = '0'; }, 500);
}
const edDz = $('#ed-dropzone');
$('#ed-pick').addEventListener('click', () => $('#ed-upload').click());
$('#ed-upload').addEventListener('change', (e) => { edEnviar([...e.target.files]); e.target.value = ''; });
['dragenter', 'dragover'].forEach((ev) => edDz.addEventListener(ev, (e) => { e.preventDefault(); edDz.classList.add('over'); }));
['dragleave', 'drop'].forEach((ev) => edDz.addEventListener(ev, (e) => { e.preventDefault(); edDz.classList.remove('over'); }));
edDz.addEventListener('drop', (e) => edEnviar([...(e.dataTransfer?.files || [])]));

function edAddUrl() {
  const input = $('#ed-url');
  const u = input.value.trim();
  if (!/^https?:\/\//i.test(u)) return toast('Cole um link começando com https://', true);
  edMidias.push(u);
  input.value = '';
  renderEdMidias();
  marcarSujo();
}
$('#ed-url-add').addEventListener('click', edAddUrl);
$('#ed-url').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); edAddUrl(); } });

$('#ed-midias').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-mact]');
  if (!btn) return;
  const i = Number(btn.closest('.pilha-item').dataset.i);
  if (btn.dataset.mact === 'del') edMidias.splice(i, 1);
  else {
    const j = btn.dataset.mact === 'up' ? i - 1 : i + 1;
    [edMidias[i], edMidias[j]] = [edMidias[j], edMidias[i]];
  }
  renderEdMidias();
  marcarSujo();
});

formP.addEventListener('submit', async (e) => {
  e.preventDefault();
  const titulo = formP.elements.titulo.value.trim();
  const slugV = slugTitulo(formP.elements.slug.value || titulo);
  if (!titulo) { formP.elements.titulo.focus(); return toast('Dê um nome ao projeto', true); }
  if (!slugV) { formP.elements.slug.focus(); return toast('Preencha o endereço do projeto', true); }
  if (projetos.some((p) => p.slug === slugV && p.id !== editando?.id)) {
    formP.elements.slug.focus();
    return toast('Já existe um projeto com esse endereço. Escolha outro.', true);
  }
  const capa = arquivoGet('capa_url') || edMidias[0] || '';
  if (!capa) return toast('Adicione uma capa ou pelo menos uma imagem na página', true);

  const naHero = formP.elements.na_hero.checked;
  const row = {
    titulo, slug: slugV,
    formato: formP.elements.formato.value,
    ativo: formP.elements.ativo.checked,
    capa_url: capa,
    hero_url: arquivoGet('hero_url'),
    midias: edMidias,
    na_hero: naHero
  };
  if (naHero && !editando?.na_hero) row.hero_ordem = heroItens().reduce((mx, x) => Math.max(mx, x.hero_ordem), 0) + 1;
  if (!naHero) row.hero_ordem = 0;
  if (!editando) row.ordem = projetos.reduce((mx, p) => Math.max(mx, p.ordem), 0) + 1;

  const btn = $('#ed-salvar');
  busy(btn, true);
  $('#ed-msg').textContent = 'Salvando…';
  const q = editando
    ? sb.from('projetos').update(row).eq('id', editando.id).select().single()
    : sb.from('projetos').insert(row).select().single();
  const { error } = await q;
  busy(btn, false);
  if (error) { $('#ed-savebar').classList.add('err'); return fail(null, error); }
  $('#ed-savebar').classList.remove('err');
  marcarSujo(false);
  toast(editando ? 'Projeto salvo' : 'Projeto criado');
  await loadProjetos();
  openTab('projetos');
});

$('#ed-excluir').addEventListener('click', async () => {
  if (!editando) return;
  if (!confirm(`Excluir o projeto "${editando.titulo}" do site? Isso não pode ser desfeito.\n\nSe quiser só tirar do ar por um tempo, use "Visível no site".`)) return;
  const { error } = await sb.from('projetos').delete().eq('id', editando.id);
  if (error) return fail(null, error);
  marcarSujo(false);
  toast('Projeto excluído');
  await loadProjetos();
  await salvarOrdemProjetos().catch(() => {});
  openTab('projetos');
});

// ---------------------------------------------------------------- contato
const formCt = $('#form-contato');
async function loadContato() {
  const { data, error } = await sb.from('site_novo').select('*').eq('id', 1).maybeSingle();
  if (error) return fail($('#ct-msg'), error);
  ['email', 'whatsapp', 'instagram', 'linkedin'].forEach((k) => { formCt.elements[k].value = data?.[k] || ''; });
  $('#ct-savebar').classList.remove('dirty');
  $('#ct-msg').textContent = 'Tudo salvo';
}
formCt.addEventListener('input', () => { $('#ct-savebar').classList.add('dirty'); $('#ct-msg').textContent = 'Alterações não salvas'; });
formCt.addEventListener('submit', async (e) => {
  e.preventDefault();
  const row = { id: 1 };
  ['email', 'whatsapp', 'instagram', 'linkedin'].forEach((k) => { row[k] = formCt.elements[k].value.trim(); });
  row.whatsapp = row.whatsapp.replace(/\D/g, '');
  for (const k of ['instagram', 'linkedin']) {
    if (row[k] && !/^https?:\/\//i.test(row[k])) row[k] = 'https://' + row[k].replace(/^\/+/, '');
  }
  const btn = $('#ct-salvar');
  busy(btn, true);
  const { error } = await sb.from('site_novo').upsert(row);
  busy(btn, false);
  if (error) return fail($('#ct-msg'), error);
  toast('Contato salvo');
  loadContato();
});


// ---------------------------------------------------------------- editor visual
const CORES_MARCA = [
  { var: '--roxo', nome: 'Roxo', uso: 'Textos, botões e cortina da abertura', padrao: '#3D104B' },
  { var: '--lima', nome: 'Verde-limão', uso: 'Fundo do contato e do Sobre', padrao: '#F3FFC0' },
  { var: '--lavanda', nome: 'Lavanda', uso: 'Fundo de Serviços na página inicial', padrao: '#F6D7FF' },
  { var: '--lima-abertura', nome: 'Verde da abertura', uso: 'Segunda cortina da abertura', padrao: '#EBFFAA' }
];
const AMOSTRAS = ['#3D104B', '#EBFFAA', '#F607FF', '#F3FFC0', '#F6D7FF', '#FFFFFF'];
const FONTES_OPCOES = [
  ['jakarta', 'Plus Jakarta Sans (atual)', "'Jakarta', sans-serif"],
  ['dmsans', 'DM Sans', "'DM Sans', sans-serif"],
  ['grotesk', 'Space Grotesk', "'Space Grotesk', sans-serif"],
  ['fraunces', 'Fraunces (serifada)', "'Fraunces', serif"]
];
const IMGS_PADRAO = { logo: '/assets/oliva/logo-oliva.png', logo_branca: '/assets/oliva/logo-oliva-branca.png' };

let visSalvos = {};      // o que está no banco
let visPend = {};        // alterações ainda não salvas
let visTema = {};        // tema em edição (objeto)
let visCarregado = false;
const frame = $('#vis-frame');
let visPagina = '/';

function temaDe(blocos) {
  try { return JSON.parse(blocos.tema || '{}') || {}; } catch { return {}; }
}
const visValor = (k) => (k in visPend ? visPend[k] : visSalvos[k]);

function visMarcar() {
  const n = Object.keys(visPend).length;
  $('#vis-status').textContent = n ? (n === 1 ? '1 alteração não salva' : `${n} alterações não salvas`) : 'Tudo salvo';
  $('#vis-status').classList.toggle('sujo', !!n);
  $('#vis-salvar').disabled = !n;
  $('#vis-descartar').disabled = !n;
}

function enviarFrame(msg) {
  frame.contentWindow?.postMessage({ oliva: true, ...msg }, location.origin);
}

// contraste WCAG entre duas cores hex
function luminancia(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contraste(a, b) {
  const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

function corAtual(v) {
  const c = CORES_MARCA.find((x) => x.var === v);
  return (visTema[v] || c.padrao).toUpperCase();
}

function renderCores() {
  $('#vis-cores').innerHTML = CORES_MARCA.map((c) => `
    <div class="vis-cor" data-var="${c.var}">
      <label class="vis-cor-amostra" style="--cor:${corAtual(c.var)}">
        <input type="color" value="${corAtual(c.var).toLowerCase()}" aria-label="${c.nome}">
      </label>
      <div class="vis-cor-info"><strong>${c.nome}</strong><span class="muted small">${c.uso}</span></div>
      <input class="vis-cor-hex" value="${corAtual(c.var)}" maxlength="7" aria-label="Código da cor ${c.nome}" spellcheck="false">
      <div class="vis-amostras">${AMOSTRAS.map((h) => `<button type="button" style="--cor:${h}" data-hex="${h}" title="${h}" aria-label="Usar ${h}"></button>`).join('')}</div>
    </div>`).join('');
  verificarContraste();
}

function verificarContraste() {
  const roxo = corAtual('--roxo');
  const ruins = ['--lima', '--lavanda'].filter((v) => contraste(roxo, corAtual(v)) < 4.5)
    .map((v) => CORES_MARCA.find((c) => c.var === v).nome.toLowerCase());
  const aviso = $('#vis-contraste');
  aviso.classList.toggle('hidden', !ruins.length);
  aviso.textContent = ruins.length ? `Atenção: o texto roxo fica difícil de ler sobre o ${ruins.join(' e o ')}. Escolha um roxo mais escuro ou um fundo mais claro.` : '';
}

function temaMudou() {
  const limpo = {};
  CORES_MARCA.forEach((c) => { if (visTema[c.var] && visTema[c.var].toUpperCase() !== c.padrao) limpo[c.var] = visTema[c.var].toUpperCase(); });
  if (visTema.fonteTitulo && visTema.fonteTitulo !== 'jakarta') limpo.fonteTitulo = visTema.fonteTitulo;
  if (visTema.fonteTexto && visTema.fonteTexto !== 'jakarta') limpo.fonteTexto = visTema.fonteTexto;
  const json = Object.keys(limpo).length ? JSON.stringify(limpo) : '';
  if (json === (visSalvos.tema || '')) delete visPend.tema; else visPend.tema = json;
  enviarFrame({ tipo: 'tema', tema: json });
  verificarContraste();
  visMarcar();
}

function setCor(v, hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return;
  visTema[v] = hex.toUpperCase();
  const box = $(`.vis-cor[data-var="${v}"]`);
  box.querySelector('.vis-cor-amostra').style.setProperty('--cor', hex);
  box.querySelector('input[type=color]').value = hex.toLowerCase();
  box.querySelector('.vis-cor-hex').value = hex.toUpperCase();
  temaMudou();
}

$('#vis-cores').addEventListener('input', (e) => {
  const box = e.target.closest('.vis-cor');
  if (!box) return;
  if (e.target.type === 'color') setCor(box.dataset.var, e.target.value);
  if (e.target.classList.contains('vis-cor-hex')) {
    let v = e.target.value.trim();
    if (!v.startsWith('#')) v = '#' + v;
    if (/^#[0-9a-f]{6}$/i.test(v)) setCor(box.dataset.var, v);
  }
});
$('#vis-cores').addEventListener('click', (e) => {
  const b = e.target.closest('[data-hex]');
  if (b) setCor(b.closest('.vis-cor').dataset.var, b.dataset.hex);
});
$('#vis-cores-reset').addEventListener('click', () => {
  CORES_MARCA.forEach((c) => { delete visTema[c.var]; });
  renderCores();
  temaMudou();
});

function renderFontes() {
  ['titulo', 'texto'].forEach((q) => {
    const sel = $(`#vis-fonte-${q}`);
    const atual = visTema[q === 'titulo' ? 'fonteTitulo' : 'fonteTexto'] || 'jakarta';
    sel.innerHTML = FONTES_OPCOES.map(([id, nome, css]) => `<option value="${id}" style="font-family:${css}" ${id === atual ? 'selected' : ''}>${nome}</option>`).join('');
  });
}
['titulo', 'texto'].forEach((q) => $(`#vis-fonte-${q}`).addEventListener('change', (e) => {
  visTema[q === 'titulo' ? 'fonteTitulo' : 'fonteTexto'] = e.target.value;
  temaMudou();
}));

function renderImgs() {
  $$('.vis-img').forEach((box) => {
    box.querySelector('img').src = visValor(box.dataset.chave) || IMGS_PADRAO[box.dataset.chave];
  });
}
async function trocarImagem(chave, file) {
  if (!file) return;
  if (!/^image\//.test(file.type)) return toast('Envie uma imagem (PNG, JPG, SVG ou WebP)', true);
  const box = $(`.vis-img[data-chave="${chave}"]`);
  box.classList.add('enviando');
  $('#vis-status').textContent = 'Enviando imagem…';
  try {
    const url = await upload(file, 'site');
    visPend[chave] = url;
    enviarFrame({ tipo: 'img', chave, url });
    renderImgs();
  } catch (err) { fail(null, err); }
  box.classList.remove('enviando');
  visMarcar();
}
$$('.vis-img input[type=file]').forEach((inp) => inp.addEventListener('change', (e) => {
  trocarImagem(e.target.closest('.vis-img').dataset.chave, e.target.files[0]);
  e.target.value = '';
}));

// Mensagens vindas da prévia
window.addEventListener('message', (e) => {
  if (e.origin !== location.origin || e.source !== frame.contentWindow || !e.data?.oliva) return;
  const m = e.data;
  if (m.tipo === 'pronto') {
    // reaplica as alterações não salvas ao trocar de página
    const textos = {};
    Object.keys(visPend).forEach((k) => { if (k !== 'tema') textos[k] = visPend[k]; });
    enviarFrame({ tipo: 'blocos', blocos: { ...textos, ...('tema' in visPend ? { tema: visPend.tema } : {}) } });
    $('#vis-palco').classList.remove('carregando');
  }
  if (m.tipo === 'texto' && typeof m.valor === 'string' && /^[a-z0-9_.]{1,60}$/.test(m.chave)) {
    if (m.valor === (visSalvos[m.chave] ?? null)) delete visPend[m.chave]; else visPend[m.chave] = m.valor;
    visMarcar();
  }
  if (m.tipo === 'pedir-img' && IMGS_PADRAO[m.chave]) {
    $(`.vis-img[data-chave="${m.chave}"] input[type=file]`).click();
  }
});

function abrirPagina(pag) {
  visPagina = pag;
  $$('[data-pag]').forEach((b) => b.classList.toggle('active', b.dataset.pag === pag));
  $('#vis-palco').classList.add('carregando');
  frame.src = pag + '?editar=1';
}
$$('[data-pag]').forEach((b) => b.addEventListener('click', () => abrirPagina(b.dataset.pag)));
$$('[data-tela]').forEach((b) => b.addEventListener('click', () => {
  $$('[data-tela]').forEach((x) => x.classList.toggle('active', x === b));
  $('#vis-palco').classList.toggle('celular', b.dataset.tela === 'celular');
}));

async function loadVisual() {
  const { data, error } = await sb.from('site_blocos').select('chave, valor');
  if (error) {
    $('#vis-status').textContent = 'Não foi possível carregar';
    return fail(null, error);
  }
  visSalvos = Object.fromEntries(data.map((r) => [r.chave, r.valor]));
  visPend = {};
  visTema = temaDe(visSalvos);
  renderCores(); renderFontes(); renderImgs(); visMarcar();
  abrirPagina(visPagina);
  visCarregado = true;
}

$('#vis-descartar').addEventListener('click', () => {
  if (!confirm('Descartar as alterações que ainda não foram salvas?')) return;
  visPend = {};
  visTema = temaDe(visSalvos);
  renderCores(); renderFontes(); renderImgs(); visMarcar();
  abrirPagina(visPagina);
});

$('#vis-salvar').addEventListener('click', async () => {
  const btn = $('#vis-salvar');
  const linhas = Object.entries(visPend);
  if (!linhas.length) return;
  busy(btn, true);
  $('#vis-status').textContent = 'Salvando…';
  const { error } = await sb.from('site_blocos').upsert(linhas.map(([chave, valor]) => ({ chave, valor: valor ?? '' })));
  busy(btn, false);
  if (error) { visMarcar(); return fail(null, error); }
  linhas.forEach(([k, v]) => { visSalvos[k] = v; });
  visPend = {};
  visMarcar();
  toast('Site atualizado. Já está no ar.');
});

$('#vis-restaurar').addEventListener('click', async () => {
  if (!confirm('Voltar todos os textos, o logo, as cores e as fontes para o original do site?\n\nOs projetos e os contatos não mudam. Isso não pode ser desfeito.')) return;
  const { error } = await sb.from('site_blocos').delete().neq('chave', '');
  if (error) return fail(null, error);
  toast('Textos e visual originais restaurados');
  loadVisual();
});

window.addEventListener('beforeunload', (e) => {
  if (Object.keys(visPend).length) { e.preventDefault(); e.returnValue = ''; }
});

// ---------------------------------------------------------------- mensagens
const fmtDia = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' });
const fmtHora = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' });
const fmtFull = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeStyle: 'short' });
function quando(d) {
  const now = new Date();
  return d.toDateString() === now.toDateString() ? fmtHora.format(d) : fmtDia.format(d).replace('.', '');
}

async function updateBadge() {
  const { count } = await sb.from('mensagens').select('id', { count: 'exact', head: true }).eq('lida', false);
  const badge = $('#badge');
  badge.textContent = count || '';
  badge.classList.toggle('hidden', !count);
}

async function loadMensagens() {
  let query = sb.from('mensagens').select('*').order('created_at', { ascending: false }).limit(200);
  if ($('#only-unread').checked) query = query.eq('lida', false);
  const { data, error } = await query;
  const list = $('#msgs-list');
  updateBadge();
  if (error) { list.innerHTML = `<div class="empty">${I.x}<strong>Não foi possível carregar</strong>${esc(error.message)}</div>`; return; }

  if (!data.length) {
    list.innerHTML = `<div class="empty">${I.inbox}<strong>${$('#only-unread').checked ? 'Nenhuma mensagem não lida' : 'Nenhuma mensagem ainda'}</strong>Os contatos enviados pelo site aparecem aqui.</div>`;
    return;
  }
  list.innerHTML = data.map((m) => {
    const d = new Date(m.created_at);
    return `
    <div class="msg ${m.lida ? '' : 'unread'}" data-id="${m.id}">
      <div class="msg-row" tabindex="0" role="button" aria-expanded="false">
        <span class="dot"></span>
        <span class="msg-from">${esc(m.nome)}</span>
        <span class="msg-preview">${esc(m.mensagem)}</span>
        <span class="msg-date" title="${esc(fmtFull.format(d))}">${quando(d)}</span>
      </div>
      <div class="msg-detail">
        <div class="msg-meta">
          <a href="mailto:${esc(m.email)}">${esc(m.email)}</a>
          ${m.telefone ? `<span>${esc(m.telefone)}</span>` : ''}
          <span>${esc(fmtFull.format(d))}</span>
        </div>
        <div class="msg-text">${esc(m.mensagem)}</div>
        <div class="msg-actions">
          <a class="btn btn-primary" href="mailto:${esc(m.email)}?subject=${encodeURIComponent('Re: contato pelo site')}">${I.reply}Responder</a>
          <button class="btn btn-secondary" data-act="read">${m.lida ? I.mail + 'Marcar como não lida' : I.check + 'Marcar como lida'}</button>
          <button class="btn btn-ghost" data-act="del">${I.trash}Excluir</button>
        </div>
      </div>
    </div>`;
  }).join('');
}

async function marcarLida(item, lida) {
  const { error } = await sb.from('mensagens').update({ lida }).eq('id', Number(item.dataset.id));
  if (error) return toast('Erro: ' + error.message, true);
  item.classList.toggle('unread', !lida);
  const b = item.querySelector('[data-act=read]');
  if (b) b.innerHTML = lida ? I.mail + 'Marcar como não lida' : I.check + 'Marcar como lida';
  updateBadge();
}

$('#msgs-list').addEventListener('click', async (e) => {
  const row = e.target.closest('.msg-row');
  if (row) {
    const item = row.parentElement;
    const open = item.classList.toggle('open');
    row.setAttribute('aria-expanded', open);
    if (open && item.classList.contains('unread')) marcarLida(item, true);
    return;
  }
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const item = btn.closest('.msg');
  if (btn.dataset.act === 'read') {
    marcarLida(item, item.classList.contains('unread'));
  } else if (btn.dataset.act === 'del') {
    if (!confirm('Excluir esta mensagem? Isso não pode ser desfeito.')) return;
    const { error } = await sb.from('mensagens').delete().eq('id', Number(item.dataset.id));
    if (error) return toast('Erro: ' + error.message, true);
    toast('Mensagem excluída');
    loadMensagens();
  }
});
$('#msgs-list').addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('msg-row')) { e.preventDefault(); e.target.click(); }
});
$$('.segmented button').forEach((b) => b.addEventListener('click', () => {
  $$('.segmented button').forEach((x) => x.classList.toggle('active', x === b));
  $('#only-unread').checked = b.dataset.filter === 'unread';
  loadMensagens();
}));
$('#msgs-reload').addEventListener('click', loadMensagens);

// ---------------------------------------------------------------- equipe
const fmtData = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
const linkConvite = (c) => `${location.origin}/admin/#convite=${c.codigo}&email=${encodeURIComponent(c.email)}`;
const textoConvite = (link) => `Oi! Você foi convidado para o painel do site Oliva. Crie sua senha por este link (vale 7 dias): ${link}`;
let convitesCache = [];

async function loadEquipe() {
  const [eq, cv] = await Promise.all([
    sb.rpc('equipe'),
    sb.from('convites_admin').select('id,email,codigo,expira_em').gt('expira_em', new Date().toISOString()).order('created_at', { ascending: false })
  ]);
  const list = $('#equipe-list');
  if (eq.error) {
    list.innerHTML = `<div class="empty">${esc(eq.error.message)}</div>`;
  } else {
    list.innerHTML = eq.data.map((p) => `
      <div class="person" data-user="${p.user_id}">
        <span class="avatar">${esc(p.email.charAt(0))}</span>
        <div class="person-info">
          <div class="person-email">${esc(p.email)}${p.voce ? '<span class="tag">Você</span>' : ''}</div>
          <div class="person-sub">Desde ${fmtData.format(new Date(p.desde))}${p.ultimo_acesso ? ' · último acesso ' + fmtData.format(new Date(p.ultimo_acesso)) : ''}</div>
        </div>
        ${p.voce ? '' : `<button class="icon-btn danger" data-act="remover" data-email="${esc(p.email)}" title="Remover acesso" aria-label="Remover acesso">${I.trash}</button>`}
      </div>`).join('');
  }

  convitesCache = cv.data || [];
  $('#convites-panel').classList.toggle('hidden', !convitesCache.length);
  $('#convites-list').innerHTML = convitesCache.map((c) => `
    <div class="person" data-convite="${c.id}">
      <span class="avatar pending">${I.mail}</span>
      <div class="person-info">
        <div class="person-email">${esc(c.email)}</div>
        <div class="person-sub">Aguardando · expira em ${fmtData.format(new Date(c.expira_em))}</div>
      </div>
      <button class="icon-btn" data-act="copiar" title="Copiar link" aria-label="Copiar link">${I.copy}</button>
      <button class="icon-btn danger" data-act="cancelar" title="Cancelar convite" aria-label="Cancelar convite">${I.x}</button>
    </div>`).join('');
}

async function copiar(texto) {
  try { await navigator.clipboard.writeText(texto); toast('Link copiado'); }
  catch { toast('Não foi possível copiar. Selecione o link e copie manualmente.', true); }
}

$('#convite-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = $('#convite-email').value.trim().toLowerCase();
  const msg = $('#convite-msg');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return setMsg(msg, 'Informe um e-mail válido.', true);
  const btn = $('#convite-btn');
  busy(btn, true);
  setMsg(msg, '');
  // Um convite por e-mail: gerar de novo substitui o anterior
  await sb.from('convites_admin').delete().eq('email', email);
  const { data, error } = await sb.from('convites_admin').insert({ email }).select('id,email,codigo,expira_em').single();
  busy(btn, false);
  if (error) return fail(msg, error);
  const link = linkConvite(data);
  $('#convite-para').textContent = email;
  $('#convite-link').value = link;
  $('#convite-wa').href = 'https://wa.me/?text=' + encodeURIComponent(textoConvite(link));
  $('#convite-result').classList.remove('hidden');
  $('#convite-email').value = '';
  loadEquipe();
});
$('#convite-copy').addEventListener('click', () => copiar($('#convite-link').value));
$('#convite-link').addEventListener('focus', (e) => e.target.select());

$('#equipe-list').addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-act=remover]');
  if (!btn) return;
  if (!confirm(`Remover o acesso de ${btn.dataset.email} ao painel?`)) return;
  const { error } = await sb.rpc('remover_admin', { p_user: btn.closest('.person').dataset.user });
  if (error) return fail(null, error);
  toast('Acesso removido');
  loadEquipe();
});

$('#convites-list').addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const id = Number(btn.closest('.person').dataset.convite);
  const c = convitesCache.find((x) => x.id === id);
  if (!c) return;
  if (btn.dataset.act === 'copiar') return copiar(linkConvite(c));
  const { error } = await sb.from('convites_admin').delete().eq('id', id);
  if (error) return fail(null, error);
  toast('Convite cancelado');
  loadEquipe();
});

boot();
