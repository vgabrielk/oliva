#!/usr/bin/env node
/**
 * Lottielab High-Quality Video & Asset Extractor
 * Engenharia Reversa automatizada para projetos do Lottielab.
 * 
 * Uso:
 *   node scripts/extract-lottie.js <url_ou_id> [caminho_saida.mp4] [opções]
 * 
 * Opções:
 *   --fps <número>     Taxa de quadros (padrão: 60)
 *   --crf <número>     Fator de qualidade ffmpeg (padrão: 16 - lossless perceptual)
 *   --keep-frames      Mantém os PNGs intermediários
 *   --no-json          Não salva a cópia .json vetorial
 */

const fs = require('fs');
const path = require('path');
const os = require('os');
const http = require('http');
const { spawn } = require('child_process');

// Configurações e caminhos padrão
const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe')
];

function findChrome() {
  for (const c of CHROME_CANDIDATES) {
    if (fs.existsSync(c)) return c;
  }
  return null;
}

function parseArgs() {
  const args = process.argv.slice(2);
  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    console.log(`
===========================================================
  Lottielab Video Extractor (Engenharia Reversa Automatizada)
===========================================================

Uso:
  node scripts/extract-lottie.js <url_ou_id> [caminho_saida.mp4] [opções]

Exemplos:
  node scripts/extract-lottie.js https://www.lottielab.com/editor?project=28187e71-ec06-4887-94ac-ba397a4fcf4c
  node scripts/extract-lottie.js 28187e71-ec06-4887-94ac-ba397a4fcf4c images/meu-video.mp4
  node scripts/extract-lottie.js 28187e71-ec06-4887-94ac-ba397a4fcf4c --fps 60 --crf 14

Opções:
  --fps <n>        Taxa de quadros (padrão: 60)
  --crf <n>        Qualidade do vídeo H.264 (padrão: 16 - alta fidelidade)
  --keep-frames    Preserva a pasta de frames PNG
  --no-json        Não gera o arquivo .json vetorial
`);
    process.exit(0);
  }

  let input = args[0];
  let output = null;
  let fps = 60;
  let crf = 16;
  let keepFrames = false;
  let saveJson = true;
  let preview = false;

  for (let i = 1; i < args.length; i++) {
    const a = args[i];
    if (a === '--preview') {
      preview = true;
    } else if (a === '--fps' && args[i + 1]) {
      fps = parseInt(args[++i], 10);
    } else if (a === '--crf' && args[i + 1]) {
      crf = parseInt(args[++i], 10);
    } else if (a === '--keep-frames') {
      keepFrames = true;
    } else if (a === '--no-json') {
      saveJson = false;
    } else if (!a.startsWith('--') && !output) {
      output = a;
    }
  }

  if (preview) {
    fps = 15;
    crf = 25;
    saveJson = false;
  }

  // Extrair UUIDs da URL (verifica se foi passado artboard ou project especifico)
  let explicitArtboardId = null;
  const artboardParamMatch = input.match(/[?&]artboard=([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})/i);
  if (artboardParamMatch) {
    explicitArtboardId = artboardParamMatch[1];
  }

  const uuidMatch = input.match(/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}/i);
  if (!uuidMatch) {
    console.error('❌ Erro: Não foi possível encontrar um ID de projeto ou artboard válido no parâmetro informado.');
    process.exit(1);
  }

  return { id: uuidMatch[0], explicitArtboardId, output, fps, crf, keepFrames, saveJson, preview };
}

// Helper para fetch anti-cache (força CDN e servidor a entregarem versão fresca)
async function fetchFresh(url, options = {}) {
  const separator = url.includes('?') ? '&' : '?';
  const cacheBustUrl = `${url}${separator}_t=${Date.now()}`;
  const headers = {
    'Cache-Control': 'no-cache, no-store, must-revalidate',
    'Pragma': 'no-cache',
    'Expires': '0',
    ...(options.headers || {})
  };
  return fetch(cacheBustUrl, { ...options, headers });
}

