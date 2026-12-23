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
  if (file.size > 50 * 1024 * 1024) throw new Error(`"${file.name}" passa de 50 MB. Comprima o arquivo e envie de novo.`);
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
  requestAnimationFrame(() => moverIndicador(true));
  if (session.user.user_metadata?.trocar_senha) abrirTrocaSenha();
  loadProjetos();
  if (!['contato', 'equipe', 'mensagens'].includes(location.hash.slice(1))) openTab('visual');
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

// ---------------------------------------------------------------- troca de senha no primeiro acesso
// Contas marcadas com trocar_senha (ex.: confirmadas manualmente) precisam criar uma senha nova.
function abrirTrocaSenha() {
  const fundo = $('#troca-senha');
  fundo.classList.remove('hidden');
  document.body.classList.add('modal-aberto');
  $('#view-app').setAttribute('inert', '');
  setTimeout(() => $('#ts-senha').focus(), 50);
}
function fecharTrocaSenha() {
  $('#troca-senha').classList.add('hidden');
  document.body.classList.remove('modal-aberto');
  $('#view-app').removeAttribute('inert');
}
$('#ts-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const s1 = $('#ts-senha').value, s2 = $('#ts-senha2').value;
  const msg = $('#ts-msg');
  if (s1.length < 8) { setMsg(msg, 'A senha precisa ter pelo menos 8 caracteres.', true); return $('#ts-senha').focus(); }
  if (s1 !== s2) { setMsg(msg, 'As duas senhas não são iguais.', true); return $('#ts-senha2').focus(); }
  const btn = $('#ts-salvar');
  busy(btn, true);
  const { error } = await sb.auth.updateUser({ password: s1, data: { trocar_senha: false } });
  busy(btn, false);
  if (error) {
    const t = /different from the old|same.*password/i.test(error.message) ? 'Escolha uma senha diferente da atual.'
      : /weak|short|least/i.test(error.message) ? 'Senha muito fraca. Use letras e números.' : error.message;
    return setMsg(msg, t, true);
  }
  $('#ts-form').reset();
  fecharTrocaSenha();
  toast('Senha nova salva. Bem-vinda!');
});
$('#ts-sair').addEventListener('click', async () => { await sb.auth.signOut(); location.reload(); });

// ---------------------------------------------------------------- navegação
// aba branca que desliza até o item ativo do menu
const navEl = $('.sidebar .nav');
const indicador = document.createElement('span');
indicador.className = 'nav-indicador';
indicador.setAttribute('aria-hidden', 'true');
navEl.prepend(indicador);
navEl.classList.add('com-indicador');
function moverIndicador(semAnimacao) {
  const ativo = $('.sidebar .nav .nav-item.active');
  if (!ativo) { indicador.style.opacity = '0'; return; }
  if (semAnimacao) indicador.style.transition = 'none';
  indicador.style.opacity = '1';
  indicador.style.width = ativo.offsetWidth + 'px';
  indicador.style.height = ativo.offsetHeight + 'px';
  indicador.style.transform = `translate(${ativo.offsetLeft}px, ${ativo.offsetTop}px)`;
  if (semAnimacao) { void indicador.offsetWidth; indicador.style.transition = ''; }
}
window.addEventListener('resize', () => moverIndicador(true));

function openTab(name) {
  const mudou = !$('#tab-' + name)?.classList.contains('entrando') || $('#tab-' + name)?.classList.contains('hidden');
  $$('.nav-item[data-tab]').forEach((x) => x.classList.toggle('active', x.dataset.tab === name));
  $$('.tab').forEach((t) => t.classList.toggle('hidden', t.id !== 'tab-' + name));
  moverIndicador();
  // reinicia a animação de entrada do conteúdo
  const tab = $('#tab-' + name);
  if (tab && mudou) { tab.classList.remove('entrando'); void tab.offsetWidth; tab.classList.add('entrando'); }
  if (name === 'mensagens') loadMensagens();
  if (name === 'equipe') loadEquipe();
  if (name === 'visual') queueMicrotask(() => { if (!visCarregado) loadVisual(); });   // espera o código do editor carregar
  history.replaceState(null, '', '#' + name);
  window.scrollTo({ top: 0 });
}
$$('.nav-item[data-tab]').forEach((b) => b.addEventListener('click', () => openTab(b.dataset.tab)));
const initial = location.hash.slice(1);
if (['visual', 'contato', 'equipe', 'mensagens'].includes(initial)) openTab(initial);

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
  const n = Object.keys(visPend).length + (pjSujo() ? 1 : 0);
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

