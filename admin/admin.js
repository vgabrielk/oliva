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
  mail: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>'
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
  loadConteudo();
  loadMidias();
  loadRedes();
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
  $$('.nav-item[data-tab]').forEach((x) => x.classList.toggle('active', x.dataset.tab === name));
  $$('.tab').forEach((t) => t.classList.toggle('hidden', t.id !== 'tab-' + name));
  if (name === 'mensagens') loadMensagens();
  if (name === 'equipe') loadEquipe();
  history.replaceState(null, '', '#' + name);
  window.scrollTo({ top: 0 });
}
$$('.nav-item[data-tab]').forEach((b) => b.addEventListener('click', () => openTab(b.dataset.tab)));
const initial = location.hash.slice(1);
if (['conteudo', 'midias', 'redes', 'equipe', 'mensagens'].includes(initial)) openTab(initial);

// ---------------------------------------------------------------- conteúdo
const formC = $('#form-conteudo');
const savebar = $('#savebar');
const FIELDS = ['titulo', 'numero', 'servicos', 'bio', 'hero_video_url', 'titulo_rodape', 'data_rodape', 'frase',
  'email', 'whatsapp_numero', 'whatsapp_exibicao', 'endereco', 'designer', 'estudio', 'copyright'];
let conteudoSalvo = {};

function setSaveState(state, text) {
  savebar.classList.toggle('dirty', state === 'dirty');
  savebar.classList.toggle('err', state === 'err');
  $('#conteudo-msg').textContent = text;
}
function fillConteudo(c) {
  FIELDS.forEach((k) => {
    const el = formC.elements[k];
    if (el) el.value = k === 'servicos' ? (c.servicos || []).join('\n') : (c[k] ?? '');
  });
  renderHeroPreview();
  setSaveState('saved', 'Tudo salvo');
}
function renderHeroPreview() {
  const url = formC.elements.hero_video_url.value.trim();
  const box = $('#hero-preview');
  if (!url) { box.innerHTML = ''; return; }
  const src = /^https?:\/\//i.test(url) ? url : '/' + url.replace(/^\/+/, '');
  if (box.dataset.src === src) return;
  box.dataset.src = src;
  box.innerHTML = `<video src="${esc(src)}" muted loop autoplay playsinline></video>`;
}

async function loadConteudo() {
  const { data, error } = await sb.from('site_conteudo').select('*').eq('id', 1).maybeSingle();
  if (error) return fail(null, error);
  conteudoSalvo = data || {};
  fillConteudo(conteudoSalvo);
}

formC.addEventListener('input', () => setSaveState('dirty', 'Alterações não salvas'));
formC.elements.hero_video_url.addEventListener('change', renderHeroPreview);
$('#conteudo-reset').addEventListener('click', () => fillConteudo(conteudoSalvo));

formC.addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = $('#conteudo-save');
  const row = { id: 1 };
  FIELDS.forEach((k) => {
    const v = formC.elements[k].value;
    row[k] = k === 'servicos' ? v.split('\n').map((s) => s.trim()).filter(Boolean) : v.trim();
  });
  row.whatsapp_numero = row.whatsapp_numero.replace(/\D/g, '');
  busy(btn, true);
  setSaveState('dirty', 'Salvando…');
  const { data, error } = await sb.from('site_conteudo').upsert(row).select().single();
  busy(btn, false);
  if (error) { setSaveState('err', 'Não foi possível salvar'); return fail(null, error); }
  conteudoSalvo = data;
  fillConteudo(data);
  toast('Conteúdo salvo');
});

$('#hero-upload').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  setSaveState('dirty', 'Enviando vídeo…');
  try {
    formC.elements.hero_video_url.value = await upload(file, 'hero');
    renderHeroPreview();
    setSaveState('dirty', 'Vídeo enviado — salve para publicar');
  } catch (err) { setSaveState('err', 'Falha no envio'); fail(null, err); }
  e.target.value = '';
});

// ---------------------------------------------------------------- mídias
let midias = [];

async function loadMidias() {
  const { data, error } = await sb.from('midias').select('*').order('ordem').order('id');
  if (error) return fail($('#midia-msg'), error);
  midias = data;
  renderMidias();
}

