const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, exec } = require('child_process');
const { renderJitter } = require('../../scripts/extract-jitter.js');

process.on('uncaughtException', (err) => {
  try { fs.appendFileSync(path.join(__dirname, 'server.log'), `[UNCAUGHT] ${err.stack}\n`); } catch(e){}
  process.exit(1);
});

process.on('exit', (code) => {
  try { fs.appendFileSync(path.join(__dirname, 'server.log'), `[NODE EXIT] code: ${code}\n`); } catch(e){}
});


const PORT = process.env.PORT || 45678;
const BASE_DIR = path.resolve(__dirname, '..', '..');
const IMAGES_DIR = path.join(BASE_DIR, 'images');
const EXPORTS_DIR = path.join(BASE_DIR, 'exports');

if (!fs.existsSync(IMAGES_DIR)) {
  fs.mkdirSync(IMAGES_DIR, { recursive: true });
}
if (!fs.existsSync(EXPORTS_DIR)) {
  fs.mkdirSync(EXPORTS_DIR, { recursive: true });
}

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

// Servidor de aplicação
const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url, `http://${req.headers.host}`);
  const pathname = parsedUrl.pathname;

  // Servir arquivos estáticos do frontend
  if (pathname === '/' || pathname === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(fs.readFileSync(path.join(__dirname, 'public', 'index.html')));
  }

  if (pathname === '/style.css') {
    res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8' });
    return res.end(fs.readFileSync(path.join(__dirname, 'public', 'style.css')));
  }

  if (pathname === '/app.js') {
    res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
    return res.end(fs.readFileSync(path.join(__dirname, 'public', 'app.js')));
  }

  // Servir vídeos gerados da pasta images/
  if (pathname.startsWith('/images/')) {
    const filename = path.basename(pathname);
    const filePath = path.join(IMAGES_DIR, filename);
    if (fs.existsSync(filePath)) {
      res.writeHead(200, { 'Content-Type': 'video/mp4' });
      return fs.createReadStream(filePath).pipe(res);
    }
  }

  // Servir vídeos exportados da pasta exports/ (Jitter e outros)
  if (pathname.startsWith('/exports/')) {
    const filename = path.basename(pathname);
    const filePath = path.join(EXPORTS_DIR, filename);
    if (fs.existsSync(filePath)) {
      res.writeHead(200, { 'Content-Type': 'video/mp4' });
      return fs.createReadStream(filePath).pipe(res);
    }
  }

  // Servir qualquer vídeo local pelo caminho completo
  if (pathname === '/api/video') {
    const filePath = parsedUrl.searchParams.get('path') || '';
    if (filePath && fs.existsSync(filePath)) {
      res.writeHead(200, { 'Content-Type': 'video/mp4' });
      return fs.createReadStream(filePath).pipe(res);
    }
    res.writeHead(404);
    return res.end('Video not found');
  }

  // API: Retornar pastas padrão do sistema
  if (pathname === '/api/paths') {
    const userProfile = process.env.USERPROFILE || os.homedir();
    const oneDrive = process.env.OneDrive || path.join(userProfile, 'OneDrive');
    let desktop = path.join(userProfile, 'Desktop');
    if (fs.existsSync(path.join(oneDrive, 'Área de Trabalho'))) desktop = path.join(oneDrive, 'Área de Trabalho');
    else if (fs.existsSync(path.join(oneDrive, 'Desktop'))) desktop = path.join(oneDrive, 'Desktop');
    const downloads = path.join(userProfile, 'Downloads');

    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({
      ok: true,
      exports: EXPORTS_DIR,
      desktop,
      downloads
    }));
  }

  // API: Abrir seletor de pasta nativo do Windows
  if (pathname === '/api/browse-folder') {
    const psScript = `Add-Type -AssemblyName System.Windows.Forms; $f = New-Object System.Windows.Forms.FolderBrowserDialog; $f.Description = 'Selecione a pasta onde deseja salvar o vídeo MP4:'; $f.ShowNewFolderButton = $true; if ($f.ShowDialog() -eq 'OK') { Write-Output $f.SelectedPath }`;
    exec(`powershell -NoProfile -Sta -Command "${psScript}"`, (err, stdout) => {
      const selected = (stdout || '').trim();
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: !!selected, folder: selected }));
    });
    return;
  }

  // API: Healthcheck
  if (pathname === '/api/health' || pathname === '/api/ping') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ ok: true, status: 'running' }));
  }

  // API: Encerramento gracioso ao fechar o app
  if (pathname === '/api/shutdown') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true }));
    setTimeout(() => {
      console.log('App fechado pelo usuário. Encerrando servidor.');
      process.exit(0);
    }, 300);
    return;
  }

  // API: Inspecionar Projeto
  if (pathname === '/api/inspect') {
    const targetUrl = parsedUrl.searchParams.get('url') || '';
    const uuidMatch = targetUrl.match(/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}/i);

    if (!uuidMatch) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ ok: false, error: 'URL ou ID inválido' }));
    }

    const projectId = uuidMatch[0];
    try {
      let projectName = 'lottie-animation';
      let artboardId = projectId;
      let cdnHash = null;

      // 1. Consultar projeto (com cache-busting)
      const ts = Date.now();
      const noCacheHeaders = { 'Cache-Control': 'no-cache, no-store, must-revalidate', 'Pragma': 'no-cache' };
      const projRes = await fetch(`https://api.lottielab.com/api/v1/projects/${projectId}?_t=${ts}`, { headers: noCacheHeaders });
      if (projRes.ok) {
        const projData = await projRes.json();
        projectName = projData.name || 'lottie-animation';
        if (projData.pages && projData.pages.length > 0) {
          const pageRes = await fetch(`https://api.lottielab.com/api/v1/projects/${projectId}/pages/${projData.pages[0].id}?_t=${ts}`, { headers: noCacheHeaders });
          if (pageRes.ok) {
            const pageData = await pageRes.json();
            if (pageData.artboards && pageData.artboards.length > 0) {
              artboardId = pageData.artboards[0].id;
            }
          }
        }
      }

      // 2. Consultar showcase para obter CDN hash
      const showRes = await fetch(`https://www.lottielab.com/lottie/${artboardId}?_t=${ts}`, { headers: noCacheHeaders });
      if (showRes.ok) {
        const html = await showRes.text();
        const match = html.match(/cdn\.lottielab\.com\/a\/l\/([a-zA-Z0-9]+)\.(html|json|gif|jpg)/);
        if (match) cdnHash = match[1];
      }

      if (!cdnHash) cdnHash = artboardId;

      // 3. Obter JSON (priorizando API ao vivo sobre CDN cacheado)
      let lottie = null;
      try {
        const r = await fetch(`https://api.lottielab.com/api/v1/lottie_files/${artboardId}/json?_t=${ts}`, { headers: noCacheHeaders });
        if (r.ok) lottie = await r.json();
      } catch (e) {}

      if (!lottie || !lottie.layers) {
        try {
          const r = await fetch(`https://cdn.lottielab.com/a/l/${cdnHash}.json?_t=${ts}`, { headers: noCacheHeaders });
          if (r.ok) lottie = await r.json();
        } catch (e) {}
      }

      if (!lottie || !lottie.layers) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ ok: false, error: 'Não foi possível obter dados vetoriais deste projeto.' }));
      }

      // Remover watermark se presente
      lottie.layers = lottie.layers.filter(l => l.ind !== 12345679 && l.nm !== 'Group Layer 8');

      const width = lottie.w || 1800;
      const height = lottie.h || 1060;
      const fr = lottie.fr || 60;
      const totalFrames = lottie.op - lottie.ip || 356;
      const duration = totalFrames / fr;

      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({
        ok: true,
        id: projectId,
        artboardId,
        cdnHash,
        projectName,
        width,
        height,
        duration,
        totalFrames,
        lottie
      }));
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ ok: false, error: e.message }));
    }
  }

  // API: Extrair Vídeo com streaming de progresso (SSE)
  if (pathname === '/api/extract-stream') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive'
    });

    const sendSSE = (data) => {
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    };

    const cdnHash = parsedUrl.searchParams.get('cdnHash');
    const artboardId = parsedUrl.searchParams.get('artboardId');
    const fps = parseInt(parsedUrl.searchParams.get('fps') || '60', 10);
    const crf = parseInt(parsedUrl.searchParams.get('crf') || '16', 10);
    let filename = parsedUrl.searchParams.get('filename') || 'video.mp4';
    if (!filename.endsWith('.mp4')) filename += '.mp4';
    const removeWatermark = parsedUrl.searchParams.get('removeWatermark') !== 'false';

    try {
      sendSSE({ type: 'progress', percent: 5, step: 'Baixando asset Lottie...' });

      // Obter JSON
      let lottieJson = null;
      try {
        const r = await fetch(`https://cdn.lottielab.com/a/l/${cdnHash}.json`);
        if (r.ok) lottieJson = await r.json();
      } catch (e) {}

      if (!lottieJson) {
        const r = await fetch(`https://api.lottielab.com/api/v1/lottie_files/${artboardId}/json`);
        if (r.ok) lottieJson = await r.json();
      }

      if (!lottieJson || !lottieJson.layers) {
        sendSSE({ type: 'error', error: 'Dados Lottie não encontrados.' });
        return res.end();
      }

      if (removeWatermark) {
        lottieJson.layers = lottieJson.layers.filter(l => l.ind !== 12345679 && l.nm !== 'Group Layer 8');
      }

      let animWidth = lottieJson.w || 1800;
      let animHeight = lottieJson.h || 1060;
      if (animWidth % 2 !== 0) animWidth += 1;
      if (animHeight % 2 !== 0) animHeight += 1;
      const animFr = lottieJson.fr || 60;
      const animTotalFrames = lottieJson.op - lottieJson.ip || 356;
      const animDuration = animTotalFrames / animFr;

      // Salvar JSON limpo na pasta images
      const outputJsonPath = path.join(IMAGES_DIR, filename.replace(/\.mp4$/i, '.json'));
      fs.writeFileSync(outputJsonPath, JSON.stringify(lottieJson, null, 2), 'utf8');

      // Setup pasta temporária para renderização
      const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lottie-web-'));
      const framesDir = path.join(tempDir, 'frames');
      fs.mkdirSync(framesDir, { recursive: true });

      sendSSE({ type: 'progress', percent: 10, step: 'Inicializando Chrome Headless...' });

      // Mini servidor temporário para Chrome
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
    window.anim = lottie.loadAnimation({
      container: document.getElementById('lottie'),
      renderer: 'svg',
      loop: false,
      autoplay: false,
      animationData: ${JSON.stringify(lottieJson)}
    });
    window.anim.addEventListener('DOMLoaded', () => { window.lottieReady = true; });
  </script>
</body>
</html>`;

      const miniServer = http.createServer((q, s) => {
        s.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        s.end(renderHtml);
      });
      await new Promise(r => miniServer.listen(0, '127.0.0.1', r));
      const miniPort = miniServer.address().port;

      // Conectar Chrome
      let cdpPort = null;
      let chromeProcess = null;
      let chromeUserDataDir = null;

      // Tentar usar Chrome na porta 9222 se já existir
      try {
        const test = await fetch('http://127.0.0.1:9222/json/version', { signal: AbortSignal.timeout(600) });
        if (test.ok) cdpPort = 9222;
      } catch (e) {}

      if (!cdpPort) {
        const chromeExe = findChrome();
        if (!chromeExe) {
          miniServer.close();
          sendSSE({ type: 'error', error: 'Google Chrome não foi encontrado no seu PC.' });
          return res.end();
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

      const newTab = await fetch(`http://127.0.0.1:${cdpPort}/json/new?http://127.0.0.1:${miniPort}`, { method: 'PUT' }).then(r => r.json());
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

      await sendCdp('Emulation.setDeviceMetricsOverride', {
        width: animWidth,
        height: animHeight,
        deviceScaleFactor: 1,
        mobile: false
      });

      // Aguardar Lottie pronto
      for (let i = 0; i < 50; i++) {
        await new Promise(r => setTimeout(r, 150));
        const check = await sendCdp('Runtime.evaluate', { expression: 'window.lottieReady ? 1 : 0' });
        if (check.result?.value === 1) break;
      }

      const targetFrames = Math.round(animDuration * fps);

      for (let i = 0; i < targetFrames; i++) {
        const lottieFrame = (i / targetFrames) * animTotalFrames;
        await sendCdp('Runtime.evaluate', {
          expression: `window.anim.goToAndStop(${lottieFrame}, true)`
        });

        const shot = await sendCdp('Page.captureScreenshot', { format: 'png' });
        const buffer = Buffer.from(shot.data, 'base64');
        fs.writeFileSync(path.join(framesDir, `frame_${String(i).padStart(4, '0')}.png`), buffer);

        const percent = Math.min(90, Math.round(15 + ((i + 1) / targetFrames) * 75));
        sendSSE({
          type: 'progress',
          percent: percent,
          step: `Renderizando quadro ${i + 1} de ${targetFrames} (${animWidth}x${animHeight})...`
        });
      }

      ws.close();
      await fetch(`http://127.0.0.1:${cdpPort}/json/close/${newTab.id}`).catch(() => {});
      miniServer.close();

      if (chromeProcess) {
        chromeProcess.kill();
        setTimeout(() => {
          try { fs.rmSync(chromeUserDataDir, { recursive: true, force: true }); } catch (e) {}
        }, 1500);
      }

      // 5. Compilar com ffmpeg
      sendSSE({ type: 'progress', percent: 92, step: 'Montando vídeo com ffmpeg H.264...' });

      const customFolder = parsedUrl.searchParams.get('folder') || EXPORTS_DIR;
      if (!fs.existsSync(customFolder)) {
        fs.mkdirSync(customFolder, { recursive: true });
      }
      const outputMp4Path = path.join(customFolder, filename);
      const inputPattern = path.join(framesDir, 'frame_%04d.png');

      const ffmpegArgs = [
        '-y',
        '-framerate', String(fps),
        '-i', inputPattern,
        '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2',
        '-c:v', 'libx264',
        '-preset', 'slow',
        '-crf', String(crf),
        '-pix_fmt', 'yuv420p',
        '-movflags', '+faststart',
        outputMp4Path
      ];

      await new Promise((resolve, reject) => {
        const ff = spawn('ffmpeg', ffmpegArgs);
        let stderr = '';
        ff.stderr.on('data', d => { stderr += d.toString(); });
        ff.on('close', (code) => {
          if (code === 0) resolve();
          else reject(new Error(`ffmpeg retornou código ${code}: ${stderr.trim()}`));
        });
      });

      const stats = fs.statSync(outputMp4Path);
      const sizeMb = (stats.size / 1024 / 1024).toFixed(2);

      try { fs.rmSync(tempDir, { recursive: true, force: true }); } catch (e) {}

      sendSSE({
        type: 'complete',
        filename: filename,
        videoUrl: `/api/video?path=${encodeURIComponent(outputMp4Path)}`,
        localPath: outputMp4Path,
        sizeMb: sizeMb,
        width: animWidth,
        height: animHeight,
        fps: fps
      });
      res.end();

    } catch (err) {
      sendSSE({ type: 'error', error: err.message });
      res.end();
    }
    return;
  }

  // API: Abrir Pasta no Windows Explorer
  if (pathname === '/api/open-folder') {
    const file = parsedUrl.searchParams.get('file') || IMAGES_DIR;
    exec(`explorer.exe /select,"${file}"`);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ ok: true }));
  }

  // API: Extrair Vídeo do Jitter.video com streaming de progresso (SSE)
  if (pathname === '/api/extract-jitter') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive'
    });

    const sendSSE = (data) => {
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    };

    const jitterUrl = parsedUrl.searchParams.get('url') || '';
    const isPreview = parsedUrl.searchParams.get('preview') === 'true';
    const fps = isPreview ? 18 : parseInt(parsedUrl.searchParams.get('fps') || '60', 10);
    const crf = isPreview ? 24 : parseInt(parsedUrl.searchParams.get('crf') || '16', 10);
    let filename = parsedUrl.searchParams.get('filename') || 'jitter-export.mp4';
    if (!filename.endsWith('.mp4')) filename += '.mp4';

    if (!jitterUrl || !jitterUrl.includes('jitter.video')) {
      sendSSE({ type: 'error', error: 'URL do Jitter.video inválida ou ausente.' });
      return res.end();
    }

    // Extrair fileId e nodeId da URL
    let fileId = '';
    let nodeId = '';
    try {
      const u = new URL(jitterUrl);
      fileId = u.searchParams.get('id') || '';
      nodeId = u.searchParams.get('nodeId') || '';
    } catch (e) {}

    const customFolder = isPreview ? os.tmpdir() : (parsedUrl.searchParams.get('folder') || EXPORTS_DIR);
    if (!fs.existsSync(customFolder)) {
      fs.mkdirSync(customFolder, { recursive: true });
    }
    const outputMp4 = path.join(customFolder, isPreview ? `jitter-preview-${Date.now()}.mp4` : filename);

    const config = {
      input: jitterUrl,
      fileId,
      nodeId,
      output: outputMp4,
      fps,
      crf,
      preview: isPreview
    };

    try {
      sendSSE({ type: 'progress', percent: 5, step: 'Iniciando Chrome e abrindo projeto Jitter...' });

      const result = await renderJitter(config, (evt) => {
        if (evt.type === 'progress') {
          const percent = typeof evt.percent === 'number' ? evt.percent : 20;
          sendSSE({ type: 'progress', percent, step: evt.step || 'Processando...' });
        }
      });

      sendSSE({ type: 'progress', percent: 98, step: 'Finalizando arquivo MP4...' });

      sendSSE({
        type: 'complete',
        filename: filename,
        videoUrl: `/api/video?path=${encodeURIComponent(outputMp4)}`,
        localPath: outputMp4,
        sizeMb: result.sizeMb,
        width: result.width,
        height: result.height,
        fps: fps,
        duration: result.duration,
        title: result.title
      });
      res.end();

    } catch (err) {
      sendSSE({ type: 'error', error: err.message });
      res.end();
    }
    return;
  }

  res.writeHead(404);
  res.end('Not Found');
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Lottielab Studio Extractor rodando em: http://127.0.0.1:${PORT}`);
});