// ----- banner do topo (bloco "banner": { tempo, itens: [{ url, cel, projeto }] })
const BN_TEMPO = 3.5;
function bnAtual() {
  try {
    const b = JSON.parse(visValor('banner') || 'null');
    if (b && Array.isArray(b.itens)) return { tempo: Number(b.tempo) || BN_TEMPO, itens: b.itens.map((i) => ({ ...i })) };
  } catch { /* cai no padrão */ }
  // ainda não editado: começa com o que o site mostra hoje
  const ativos = projetos.filter((p) => p.ativo);
  const marcados = ativos.filter((p) => p.na_hero);
  return { tempo: BN_TEMPO, itens: (marcados.length ? marcados : ativos.slice(0, 1)).map((p) => ({ url: p.hero_url || p.capa_url, cel: '', projeto: p.id })) };
}
function bnMudou(b, redesenhar = true) {
  const json = JSON.stringify(b);
  if (json === visSalvos.banner) delete visPend.banner; else visPend.banner = json;
  if (redesenhar) renderBanner();
  if (!pj && visPagina !== '/') abrirPagina('/');       // a prévia reaplica as alterações ao abrir
  else enviarFrame({ tipo: 'banner', banner: json });
  visMarcar();
}
const fmtTempo = (t) => `${String(t).replace('.', ',')} s`;
function renderBanner() {
  const b = bnAtual();
  $('#bn-tempo').value = b.tempo;
  $('#bn-tempo-valor').textContent = fmtTempo(b.tempo);
  $('#bn-lista').innerHTML = b.itens.map((it, i) => {
    const lado = (q, nome, url) => `
        <label class="bn-midia bn-${q}" title="Trocar a versão de ${nome.toLowerCase()}">
          <span class="bn-thumb">${url ? thumb(url) : `<span class="bn-vazio">${I.image}Enviar</span>`}</span>
          <span class="bn-nome">${nome}</span>
          <input type="file" accept="image/*,video/*" data-q="${q}" hidden>
        </label>`;
    return `
    <div class="bn-item" data-i="${i}">
      <div class="bn-midias">${lado('url', 'Computador', it.url)}${lado('cel', 'Celular', it.cel)}</div>
      <label class="bn-link"><span>Ao clicar, abre</span>
        <select data-bn="projeto"><option value="">Nada</option>${projetos.map((p) => `<option value="${p.id}" ${p.id === it.projeto ? 'selected' : ''}>${esc(p.titulo)}</option>`).join('')}</select>
      </label>
      <div class="bn-acoes">
        ${it.cel ? '<button type="button" class="link" data-bn="limpar">Tirar a do celular</button>' : ''}
        <span class="spacer"></span>
        <button type="button" class="icon-btn" data-bn="up" ${i === 0 ? 'disabled' : ''} aria-label="Subir banner ${i + 1}">${I.up}</button>
        <button type="button" class="icon-btn" data-bn="down" ${i === b.itens.length - 1 ? 'disabled' : ''} aria-label="Descer banner ${i + 1}">${I.down}</button>
        <button type="button" class="icon-btn danger" data-bn="del" aria-label="Remover banner ${i + 1}">${I.trash}</button>
      </div>
    </div>`;
  }).join('') || '<p class="muted small">Sem banner: a página inicial começa direto no texto.</p>';
}
const ehMidia = (f) => /^(image|video)\//.test(f.type);
$('#bn-lista').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-bn]');
  if (!btn) return;
  const b = bnAtual();
  const i = Number(btn.closest('.bn-item').dataset.i);
  const j = btn.dataset.bn === 'up' ? i - 1 : i + 1;
  if (btn.dataset.bn === 'del') b.itens.splice(i, 1);
  else if (btn.dataset.bn === 'limpar') b.itens[i].cel = '';
  else [b.itens[i], b.itens[j]] = [b.itens[j], b.itens[i]];
  bnMudou(b);
});
$('#bn-lista').addEventListener('change', async (e) => {
  const item = e.target.closest('.bn-item');
  const i = Number(item.dataset.i);
  if (e.target.dataset.bn === 'projeto') {
    const b = bnAtual();
    b.itens[i].projeto = Number(e.target.value) || null;
    return bnMudou(b, false);
  }
  const file = e.target.files?.[0];
  const q = e.target.dataset.q;
  if (!file || !q) return;
  if (!ehMidia(file)) return toast('Envie uma imagem ou um vídeo', true);
  $('#bn-lista').classList.add('enviando');
  $('#vis-status').textContent = 'Enviando arquivo…';
  try {
    const url = await upload(file, 'banner');
    const b = bnAtual();
    b.itens[i][q] = url;
    bnMudou(b);
  } catch (err) { fail(null, err); visMarcar(); }
  $('#bn-lista').classList.remove('enviando');
});
$('#bn-novo input').addEventListener('change', async (e) => {
  const files = [...e.target.files].filter(ehMidia);
  e.target.value = '';
  if (!files.length) return toast('Envie uma imagem ou um vídeo', true);
  $('#bn-novo').classList.add('enviando');
  try {
    for (const [n, file] of files.entries()) {
      $('#vis-status').textContent = `Enviando ${n + 1} de ${files.length}…`;
      const url = await upload(file, 'banner');
      const b = bnAtual();
      b.itens.push({ url, cel: '', projeto: null });
      bnMudou(b);
    }
  } catch (err) { fail(null, err); visMarcar(); }
  $('#bn-novo').classList.remove('enviando');
});
$('#bn-tempo').addEventListener('input', (e) => { $('#bn-tempo-valor').textContent = fmtTempo(e.target.value); });
$('#bn-tempo').addEventListener('change', (e) => { const b = bnAtual(); b.tempo = Number(e.target.value); bnMudou(b, false); });