function renderMidias() {
  const list = $('#midias-list');
  $('#count-midias').textContent = midias.length || '';
  if (!midias.length) {
    list.innerHTML = `<div class="empty">${I.image}<strong>Nenhuma mídia ainda</strong>Envie arquivos ou cole um link acima.</div>`;
    return;
  }
  list.innerHTML = midias.map((m, i) => `
    <article class="m-card ${m.ativo ? '' : 'off'}" data-id="${m.id}">
      <div class="m-thumb">
        ${m.tipo === 'video'
          ? `<video src="${esc(m.url)}#t=0.5" muted preload="metadata" playsinline></video>`
          : `<img src="${esc(m.url)}" alt="" loading="lazy">`}
        <span class="m-pos">${i + 1}</span>
        <span class="m-type">${m.tipo === 'video' ? I.video + 'Vídeo' : I.image + 'Imagem'}</span>
        ${m.ativo ? '' : '<span class="m-hidden">Oculta</span>'}
      </div>
      <div class="m-body">
        <input value="${esc(m.alt)}" placeholder="Descrição" data-act="alt" title="Descrição (texto alternativo)">
        <div class="m-actions">
          <button class="icon-btn" data-act="up" ${i === 0 ? 'disabled' : ''} title="Mover para cima" aria-label="Mover para cima">${I.up}</button>
          <button class="icon-btn" data-act="down" ${i === midias.length - 1 ? 'disabled' : ''} title="Mover para baixo" aria-label="Mover para baixo">${I.down}</button>
          <button class="icon-btn" data-act="toggle" title="${m.ativo ? 'Ocultar do site' : 'Mostrar no site'}" aria-label="${m.ativo ? 'Ocultar' : 'Mostrar'}">${m.ativo ? I.eye : I.eyeOff}</button>
          <button class="icon-btn danger" data-act="del" title="Excluir" aria-label="Excluir">${I.trash}</button>
        </div>
      </div>
    </article>`).join('');
  // Pré-visualização dos vídeos ao passar o mouse
  $$('.m-thumb video', list).forEach((v) => {
    const card = v.closest('.m-card');
    card.addEventListener('mouseenter', () => v.play().catch(() => {}));
    card.addEventListener('mouseleave', () => { v.pause(); });
  });
}

async function saveOrder() {
  const changed = midias.map((m, i) => ({ m, ordem: i + 1 })).filter(({ m, ordem }) => m.ordem !== ordem);
  for (const { m, ordem } of changed) {
    const { error } = await sb.from('midias').update({ ordem }).eq('id', m.id);
    if (error) throw error;
    m.ordem = ordem;
  }
}

$('#midias-list').addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const id = Number(btn.closest('.m-card').dataset.id);
  const i = midias.findIndex((m) => m.id === id);
  const m = midias[i];
  try {
    if (btn.dataset.act === 'up' || btn.dataset.act === 'down') {
      const j = btn.dataset.act === 'up' ? i - 1 : i + 1;
      [midias[i], midias[j]] = [midias[j], midias[i]];
      renderMidias();
      await saveOrder();
      toast('Ordem atualizada');
    } else if (btn.dataset.act === 'toggle') {
      const { error } = await sb.from('midias').update({ ativo: !m.ativo }).eq('id', id);
      if (error) throw error;
      m.ativo = !m.ativo;
      renderMidias();
      toast(m.ativo ? 'Mídia visível no site' : 'Mídia oculta do site');
    } else if (btn.dataset.act === 'del') {
      if (!confirm('Excluir esta mídia do site? Isso não pode ser desfeito.')) return;
      const { error } = await sb.from('midias').delete().eq('id', id);
      if (error) throw error;
      const marker = `/storage/v1/object/public/${BUCKET}/`;
      const pos = m.url.indexOf(marker);
      if (pos > -1) await sb.storage.from(BUCKET).remove([decodeURIComponent(m.url.slice(pos + marker.length))]);
      midias.splice(i, 1);
      renderMidias();
      await saveOrder();
      toast('Mídia excluída');
    }
  } catch (err) { fail($('#midia-msg'), err); loadMidias(); }
});

$('#midias-list').addEventListener('change', async (e) => {
  if (e.target.dataset.act !== 'alt') return;
  const id = Number(e.target.closest('.m-card').dataset.id);
  const alt = e.target.value.trim();
  const { error } = await sb.from('midias').update({ alt }).eq('id', id);
  if (error) return fail($('#midia-msg'), error);
  const m = midias.find((x) => x.id === id);
  if (m) m.alt = alt;
  toast('Descrição salva');
});
$('#midias-list').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.dataset.act === 'alt') e.target.blur();
});

async function addMidia(tipo, url, alt = '') {
  const ordem = midias.reduce((mx, m) => Math.max(mx, m.ordem), 0) + 1;
  const { data, error } = await sb.from('midias').insert({ tipo, url, alt, ordem }).select().single();
  if (error) throw error;
  midias.push(data);
}

