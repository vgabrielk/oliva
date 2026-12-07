// Painel administrativo — Oliva · Luisa Felix
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const cfg = window.SUPABASE_CONFIG || {};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const show = (id) => ['view-config', 'view-login', 'view-app'].forEach((v) => $('#' + v).classList.toggle('hidden', v !== id));
const BUCKET = 'site-media';

if (!cfg.url || !cfg.anonKey) {
  show('view-config');
  throw new Error('Supabase não configurado');
}

const sb = createClient(cfg.url, cfg.anonKey);

// ---------------------------------------------------------------- utils
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
let toastT;
function toast(text) {
  const t = $('#toast');
  t.textContent = text;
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
  setMsg(el, 'Erro: ' + (error?.message || error), true);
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

// ---------------------------------------------------------------- auth
async function boot() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return show('view-login');

  const { data: ok, error } = await sb.rpc('is_admin');
  if (error || !ok) {
    await sb.auth.signOut();
    show('view-login');
    setMsg($('#login-msg'), error ? 'Erro ao verificar permissão: ' + error.message
      : 'Este usuário não tem permissão de administrador.', true);
    return;
  }
  show('view-app');
  loadConteudo();
  loadMidias();
  loadRedes();
  loadMensagens();
}

$('#login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const btn = e.target.querySelector('button');
  btn.disabled = true;
  setMsg($('#login-msg'), 'Entrando...');
  const { error } = await sb.auth.signInWithPassword({ email: f.get('email'), password: f.get('password') });
  btn.disabled = false;
  if (error) return setMsg($('#login-msg'), 'E-mail ou senha inválidos.', true);
  setMsg($('#login-msg'), '');
  boot();
});

$('#logout').addEventListener('click', async () => {
  await sb.auth.signOut();
  location.reload();
});

// ---------------------------------------------------------------- tabs
$$('.tabs button').forEach((b) => b.addEventListener('click', () => {
  $$('.tabs button').forEach((x) => x.classList.toggle('active', x === b));
  $$('.tab').forEach((t) => t.classList.toggle('hidden', t.id !== 'tab-' + b.dataset.tab));
  if (b.dataset.tab === 'mensagens') loadMensagens();
}));

// ---------------------------------------------------------------- conteúdo
const formC = $('#form-conteudo');
const FIELDS = ['titulo', 'numero', 'servicos', 'bio', 'hero_video_url', 'titulo_rodape', 'data_rodape', 'frase',
  'email', 'whatsapp_numero', 'whatsapp_exibicao', 'endereco', 'designer', 'estudio', 'copyright'];

async function loadConteudo() {
  const { data, error } = await sb.from('site_conteudo').select('*').eq('id', 1).maybeSingle();
  if (error) return fail($('#conteudo-msg'), error);
  const c = data || {};
  FIELDS.forEach((k) => {
    const el = formC.elements[k];
    if (!el) return;
    el.value = k === 'servicos' ? (c.servicos || []).join('\n') : (c[k] ?? '');
  });
}

formC.addEventListener('submit', async (e) => {
  e.preventDefault();
  const msg = $('#conteudo-msg');
  const row = { id: 1 };
  FIELDS.forEach((k) => {
    const v = formC.elements[k].value;
    row[k] = k === 'servicos' ? v.split('\n').map((s) => s.trim()).filter(Boolean) : v.trim();
  });
  row.whatsapp_numero = row.whatsapp_numero.replace(/\D/g, '');
  setMsg(msg, 'Salvando...');
  const { error } = await sb.from('site_conteudo').upsert(row);
  if (error) return fail(msg, error);
  setMsg(msg, '');
  toast('Conteúdo salvo ✓');
});