// Mensagens vindas da prévia
window.addEventListener('message', (e) => {
  if (e.origin !== location.origin || e.source !== frame.contentWindow || !e.data?.oliva) return;
  const m = e.data;
  if (m.tipo === 'pronto') {
    // reaplica as alterações não salvas ao trocar de página
    const textos = {};
    Object.keys(visPend).forEach((k) => { if (k !== 'tema') textos[k] = visPend[k]; });
    enviarFrame({ tipo: 'blocos', blocos: { ...textos, ...('tema' in visPend ? { tema: visPend.tema } : {}) } });
    if (pj) pjPrevia();
    $('#vis-palco').classList.remove('carregando');
  }
  if (m.tipo === 'abrir-projeto') {
    const alvo = projetos.find((p) => p.slug === m.slug);
    if (alvo) abrirProjeto(alvo);
  }
  if (m.tipo === 'texto' && typeof m.valor === 'string' && /^[a-z0-9_.]{1,60}$/.test(m.chave)) {
    if (m.valor === (visSalvos[m.chave] ?? null)) delete visPend[m.chave]; else visPend[m.chave] = m.valor;
    visMarcar();
  }
  if (m.tipo === 'pedir-img' && IMGS_PADRAO[m.chave]) {
    $(`.vis-img[data-chave="${m.chave}"] input[type=file]`).click();
  }
});

function abrirFrame(url) {
  $('#vis-palco').classList.add('carregando');
  frame.src = url + (url.includes('?') ? '&' : '?') + 'editar=1';
}
function abrirPagina(pag) {
  visPagina = pag;
  $$('[data-pag]').forEach((b) => b.classList.toggle('active', b.dataset.pag === pag));
  abrirFrame(pag);
}
function recarregarPrevia() {
  if (pj) abrirFrame('/projeto/?p=' + encodeURIComponent(pj.id ? pj.slug : '__novo'));
  else abrirPagina(visPagina);
}
$$('[data-pag]').forEach((b) => b.addEventListener('click', () => {
  if (pj) { if (!fecharProjeto()) return; }
  abrirPagina(b.dataset.pag);
}));