async function uploadFiles(files) {
  files = files.filter((f) => /^(image|video)\//.test(f.type));
  if (!files.length) return toast('Envie apenas imagens ou vídeos', true);
  const bar = $('#dz-progress');
  const fill = bar.firstElementChild;
  bar.classList.remove('hidden');
  setMsg($('#midia-msg'), '');
  try {
    for (const [n, file] of files.entries()) {
      fill.style.width = `${(n / files.length) * 100}%`;
      setMsg($('#midia-msg'), `Enviando ${n + 1} de ${files.length} · ${file.name}`);
      const url = await upload(file, 'midias');
      await addMidia(file.type.startsWith('video') ? 'video' : 'imagem', url, file.name.replace(/\.[^.]+$/, ''));
      renderMidias();
    }
    fill.style.width = '100%';
    setMsg($('#midia-msg'), '');
    toast(files.length > 1 ? `${files.length} mídias adicionadas` : 'Mídia adicionada');
  } catch (err) { fail($('#midia-msg'), err); }
  setTimeout(() => { bar.classList.add('hidden'); fill.style.width = '0'; }, 500);
}

const dz = $('#dropzone');
$('#dz-pick').addEventListener('click', () => $('#midia-upload').click());
$('#midia-upload').addEventListener('change', (e) => { uploadFiles([...e.target.files]); e.target.value = ''; });
['dragenter', 'dragover'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add('over'); }));
['dragleave', 'drop'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove('over'); }));
dz.addEventListener('drop', (e) => uploadFiles([...(e.dataTransfer?.files || [])]));

async function addFromUrl() {
  const input = $('#midia-url');
  const url = input.value.trim();
  if (!/^https?:\/\//i.test(url)) return setMsg($('#midia-msg'), 'Cole um link começando com http(s)://', true);
  const btn = $('#midia-url-add');
  busy(btn, true);
  try {
    await addMidia(isVideoUrl(url) ? 'video' : 'imagem', url);
    input.value = '';
    setMsg($('#midia-msg'), '');
    renderMidias();
    toast('Mídia adicionada');
  } catch (err) { fail($('#midia-msg'), err); }
  busy(btn, false);
}
$('#midia-url-add').addEventListener('click', addFromUrl);
$('#midia-url').addEventListener('keydown', (e) => { if (e.key === 'Enter') addFromUrl(); });

// ---------------------------------------------------------------- redes
let redesOriginais = [];

async function loadRedes() {
  const { data, error } = await sb.from('redes_sociais').select('*').order('ordem').order('id');
  if (error) return fail($('#redes-msg'), error);
  redesOriginais = data;
  $('#redes-list').innerHTML = '';
  data.forEach(addRedeRow);
}

function addRedeRow(r = {}) {
  const div = document.createElement('div');
  div.className = 'rede';
  if (r.id) div.dataset.id = r.id;
  div.innerHTML = `
    <input placeholder="Instagram" value="${esc(r.nome)}" data-f="nome" aria-label="Nome">
    <input placeholder="https://…" value="${esc(r.url)}" data-f="url" aria-label="Link">
    <label class="switch" title="Visível no site"><input type="checkbox" data-f="ativo" ${r.ativo === false ? '' : 'checked'}><span></span></label>
    <button class="icon-btn danger" type="button" title="Remover" aria-label="Remover">${I.trash}</button>`;
  div.querySelector('button').addEventListener('click', () => div.remove());
  $('#redes-list').appendChild(div);
  return div;
}

$('#rede-add').addEventListener('click', () => addRedeRow().querySelector('input').focus());

$('#redes-save').addEventListener('click', async () => {
  const btn = $('#redes-save');
  const rows = $$('#redes-list .rede').map((d, i) => ({
    id: d.dataset.id ? Number(d.dataset.id) : null,
    nome: d.querySelector('[data-f=nome]').value.trim(),
    url: d.querySelector('[data-f=url]').value.trim(),
    ativo: d.querySelector('[data-f=ativo]').checked,
    ordem: i + 1
  })).filter((r) => r.nome && r.url);
  busy(btn, true);
  setMsg($('#redes-msg'), '');
  try {
    const keep = new Set(rows.filter((r) => r.id).map((r) => r.id));
    const removed = redesOriginais.filter((r) => !keep.has(r.id)).map((r) => r.id);
    if (removed.length) {
      const { error } = await sb.from('redes_sociais').delete().in('id', removed);
      if (error) throw error;
    }
    for (const { id, ...r } of rows) {
      const { error } = id
        ? await sb.from('redes_sociais').update(r).eq('id', id)
        : await sb.from('redes_sociais').insert(r);
      if (error) throw error;
    }
    toast('Redes salvas');
    loadRedes();
  } catch (err) { fail($('#redes-msg'), err); }
  busy(btn, false);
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