$('#hero-upload').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const msg = $('#conteudo-msg');
  setMsg(msg, 'Enviando vídeo...');
  try {
    formC.elements.hero_video_url.value = await upload(file, 'hero');
    setMsg(msg, 'Vídeo enviado. Clique em "Salvar alterações".');
  } catch (err) { fail(msg, err); }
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
  if (!midias.length) {
    list.innerHTML = '<div class="empty">Nenhuma mídia ainda.</div>';
    return;
  }
  list.innerHTML = midias.map((m, i) => `
    <div class="item ${m.ativo ? '' : 'off'}" data-id="${m.id}">
      <div class="thumb">${m.tipo === 'video'
        ? `<video src="${esc(m.url)}#t=0.5" muted preload="metadata"></video>`
        : `<img src="${esc(m.url)}" alt="" loading="lazy">`}</div>
      <div class="meta">
        <span class="tag">${m.tipo === 'video' ? 'Vídeo' : 'Imagem'}</span> <strong>#${i + 1}</strong>
        <div class="url" title="${esc(m.url)}">${esc(m.url)}</div>
        <input value="${esc(m.alt)}" placeholder="Descrição (texto alternativo)" data-act="alt">
      </div>
      <div class="actions">
        <button class="btn small ghost" data-act="up" ${i === 0 ? 'disabled' : ''} title="Subir">↑</button>
        <button class="btn small ghost" data-act="down" ${i === midias.length - 1 ? 'disabled' : ''} title="Descer">↓</button>
        <button class="btn small ghost" data-act="toggle">${m.ativo ? 'Ocultar' : 'Mostrar'}</button>
        <button class="btn small danger" data-act="del">Excluir</button>
      </div>
    </div>`).join('');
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
  const id = Number(btn.closest('.item').dataset.id);
  const i = midias.findIndex((m) => m.id === id);
  const m = midias[i];
  const msg = $('#midia-msg');
  try {
    if (btn.dataset.act === 'up' || btn.dataset.act === 'down') {
      const j = btn.dataset.act === 'up' ? i - 1 : i + 1;
      [midias[i], midias[j]] = [midias[j], midias[i]];
      renderMidias();
      await saveOrder();
      toast('Ordem salva ✓');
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
      // Remove também o arquivo do Storage, se tiver sido enviado pelo painel
      const marker = `/storage/v1/object/public/${BUCKET}/`;
      const pos = m.url.indexOf(marker);
      if (pos > -1) await sb.storage.from(BUCKET).remove([decodeURIComponent(m.url.slice(pos + marker.length))]);
      midias.splice(i, 1);
      renderMidias();
      await saveOrder();
      toast('Mídia excluída');
    }
  } catch (err) { fail(msg, err); loadMidias(); }
});

$('#midias-list').addEventListener('change', async (e) => {
  if (e.target.dataset.act !== 'alt') return;
  const id = Number(e.target.closest('.item').dataset.id);
  const { error } = await sb.from('midias').update({ alt: e.target.value.trim() }).eq('id', id);
  if (error) return fail($('#midia-msg'), error);
  const m = midias.find((x) => x.id === id);
  if (m) m.alt = e.target.value.trim();
  toast('Descrição salva ✓');
});

async function addMidia(tipo, url, alt = '') {
  const ordem = (midias.reduce((mx, m) => Math.max(mx, m.ordem), 0) || 0) + 1;
  const { data, error } = await sb.from('midias').insert({ tipo, url, alt, ordem }).select().single();
  if (error) throw error;
  midias.push(data);
}

$('#midia-upload').addEventListener('change', async (e) => {
  const files = [...e.target.files];
  const msg = $('#midia-msg');
  try {
    for (const [n, file] of files.entries()) {
      setMsg(msg, `Enviando ${n + 1} de ${files.length}: ${file.name}...`);
      const url = await upload(file, 'midias');
      await addMidia(file.type.startsWith('video') ? 'video' : 'imagem', url, file.name.replace(/\.[^.]+$/, ''));
    }
    setMsg(msg, '');
    renderMidias();
    toast(files.length > 1 ? `${files.length} mídias adicionadas ✓` : 'Mídia adicionada ✓');
  } catch (err) { fail(msg, err); renderMidias(); }
  e.target.value = '';
});