// layout da grade do portfólio (salvo junto com "Salvar e publicar")
const layoutGradeAtual = () => visValor('layout.grade') || 'lista';
function marcarLayoutGrade() {
  const r = $(`#vis-layout-grade input[value="${layoutGradeAtual()}"]`);
  if (r) r.checked = true;
}
$('#vis-layout-grade').addEventListener('change', (e) => {
  const v = e.target.value;
  if (v === (visSalvos['layout.grade'] || 'lista')) delete visPend['layout.grade']; else visPend['layout.grade'] = v;
  if (!['/', '/projetos/'].includes(visPagina) || pj) {
    toast('Abrindo a página Projetos para mostrar o layout');
    if (pj) fecharProjeto(false);
    abrirPagina('/projetos/');
  } else enviarFrame({ tipo: 'grade', layout: v });
  visMarcar();
});
$$('[data-tela]').forEach((b) => b.addEventListener('click', () => {
  $$('[data-tela]').forEach((x) => x.classList.toggle('active', x === b));
  $('#vis-palco').classList.toggle('celular', b.dataset.tela === 'celular');
  ajustarPrevia();
}));
// "Computador" abre em largura de computador e é reduzida para caber: numa prévia
// estreita o site usaria o visual (e as imagens) de celular
const PREVIA_LARGURA = 1100;
function ajustarPrevia() {
  const palco = $('#vis-palco');
  const escala = palco.classList.contains('celular') ? 1 : Math.min(1, palco.clientWidth / PREVIA_LARGURA);
  palco.classList.toggle('reduzida', escala < 1);
  if (escala > 0) palco.style.setProperty('--escala', escala);
}
new ResizeObserver(ajustarPrevia).observe($('#vis-palco'));
if (window.innerWidth <= 720) $('[data-tela="celular"]').click();

async function loadVisual() {
  const { data, error } = await sb.from('site_blocos').select('chave, valor');
  if (error) {
    $('#vis-status').textContent = 'Não foi possível carregar';
    return fail(null, error);
  }
  visSalvos = Object.fromEntries(data.map((r) => [r.chave, r.valor]));
  visPend = {};
  visTema = temaDe(visSalvos);
  renderCores(); renderFontes(); renderImgs(); renderBanner(); marcarLayoutGrade(); visMarcar();
  if (!pj) abrirPagina(visPagina);
  visCarregado = true;
}

$('#vis-descartar').addEventListener('click', () => {
  if (!confirm('Descartar as alterações que ainda não foram salvas?')) return;
  visPend = {};
  visTema = temaDe(visSalvos);
  renderCores(); renderFontes(); renderImgs(); renderBanner(); marcarLayoutGrade();
  if (pj) {
    const original = pj.id ? projetos.find((p) => p.id === pj.id) : null;
    pjOriginal = pjSnapshot();               // evita a pergunta de descartar de novo
    if (original) abrirProjeto(original); else fecharProjeto(false);
  } else abrirPagina(visPagina);
  visMarcar();
});

$('#vis-salvar').addEventListener('click', async () => {
  const btn = $('#vis-salvar');
  const linhas = Object.entries(visPend);
  const comProjeto = pjSujo();
  if (!linhas.length && !comProjeto) return;
  busy(btn, true);
  $('#vis-status').textContent = 'Salvando…';
  try {
    if (linhas.length) {
      const { error } = await sb.from('site_blocos').upsert(linhas.map(([chave, valor]) => ({ chave, valor: valor ?? '' })));
      if (error) throw error;
      linhas.forEach(([k, v]) => { visSalvos[k] = v; });
      visPend = {};
    }
    if (comProjeto) await salvarProjeto();
    toast('Site atualizado. Já está no ar.');
  } catch (err) {
    toast(err.message || 'Não foi possível salvar', true);
  }
  busy(btn, false);
  visMarcar();
});