async function main() {
  const config = parseArgs();
  console.log(`\n🔍 [1/5] Iniciando engenharia reversa para o ID: ${config.id}...`);

  // 1. Tentar obter dados do projeto
  let projectName = 'lottie-export';
  let artboardId = config.explicitArtboardId || config.id;
  let cdnHash = null;

  try {
    const projRes = await fetchFresh(`https://api.lottielab.com/api/v1/projects/${config.id}`);
    if (projRes.ok) {
      const projData = await projRes.json();
      projectName = (projData.name || 'lottie-animation').toLowerCase().replace(/[^a-z0-9_-]/g, '-').replace(/-+/g, '-');
      console.log(`  ✓ Projeto encontrado: "${projData.name}"`);

      if (!config.explicitArtboardId && projData.pages && projData.pages.length > 0) {
        const pageId = projData.pages[0].id;
        const pageRes = await fetchFresh(`https://api.lottielab.com/api/v1/projects/${config.id}/pages/${pageId}`);
        if (pageRes.ok) {
          const pageData = await pageRes.json();
          if (pageData.artboards && pageData.artboards.length > 0) {
            artboardId = pageData.artboards[0].id;
            console.log(`  ✓ Artboard mapeado: ${artboardId}`);
          }
        }
      } else if (config.explicitArtboardId) {
        console.log(`  ✓ Artboard específico informado na URL: ${artboardId}`);
      }
    }
  } catch (e) {
    console.log(`  ⚠️ Aviso ao consultar projeto: ${e.message}`);
  }

  // 2. Obter hash CDN a partir da página pública de showcase
  console.log(`\n📦 [2/5] Buscando assets e metadados públicos do Lottie...`);
  try {
    const showRes = await fetchFresh(`https://www.lottielab.com/lottie/${artboardId}`);
    if (showRes.ok) {
      const html = await showRes.text();
      const match = html.match(/cdn\.lottielab\.com\/a\/l\/([a-zA-Z0-9]+)\.(html|json|gif|jpg)/);
      if (match) {
        cdnHash = match[1];
        console.log(`  ✓ Hash CDN identificada: ${cdnHash}`);
      }
    }
  } catch (e) {
    console.log(`  ⚠️ Aviso ao consultar showcase: ${e.message}`);
  }

  if (!cdnHash) {
    cdnHash = artboardId;
  }

  // 3. Baixar JSON vetorial
  console.log(`\n📥 [3/5] Baixando arquivo vetorial Lottie original...`);
  let lottieJson = null;

  // Tentativa 1: via CDN hash (com cache-busting)
  try {
    const r = await fetchFresh(`https://cdn.lottielab.com/a/l/${cdnHash}.json`);
    if (r.ok) lottieJson = await r.json();
  } catch (e) {}

  // Tentativa 2: via direct project ID
  if (!lottieJson || !lottieJson.layers) {
    try {
      const r = await fetchFresh(`https://api.lottielab.com/api/v1/lottie_files/${config.id}/json`);
      if (r.ok) {
        const j = await r.json();
        if (j && j.layers) lottieJson = j;
      }
    } catch (e) {}
  }

  if (!lottieJson || !lottieJson.layers) {
    console.log(`\n✨ Projeto em formato de Editor detectado! Alternando para o renderizador via Showcase Player...`);
    
    // Definir caminho de saída
    const outputMp4 = config.output 
      ? path.resolve(config.output)
      : path.resolve('images', `${projectName}.mp4`);

    await renderViaShowcase(artboardId, outputMp4, config.fps, config.crf, config.preview, projectName);
    process.exit(0);
  }

  // Remover marca d'água / camadas de watermark (Group Layer 8 com ind 12345679)
  const initialLayerCount = lottieJson.layers.length;
  lottieJson.layers = lottieJson.layers.filter(l => l.ind !== 12345679 && l.nm !== 'Group Layer 8');
  if (lottieJson.layers.length < initialLayerCount) {
    console.log(`  ✓ Camada de marca d'água ("Made with Lottielab") detectada e removida com sucesso!`);
  }

  let animWidth = lottieJson.w || 1800;
  let animHeight = lottieJson.h || 1060;
  if (animWidth % 2 !== 0) animWidth += 1;
  if (animHeight % 2 !== 0) animHeight += 1;
  const animFr = lottieJson.fr || 60;
  const animTotalFrames = lottieJson.op - lottieJson.ip || 356;
  const animDuration = animTotalFrames / animFr;

  console.log(`[META] ${JSON.stringify({ title: projectName, width: animWidth, height: animHeight, duration: Number(animDuration.toFixed(2)) })}`);
  console.log(`  ✓ Dimensões: ${animWidth}x${animHeight}`);
  console.log(`  ✓ Duração: ${animDuration.toFixed(2)}s (${animTotalFrames} frames originais)`);

  // Definir caminho de saída do vídeo
  const outputMp4 = config.output 
    ? path.resolve(config.output)
    : path.resolve('images', `${projectName}.mp4`);

  if (!fs.existsSync(path.dirname(outputMp4))) {
    fs.mkdirSync(path.dirname(outputMp4), { recursive: true });
  }

  // Salvar JSON se solicitado
  if (config.saveJson) {
    const outputJson = outputMp4.replace(/\.mp4$/i, '.json');
    fs.writeFileSync(outputJson, JSON.stringify(lottieJson, null, 2), 'utf8');
    console.log(`  ✓ Arquivo vetorial limpo salvo: ${outputJson}`);
  }

  // 4. Renderização Quadro a Quadro em Headless Chrome
  console.log(`\n🎬 [4/5] Renderizando animação a ${config.fps} FPS via Chrome Headless...`);

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lottie-render-'));
  const framesDir = path.join(tempDir, 'frames');
  fs.mkdirSync(framesDir, { recursive: true });

  // Criar HTML de renderização local
  const renderHtmlPath = path.join(tempDir, 'render.html');
  const jsonBlobStr = JSON.stringify(lottieJson);
  const renderHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    * { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0; overflow: hidden; background: #fafafa;
      width: ${animWidth}px; height: ${animHeight}px;
    }
    #lottie { width: ${animWidth}px; height: ${animHeight}px; }
  </style>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/bodymovin/5.12.2/lottie.min.js"></script>
</head>
<body>
  <div id="lottie"></div>
  <script>
    window.animData = ${jsonBlobStr};
    window.anim = lottie.loadAnimation({
      container: document.getElementById('lottie'),
      renderer: 'svg',
      loop: false,
      autoplay: false,
      animationData: window.animData
    });
    window.anim.addEventListener('DOMLoaded', () => {
      window.lottieReady = true;
    });
  </script>
</body>
</html>`;
  fs.writeFileSync(renderHtmlPath, renderHtml, 'utf8');

  // Subir mini servidor HTTP para o Chrome acessar os recursos
  const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(renderHtml);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const serverPort = server.address().port;

  // Localizar ou inicializar Chrome
  let cdpPort = null;
  let chromeProcess = null;

  // Verificar se o Chrome debug já está aberto na porta 9222
  try {
    const test = await fetch('http://127.0.0.1:9222/json/version', { signal: AbortSignal.timeout(600) });
    if (test.ok) {
      cdpPort = 9222;
      console.log('  ✓ Usando instância de Chrome CDP existente na porta 9222.');
    }
  } catch (e) {}

  let chromeUserDataDir = null;
  if (!cdpPort) {
    const chromeExe = findChrome();
    if (!chromeExe) {
      server.close();
      console.error('❌ Google Chrome não encontrado no sistema. Instale o Chrome para renderizar o vídeo.');
      process.exit(1);
    }
    chromeUserDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'chrome-prof-'));
    chromeProcess = spawn(chromeExe, [
      '--headless=new',
      '--remote-debugging-port=0',
      `--user-data-dir=${chromeUserDataDir}`,
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      'about:blank'
    ]);

    const portFile = path.join(chromeUserDataDir, 'DevToolsActivePort');
    for (let i = 0; i < 40; i++) {
      if (fs.existsSync(portFile)) {
        const lines = fs.readFileSync(portFile, 'utf8').trim().split('\n');
        cdpPort = parseInt(lines[0], 10);
        break;
      }
      await new Promise(r => setTimeout(r, 100));
    }
  }

  if (!cdpPort) {
    server.close();
    if (chromeProcess) chromeProcess.kill();
    console.error('❌ Falha ao iniciar comunicação CDP com o Chrome.');
    process.exit(1);
  }

  // Criar nova aba no navegador
  const newTab = await fetch(`http://127.0.0.1:${cdpPort}/json/new?http://127.0.0.1:${serverPort}`, { method: 'PUT' }).then(r => r.json());
  const wsUrl = newTab.webSocketDebuggerUrl;
  const ws = new WebSocket(wsUrl);

  let msgId = 1;
  function sendCdp(method, params = {}) {
    return new Promise((resolve) => {
      const id = msgId++;
      const handler = (event) => {
        const data = JSON.parse(event.data);
        if (data.id === id) {
          ws.removeEventListener('message', handler);
          resolve(data.result);
        }
      };
      ws.addEventListener('message', handler);
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  await new Promise(r => ws.addEventListener('open', r));

  await sendCdp('Emulation.setDeviceMetricsOverride', {
    width: animWidth,
    height: animHeight,
    deviceScaleFactor: 1,
    mobile: false
  });

  // Aguardar animação carregar
  for (let i = 0; i < 50; i++) {
    await new Promise(r => setTimeout(r, 150));
    const res = await sendCdp('Runtime.evaluate', { expression: 'window.lottieReady ? 1 : 0' });
    if (res.result?.value === 1) break;
  }

  const targetFrames = Math.round(animDuration * config.fps);
  const startRenderTime = Date.now();
  const imgExt = config.preview ? 'jpg' : 'png';

  for (let i = 0; i < targetFrames; i++) {
    const lottieFrame = (i / targetFrames) * animTotalFrames;
    await sendCdp('Runtime.evaluate', {
      expression: `window.anim.goToAndStop(${lottieFrame}, true)`
    });

    const shot = await sendCdp('Page.captureScreenshot', config.preview ? { format: 'jpeg', quality: 82 } : { format: 'png' });
    const buffer = Buffer.from(shot.data, 'base64');
    fs.writeFileSync(path.join(framesDir, `frame_${String(i).padStart(4, '0')}.${imgExt}`), buffer);

    if (i % 25 === 0 || i === targetFrames - 1) {
      const percent = Math.round(((i + 1) / targetFrames) * 100);
      const elapsed = ((Date.now() - startRenderTime) / 1000).toFixed(1);
      process.stdout.write(`\r  Progresso: ${i + 1}/${targetFrames} quadros (${percent}%) [${elapsed}s]`);
    }
  }
  console.log('\n  ✓ Todos os quadros foram extraídos em máxima resolução.');

  // Fechar aba e processos do Chrome
  ws.close();
  await fetch(`http://127.0.0.1:${cdpPort}/json/close/${newTab.id}`).catch(() => {});
  server.close();

  if (chromeProcess) {
    chromeProcess.kill();
    // Limpeza suave do perfil temporário
    setTimeout(() => {
      try { fs.rmSync(chromeUserDataDir, { recursive: true, force: true }); } catch (e) {}
    }, 1500);
  }

  // 5. Compilação com ffmpeg
  console.log(`\n🎞️ [5/5] Montando arquivo MP4 com ffmpeg (CRF: ${config.crf}, FPS: ${config.fps})...`);
  const inputPattern = path.join(framesDir, `frame_%04d.${imgExt}`);

  const ffmpegArgs = [
    '-y',
    '-framerate', String(config.fps),
    '-i', inputPattern,
    '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2',
    '-c:v', 'libx264',
    '-preset', config.preview ? 'ultrafast' : 'slow',
    '-crf', String(config.crf),
    '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    outputMp4
  ];

  await new Promise((resolve, reject) => {
    const ff = spawn('ffmpeg', ffmpegArgs);
    let stderr = '';
    ff.stderr.on('data', d => { stderr += d.toString(); });
    ff.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg retornou código de erro: ${code}\n${stderr.trim()}`));
    });
  });

  const stats = fs.statSync(outputMp4);
  const sizeMb = (stats.size / 1024 / 1024).toFixed(2);

  // Limpeza de frames
  if (!config.keepFrames) {
    try { fs.rmSync(tempDir, { recursive: true, force: true }); } catch (e) {}
  } else {
    console.log(`  ✓ Frames PNG mantidos em: ${framesDir}`);
  }

  console.log(`
===========================================================
  🎉 CONCLUÍDO COM SUCESSO!
===========================================================
  📁 Vídeo gerado: ${outputMp4}
  📊 Tamanho:      ${sizeMb} MB
  📐 Resolução:    ${animWidth}x${animHeight}
  ⏱️ Duração:      ${animDuration.toFixed(2)}s (${config.fps} FPS)
===========================================================
`);
}

async function renderViaShowcase(artId, outputPath, fps = 60, crf = 16, preview = false, projectName = 'lottie') {
  const chromeExe = findChrome();
  if (!chromeExe) {
    console.error('❌ Google Chrome não encontrado no sistema.');
    process.exit(1);
  }

  const chromeUserDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'chrome-render-'));
  const chromeProcess = spawn(chromeExe, [
    '--headless=new',
    '--remote-debugging-port=0',
    `--user-data-dir=${chromeUserDataDir}`,
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    'about:blank'
  ]);

  const portFile = path.join(chromeUserDataDir, 'DevToolsActivePort');
  let cdpPort = null;
  for (let i = 0; i < 40; i++) {
    if (fs.existsSync(portFile)) {
      try {
        const lines = fs.readFileSync(portFile, 'utf8').trim().split('\n');
        if (lines.length > 0 && lines[0]) {
          cdpPort = parseInt(lines[0], 10);
          break;
        }
      } catch (e) {}
    }
    await new Promise(r => setTimeout(r, 100));
  }

  if (!cdpPort) {
    chromeProcess.kill();
    console.error('❌ Falha ao iniciar comunicação com o Chrome.');
    process.exit(1);
  }

  // Abre uma aba em branco para poder injetar o script de controle de tempo ANTES da página carregar
  const targetUrl = `https://www.lottielab.com/lottie/${artId}?_t=${Date.now()}`;
  const newTab = await fetch(`http://127.0.0.1:${cdpPort}/json/new`, { method: 'PUT' }).then(r => r.json());
  const ws = new WebSocket(newTab.webSocketDebuggerUrl);

  let msgId = 1;
  function sendCdp(method, params = {}) {
    return new Promise((resolve) => {
      const id = msgId++;
      const handler = (event) => {
        const data = JSON.parse(event.data);
        if (data.id === id) {
          ws.removeEventListener('message', handler);
          resolve(data.result);
        }
      };
      ws.addEventListener('message', handler);
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  await new Promise(r => ws.addEventListener('open', r));

  // Desativa cache completamente no Chrome Headless para sempre carregar a versão mais recente
  await sendCdp('Network.enable');
  await sendCdp('Network.setCacheDisabled', { cacheDisabled: true });

  // Habilita o domínio Page (necessário para addScriptToEvaluateOnNewDocument e Page.navigate)
  await sendCdp('Page.enable');

  // Injeta o hijack de tempo ANTES do JS da página ser executado.
  // Isso garante que o engine do Lottielab use nossa versão controlada de
  // performance.now() e requestAnimationFrame() desde a inicialização.
  await sendCdp('Page.addScriptToEvaluateOnNewDocument', {
    source: `
      (function() {
        // Tempo simulado começa no tempo real atual para evitar problemas de inicialização
        var __simTime = performance.now();
        // Fila de callbacks do requestAnimationFrame
        var __rafQueue = [];
        var __rafIdCounter = 0;

        // Substitui performance.now() pelo tempo simulado
        performance.now = function() { return __simTime; };

        // Substitui requestAnimationFrame para acumular callbacks na fila
        window.requestAnimationFrame = function(cb) {
          var id = ++__rafIdCounter;
          __rafQueue.push({ id: id, cb: cb });
          return id;
        };

        // Substitui cancelAnimationFrame
        window.cancelAnimationFrame = function(id) {
          for (var i = 0; i < __rafQueue.length; i++) {
            if (__rafQueue[i] && __rafQueue[i].id === id) {
              __rafQueue[i] = null;
              break;
            }
          }
        };

        // Função chamada pelo extrator para avançar exatamente um frame
        // deltaMs = 1000/fps (ex: 16.667ms para 60fps)
        window.__stepFrame = function(deltaMs) {
          __simTime += deltaMs;
          var t = __simTime;
          var cbs = __rafQueue.splice(0);
          var ran = 0;
          for (var i = 0; i < cbs.length; i++) {
            if (cbs[i] && cbs[i].cb) {
              try { cbs[i].cb(t); } catch(e) {}
              ran++;
            }
          }
          return { cbsRun: ran, time: t };
        };
      })();
    `
  });

  // Navega para a URL do showcase APÓS a injeção do script de controle de tempo
  await sendCdp('Page.navigate', { url: targetUrl });

  console.log('⏳ Carregando animação no player vetorial...');
  let animReady = false;
  for (let s = 1; s <= 30; s++) {
    await new Promise(r => setTimeout(r, 1000));
    const chk = await sendCdp('Runtime.evaluate', {
      expression: `(() => {
        const svgs = Array.from(document.querySelectorAll('svg'));
        return svgs.some(s => {
          const vb = (s.getAttribute('viewBox') || '').split(' ');
          const w = parseInt(vb[2], 10) || 0;
          const h = parseInt(vb[3], 10) || 0;
          return w >= 200 && h >= 200;
        });
      })()`,
      returnByValue: true
    });
    if (chk.result?.value) {
      console.log(`  ✓ Player carregado com sucesso (${s}s)!`);
      animReady = true;
      break;
    }
  }

  if (!animReady) {
    chromeProcess.kill();
    throw new Error('Tempo limite excedido aguardando o carregamento da animação no Lottielab.');
  }

  // Obter dimensões reais e isolar apenas o SVG da animação
  const meta = await sendCdp('Runtime.evaluate', {
    expression: `
      (() => {
        const svgs = Array.from(document.querySelectorAll('svg'));
        const svg = svgs.find(s => {
          const vb = (s.getAttribute('viewBox') || '').split(' ');
          const w = parseInt(vb[2], 10) || 0;
          const h = parseInt(vb[3], 10) || 0;
          return w >= 200 && h >= 200;
        });

        if (!svg) return { error: 'SVG de animação não encontrado' };

        const box = svg.getAttribute('viewBox').split(' ');
        let w = parseInt(box[2], 10) || 1200;
        let h = parseInt(box[3], 10) || 1200;
        if (w % 2 !== 0) w += 1;
        if (h % 2 !== 0) h += 1;

        // Detectar duração se houver no texto do player (ex: 0.00 / 10.00)
        let dur = 10;
        const bodyText = document.body.innerText || '';
        const match = bodyText.match(/([0-9]+\\.[0-9]+)\\s*\\/\\s*([0-9]+\\.[0-9]+)/);
        if (match && match[2]) {
          dur = parseFloat(match[2]);
        }

        // Mover o SVG diretamente para a raiz do body e ocultar todos os outros elementos do body
        document.body.appendChild(svg);
        Array.from(document.body.children).forEach(el => {
          if (el !== svg) el.style.display = 'none';
        });

        document.body.style.margin = '0';
        document.body.style.padding = '0';
        document.body.style.overflow = 'hidden';
        document.body.style.background = '#000000';

        svg.style.position = 'fixed';
        svg.style.top = '0';
        svg.style.left = '0';
        svg.style.width = w + 'px';
        svg.style.height = h + 'px';
        svg.style.zIndex = '9999999';
        svg.style.background = '#000000';

        return { w, h, duration: dur };
      })()
    `,
    returnByValue: true
  });

  if (!meta.result?.value || meta.result.value.error || !meta.result.value.w || meta.result.value.w < 200) {
    chromeProcess.kill();
    throw new Error('Falha ao obter dimensões válidas da animação: ' + JSON.stringify(meta.result?.value));
  }

  const animW = meta.result.value.w;
  const animH = meta.result.value.h;
  const duration = meta.result.value.duration || 10;
  const totalFrames = Math.round(duration * fps);
  const imgExt = preview ? 'jpg' : 'png';

  console.log(`[META] ${JSON.stringify({ title: projectName, width: animW, height: animH, duration: Number(duration.toFixed(2)) })}`);
  console.log(`  ✓ Resolução detectada: ${animW}x${animH}`);
  console.log(`  ✓ Duração: ${duration}s (${totalFrames} quadros a ${fps} FPS)`);

  await sendCdp('Emulation.setDeviceMetricsOverride', {
    width: animW,
    height: animH,
    deviceScaleFactor: 1,
    mobile: false
  });

  const tempFramesDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lottie-showcase-frames-'));
  console.log(`\n🎬 Extraindo ${totalFrames} quadros em altíssima definição...`);
  const frameIntervalMs = 1000 / fps;
  const startTime = Date.now();

  for (let f = 0; f < totalFrames; f++) {
    // Avança o tempo simulado exatamente um frame antes de capturar o screenshot.
    // Isso garante que cada frame capturado corresponda ao instante correto na animação,
    // independente do tempo real gasto pelo screenshot (que pode ser ~100ms+).
    await sendCdp('Runtime.evaluate', {
      expression: `window.__stepFrame(${frameIntervalMs})`,
      returnByValue: true
    });

    const shot = await sendCdp('Page.captureScreenshot', preview ? { format: 'jpeg', quality: 82 } : { format: 'png' });
    const buffer = Buffer.from(shot.data, 'base64');
    fs.writeFileSync(path.join(tempFramesDir, `frame_${String(f).padStart(4, '0')}.${imgExt}`), buffer);

    if (f % 25 === 0 || f === totalFrames - 1) {
      const pct = Math.round(((f + 1) / totalFrames) * 100);
      const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
      process.stdout.write(`\r  Progresso: ${f + 1}/${totalFrames} quadros (${pct}%) [${elapsed}s]`);
    }
  }

  console.log('\n  ✓ Todos os quadros foram extraídos!');

  ws.close();
  chromeProcess.kill();

  console.log(`\n🎞️ [5/5] Compilando arquivo MP4 final com FFmpeg...`);
  const inputPattern = path.join(tempFramesDir, `frame_%04d.${imgExt}`);
  const dir = path.dirname(outputPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  const ffmpegArgs = [
    '-y',
    '-framerate', String(fps),
    '-i', inputPattern,
    '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2',
    '-c:v', 'libx264',
    '-preset', preview ? 'ultrafast' : 'slow',
    '-crf', String(crf),
    '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    outputPath
  ];

  await new Promise((resolve, reject) => {
    const ff = spawn('ffmpeg', ffmpegArgs);
    let stderr = '';
    ff.stderr.on('data', d => { stderr += d.toString(); });
    ff.on('close', code => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg retornou erro: ${code}\n${stderr.trim()}`));
    });
  });

  try { fs.rmSync(tempFramesDir, { recursive: true, force: true }); } catch (e) {}
  try { fs.rmSync(chromeUserDataDir, { recursive: true, force: true }); } catch (e) {}

  const stats = fs.statSync(outputPath);
  const sizeMb = (stats.size / 1024 / 1024).toFixed(2);

  console.log(`
==========================================================
  🎉 CONCLUÍDO COM SUCESSO!
==========================================================
  📁 Vídeo gerado: ${outputPath}
  📊 Tamanho:      ${sizeMb} MB
  📐 Resolução:    ${animW}x${animH}
  ⏱️ Duração:      ${duration}s (${fps} FPS)
==========================================================
`);
}

main().catch(err => {
  console.error('\n❌ Erro durante a execução:', err);
  process.exit(1);
});