$('#midia-url-add').addEventListener('click', async () => {
  const input = $('#midia-url');
  const url = input.value.trim();
  if (!/^https?:\/\//i.test(url)) return setMsg($('#midia-msg'), 'Cole um link começando com http(s)://', true);
  try {
    await addMidia(isVideoUrl(url) ? 'video' : 'imagem', url);
    input.value = '';
    setMsg($('#midia-msg'), '');
    renderMidias();
    toast('Mídia adicionada ✓');
  } catch (err) { fail($('#midia-msg'), err); }
});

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
    <input placeholder="Nome (ex.: Instagram)" value="${esc(r.nome)}" data-f="nome">
    <input placeholder="https://..." value="${esc(r.url)}" data-f="url">
    <label class="check"><input type="checkbox" data-f="ativo" ${r.ativo === false ? '' : 'checked'}> Visível</label>
    <button class="btn small danger" type="button">Remover</button>`;
  div.querySelector('button').addEventListener('click', () => div.remove());
  $('#redes-list').appendChild(div);
}

$('#rede-add').addEventListener('click', () => addRedeRow());

$('#redes-save').addEventListener('click', async () => {
  const msg = $('#redes-msg');
  const rows = $$('#redes-list .rede').map((d, i) => ({
    id: d.dataset.id ? Number(d.dataset.id) : null,
    nome: d.querySelector('[data-f=nome]').value.trim(),
    url: d.querySelector('[data-f=url]').value.trim(),
    ativo: d.querySelector('[data-f=ativo]').checked,
    ordem: i + 1
  })).filter((r) => r.nome && r.url);
  setMsg(msg, 'Salvando...');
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
    setMsg(msg, '');
    toast('Redes salvas ✓');
    loadRedes();
  } catch (err) { fail(msg, err); }
});

// ---------------------------------------------------------------- mensagens
async function loadMensagens() {
  let query = sb.from('mensagens').select('*').order('created_at', { ascending: false }).limit(200);
  if ($('#only-unread').checked) query = query.eq('lida', false);
  const { data, error } = await query;
  const list = $('#msgs-list');
  if (error) { list.innerHTML = `<div class="empty">Erro: ${esc(error.message)}</div>`; return; }

  const { count } = await sb.from('mensagens').select('id', { count: 'exact', head: true }).eq('lida', false);
  const badge = $('#badge');
  badge.textContent = count || '';
  badge.classList.toggle('hidden', !count);

  if (!data.length) { list.innerHTML = '<div class="empty">Nenhuma mensagem por aqui.</div>'; return; }
  const fmt = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  list.innerHTML = data.map((m) => `
    <div class="msg-item ${m.lida ? '' : 'unread'}" data-id="${m.id}">
      <div class="msg-head">
        <strong>${esc(m.nome)}</strong>
        <a href="mailto:${esc(m.email)}">${esc(m.email)}</a>
        ${m.telefone ? `<span>${esc(m.telefone)}</span>` : ''}
        <span class="grow"></span>
        <small>${fmt.format(new Date(m.created_at))}</small>
      </div>
      <div class="msg-body">${esc(m.mensagem)}</div>
      <div class="actions" style="justify-content:flex-start">
        <a class="btn small primary" href="mailto:${esc(m.email)}?subject=${encodeURIComponent('Re: contato pelo site')}">Responder</a>
        <button class="btn small ghost" data-act="read">${m.lida ? 'Marcar como não lida' : 'Marcar como lida'}</button>
        <button class="btn small danger" data-act="del">Excluir</button>
      </div>
    </div>`).join('');
}

$('#msgs-list').addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const item = btn.closest('.msg-item');
  const id = Number(item.dataset.id);
  if (btn.dataset.act === 'read') {
    const { error } = await sb.from('mensagens').update({ lida: item.classList.contains('unread') }).eq('id', id);
    if (error) return toast('Erro: ' + error.message);
  } else if (btn.dataset.act === 'del') {
    if (!confirm('Excluir esta mensagem? Isso não pode ser desfeito.')) return;
    const { error } = await sb.from('mensagens').delete().eq('id', id);
    if (error) return toast('Erro: ' + error.message);
    toast('Mensagem excluída');
  }
  loadMensagens();
});
$('#only-unread').addEventListener('change', loadMensagens);
$('#msgs-reload').addEventListener('click', loadMensagens);

boot();