$('#vis-restaurar').addEventListener('click', async () => {
  if (!confirm('Voltar todos os textos, o logo, as cores e as fontes para o original do site?\n\nO banner, os projetos e os contatos não mudam. Isso não pode ser desfeito.')) return;
  const { error } = await sb.from('site_blocos').delete().neq('chave', 'banner');
  if (error) return fail(null, error);
  toast('Textos e visual originais restaurados');
  loadVisual();
});

window.addEventListener('beforeunload', (e) => {
  if (Object.keys(visPend).length || pjSujo()) { e.preventDefault(); e.returnValue = ''; }
});

// ---------------------------------------------------------------- projetos (dentro do construtor)
let projetos = [];
let pj = null;            // projeto aberto no painel (rascunho)
let pjOriginal = '';      // para saber se há alteração
let pjSlugManual = false;
const pjForm = $('#vis-modo-projeto');

function thumb(url) {
  if (!url) return `<div class="thumb-vazia">${I.image}</div>`;
  return isVideoUrl(url)
    ? `<video src="${esc(url)}#t=0.5" muted preload="metadata" playsinline></video>`
    : `<img src="${esc(url)}" alt="" loading="lazy">`;
}
function slugTitulo(t) {
  return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
}

async function loadProjetos() {
  const { data, error } = await sb.from('projetos').select('*').order('ordem').order('id');
  if (error) {
    $('#vis-proj-lista').innerHTML = `<p class="form-msg err">Não foi possível carregar os projetos: ${esc(error.message)}</p>`;
    return;
  }
  projetos = data;
  renderListaProjetos();
  renderBanner();
}

function renderListaProjetos() {
  const box = $('#vis-proj-lista');
  if (!projetos.length) {
    box.innerHTML = `<p class="muted small">Nenhum projeto ainda. Clique em "Novo projeto".</p>`;
    return;
  }
  box.innerHTML = projetos.map((p, i) => `
    <div class="vp-item ${p.ativo ? '' : 'off'}" data-id="${p.id}">
      <button type="button" class="vp-abrir" data-act="edit" title="Editar ${esc(p.titulo)}">
        <span class="vp-thumb">${thumb(p.capa_url)}</span>
        <span class="vp-nome">${esc(p.titulo)}${p.ativo ? '' : ' <em>oculto</em>'}</span>
      </button>
      <button class="icon-btn" data-act="toggle" title="${p.ativo ? 'Ocultar do site' : 'Mostrar no site'}" aria-label="${p.ativo ? 'Ocultar do site' : 'Mostrar no site'}">${p.ativo ? I.eye : I.eyeOff}</button>
      <button class="icon-btn" data-act="up" ${i === 0 ? 'disabled' : ''} aria-label="Subir">${I.up}</button>
      <button class="icon-btn" data-act="down" ${i === projetos.length - 1 ? 'disabled' : ''} aria-label="Descer">${I.down}</button>
    </div>`).join('');
}

async function salvarOrdemProjetos() {
  for (const [i, p] of projetos.entries()) {
    if (p.ordem === i + 1) continue;
    const { error } = await sb.from('projetos').update({ ordem: i + 1 }).eq('id', p.id);
    if (error) throw error;
    p.ordem = i + 1;
  }
}

$('#vis-proj-lista').addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-act]');
  if (!btn) return;
  const id = Number(btn.closest('.vp-item').dataset.id);
  const i = projetos.findIndex((p) => p.id === id);
  const p = projetos[i];
  try {
    if (btn.dataset.act === 'edit') return abrirProjeto(p);
    if (btn.dataset.act === 'up' || btn.dataset.act === 'down') {
      const j = btn.dataset.act === 'up' ? i - 1 : i + 1;
      [projetos[i], projetos[j]] = [projetos[j], projetos[i]];
      renderListaProjetos();
      await salvarOrdemProjetos();
      toast('Ordem salva');
    } else if (btn.dataset.act === 'toggle') {
      const { error } = await sb.from('projetos').update({ ativo: !p.ativo }).eq('id', id);
      if (error) throw error;
      p.ativo = !p.ativo;
      renderListaProjetos();
      toast(p.ativo ? 'Projeto visível no site' : 'Projeto oculto do site');
    }
    recarregarPrevia();
  } catch (err) { fail(null, err); loadProjetos(); }
});

// ----- editor de um projeto no painel lateral
const LAYOUT_PADRAO = 'empilhado';
// "Identidade visual, Embalagem" → ['Identidade visual', 'Embalagem'] (até 6, sem repetir)
const lerTags = (t) => [...new Set(String(t || '').split(',').map((x) => x.trim().slice(0, 40)).filter(Boolean))].slice(0, 6);
function pjSnapshot() { return JSON.stringify(pj); }
const pjSujo = () => !!pj && pjSnapshot() !== pjOriginal;

function arquivoSet(campo, url) {
  const box = $(`.arquivo[data-campo="${campo}"]`, pjForm);
  box.querySelector('.arquivo-url').value = /^https?:/i.test(url || '') ? url : '';
  box.querySelector('.arquivo-prev').innerHTML = url
    ? (isVideoUrl(url) ? `<video src="${esc(url)}" muted loop autoplay playsinline></video>` : `<img src="${esc(url)}" alt="">`)
    : `<div class="thumb-vazia">${I.image}<span>${campo === 'capa_url' ? 'Sem capa: usa a 1ª imagem' : 'Usando a do computador'}</span></div>`;
}

function renderPjMidias() {
  const box = $('#pj-midias');
  if (!pj.midias.length) {
    box.innerHTML = `<p class="muted small">Nenhuma imagem ainda. A página mostra só a capa.</p>`;
    return;
  }
  box.innerHTML = pj.midias.map((u, i) => `
    <div class="pilha-item" data-i="${i}">
      <span class="m-pos">${i + 1}</span>
      <div class="pilha-thumb">${thumb(u)}</div>
      <span class="spacer"></span>
      <button type="button" class="icon-btn" data-mact="up" ${i === 0 ? 'disabled' : ''} aria-label="Subir imagem ${i + 1}">${I.up}</button>
      <button type="button" class="icon-btn" data-mact="down" ${i === pj.midias.length - 1 ? 'disabled' : ''} aria-label="Descer imagem ${i + 1}">${I.down}</button>
      <button type="button" class="icon-btn danger" data-mact="del" aria-label="Remover imagem ${i + 1}">${I.trash}</button>
    </div>`).join('');
}

// manda o rascunho para a prévia (a página do projeto redesenha na hora)
function pjPrevia() {
  enviarFrame({ tipo: 'projeto', projeto: { titulo: pj.titulo, midias: pj.midias, capa: pj.capa_url, layout: pj.layout, tags: pj.tags, descricao: pj.descricao, aberturaCel: pj.abertura_celular_url } });
  visMarcar();
}

function abrirProjeto(p = null) {
  if (pjSujo() && !confirm('Descartar as alterações do projeto aberto?')) return;
  pj = p
    ? { id: p.id, titulo: p.titulo, slug: p.slug, ativo: p.ativo, capa_url: p.capa_url || '', hero_url: p.hero_url || '',
        na_hero: !!p.na_hero, midias: [...(p.midias || [])], layout: p.layout || LAYOUT_PADRAO,
        tags: [...(p.tags || [])], descricao: p.descricao || '',
        capa_celular_url: p.capa_celular_url || '', abertura_celular_url: p.abertura_celular_url || '' }
    : { id: null, titulo: '', slug: '', ativo: true, capa_url: '', hero_url: '', na_hero: false, midias: [], layout: LAYOUT_PADRAO, tags: [], descricao: '', capa_celular_url: '', abertura_celular_url: '' };
  pjOriginal = pjSnapshot();
  pjSlugManual = !!p;
  pjForm.elements.titulo.value = pj.titulo;
  pjForm.elements.slug.value = pj.slug;
  pjForm.elements.tags.value = pj.tags.join(', ');
  pjForm.elements.descricao.value = pj.descricao;
  pjForm.elements.ativo.checked = pj.ativo;
  pjForm.querySelector(`input[name="pj-layout"][value="${pj.layout}"]`).checked = true;
  arquivoSet('capa_url', pj.capa_url);
  arquivoSet('capa_celular_url', pj.capa_celular_url);
  arquivoSet('abertura_celular_url', pj.abertura_celular_url);
  renderPjMidias();
  $('#pj-cab').textContent = p ? p.titulo : 'Novo projeto';
  $('#pj-excluir').closest('.panel').classList.toggle('hidden', !p);
  $('#vis-modo-site').classList.add('hidden');
  pjForm.classList.remove('hidden');
  $$('[data-pag]').forEach((b) => b.classList.remove('active'));
  abrirFrame('/projeto/?p=' + encodeURIComponent(p ? p.slug : '__novo'));
  visMarcar();
  if (!p) pjForm.elements.titulo.focus();
}

function fecharProjeto(perguntar = true) {
  if (perguntar && pjSujo() && !confirm('Descartar as alterações deste projeto?')) return false;
  pj = null; pjOriginal = '';
  pjForm.classList.add('hidden');
  $('#vis-modo-site').classList.remove('hidden');
  abrirPagina(visPagina);
  visMarcar();
  return true;
}

$('#vis-proj-novo').addEventListener('click', () => abrirProjeto(null));
$('#pj-voltar').addEventListener('click', () => fecharProjeto());

pjForm.addEventListener('input', (e) => {
  if (!pj) return;
  const n = e.target.name;
  if (n === 'titulo') {
    pj.titulo = e.target.value;
    if (!pjSlugManual) { pj.slug = slugTitulo(pj.titulo); pjForm.elements.slug.value = pj.slug; }
  }
  if (n === 'slug') { pjSlugManual = true; pj.slug = e.target.value; }
  if (n === 'tags') pj.tags = lerTags(e.target.value);
  if (n === 'descricao') pj.descricao = e.target.value;
  if (n === 'ativo') pj.ativo = e.target.checked;
  if (n === 'pj-layout') pj.layout = e.target.value;
  if (['titulo', 'tags', 'descricao', 'pj-layout'].includes(n)) pjPrevia(); else visMarcar();
});
pjForm.elements.slug.addEventListener('blur', (e) => { if (pj) { pj.slug = slugTitulo(e.target.value); e.target.value = pj.slug; visMarcar(); } });
pjForm.addEventListener('submit', (e) => e.preventDefault());

// capa e imagem do slide
$$('.arquivo', pjForm).forEach((box) => {
  const campo = box.dataset.campo;
  box.querySelector('input[type=file]').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file || !pj) return;
    if (!/^(image|video)\//.test(file.type)) return toast('Envie uma imagem ou um vídeo', true);
    box.classList.add('enviando');
    $('#vis-status').textContent = 'Enviando arquivo…';
    try {
      pj[campo] = await upload(file, 'projetos');
      arquivoSet(campo, pj[campo]);
      pjPrevia();
    } catch (err) { fail(null, err); visMarcar(); }
    box.classList.remove('enviando');
  });
  box.querySelector('.arquivo-url').addEventListener('change', (e) => {
    const u = e.target.value.trim();
    if (u && !/^https?:\/\//i.test(u)) return toast('Cole um link começando com https://', true);
    pj[campo] = u;
    arquivoSet(campo, u);
    pjPrevia();
  });
  box.querySelector('.arquivo-limpar')?.addEventListener('click', () => { pj[campo] = ''; arquivoSet(campo, ''); pjPrevia(); });
});

// imagens da página
async function pjEnviar(files) {
  files = files.filter((f) => /^(image|video)\//.test(f.type));
  if (!files.length) return toast('Envie apenas imagens ou vídeos', true);
  const bar = $('#pj-progress');
  const fill = bar.firstElementChild;
  bar.classList.remove('hidden');
  try {
    for (const [n, file] of files.entries()) {
      fill.style.width = `${(n / files.length) * 100}%`;
      $('#vis-status').textContent = `Enviando ${n + 1} de ${files.length}…`;
      pj.midias.push(await upload(file, 'projetos'));
      renderPjMidias();
      pjPrevia();
    }
    fill.style.width = '100%';
  } catch (err) { fail(null, err); visMarcar(); }
  setTimeout(() => { bar.classList.add('hidden'); fill.style.width = '0'; }, 500);
}
const pjDz = $('#pj-dropzone');
$('#pj-pick').addEventListener('click', () => $('#pj-upload').click());
$('#pj-upload').addEventListener('change', (e) => { pjEnviar([...e.target.files]); e.target.value = ''; });
['dragenter', 'dragover'].forEach((ev) => pjDz.addEventListener(ev, (e) => { e.preventDefault(); pjDz.classList.add('over'); }));
['dragleave', 'drop'].forEach((ev) => pjDz.addEventListener(ev, (e) => { e.preventDefault(); pjDz.classList.remove('over'); }));
pjDz.addEventListener('drop', (e) => pjEnviar([...(e.dataTransfer?.files || [])]));
function pjAddUrl() {
  const input = $('#pj-url');
  const u = input.value.trim();
  if (!/^https?:\/\//i.test(u)) return toast('Cole um link começando com https://', true);
  pj.midias.push(u);
  input.value = '';
  renderPjMidias();
  pjPrevia();
}
$('#pj-url-add').addEventListener('click', pjAddUrl);
$('#pj-url').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); pjAddUrl(); } });
$('#pj-midias').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-mact]');
  if (!btn) return;
  const i = Number(btn.closest('.pilha-item').dataset.i);
  if (btn.dataset.mact === 'del') pj.midias.splice(i, 1);
  else {
    const j = btn.dataset.mact === 'up' ? i - 1 : i + 1;
    [pj.midias[i], pj.midias[j]] = [pj.midias[j], pj.midias[i]];
  }
  renderPjMidias();
  pjPrevia();
});

// salva o projeto aberto (chamado pelo "Salvar e publicar")
async function salvarProjeto() {
  const titulo = pj.titulo.trim();
  const slugV = slugTitulo(pj.slug || titulo);
  if (!titulo) { pjForm.elements.titulo.focus(); throw new Error('Dê um nome ao projeto.'); }
  if (!slugV) { pjForm.elements.slug.focus(); throw new Error('Preencha o endereço do projeto.'); }
  if (projetos.some((p) => p.slug === slugV && p.id !== pj.id)) {
    pjForm.elements.slug.focus();
    throw new Error('Já existe um projeto com esse endereço. Escolha outro.');
  }
  const capa = pj.capa_url || pj.midias[0] || '';
  if (!capa) throw new Error('Adicione uma capa ou pelo menos uma imagem na página.');
  const row = { titulo, slug: slugV, ativo: pj.ativo, capa_url: capa, hero_url: pj.hero_url, midias: pj.midias, na_hero: pj.na_hero, layout: pj.layout,
    tags: pj.tags, descricao: pj.descricao.trim(),
    capa_celular_url: pj.capa_celular_url, abertura_celular_url: pj.abertura_celular_url };
  const novo = !pj.id;
  if (novo) row.ordem = projetos.reduce((mx, p) => Math.max(mx, p.ordem), 0) + 1;
  const q = novo
    ? sb.from('projetos').insert(row).select().single()
    : sb.from('projetos').update(row).eq('id', pj.id).select().single();
  const { data, error } = await q;
  if (error) throw error;
  await loadProjetos();
  const salvo = projetos.find((p) => p.id === (data?.id ?? pj.id)) || projetos.find((p) => p.slug === slugV);
  if (salvo) {
    pjOriginal = '';
    pj = null;
    abrirProjeto(salvo);
  }
}

$('#pj-excluir').addEventListener('click', async () => {
  if (!pj?.id) return;
  if (!confirm(`Excluir o projeto "${pj.titulo}" do site? Isso não pode ser desfeito.\n\nPara tirar do ar só por um tempo, desligue "Visível no site".`)) return;
  const { error } = await sb.from('projetos').delete().eq('id', pj.id);
  if (error) return fail(null, error);
  toast('Projeto excluído');
  await loadProjetos();
  await salvarOrdemProjetos().catch(() => {});
  fecharProjeto(false);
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
