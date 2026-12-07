#!/usr/bin/env node
/**
 * Jitter Video Extractor (Engenharia Reversa Automatizada - Frame-a-Frame Lossless)
 * Extrai apenas o Scene (Artboard) do Jitter.video em resolução nativa 1:1 (MP4 H.264)
 *
 * Uso:
 *   node scripts/extract-jitter.js <url_ou_id> [caminho_saida.mp4] [opções]
 */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');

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
  Jitter Video Extractor (Engenharia Reversa Automatizada)
===========================================================

Uso:
  node scripts/extract-jitter.js <url_ou_id> [caminho_saida.mp4] [opções]

Opções:
  --fps <numero>       Taxa de quadros do vídeo final (Padrão: 60)
  --crf <numero>       Qualidade H.264: 0=sem perdas, 16=altíssima, 23=normal (Padrão: 16)
`);
    process.exit(0);
  }

  let input = null;
  let output = null;
  let fps = 60;
  let crf = 16;
  let preview = false;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--preview') {
      preview = true;
    } else if (arg === '--fps' && args[i + 1]) {
      fps = parseInt(args[++i], 10);
    } else if (arg.startsWith('--fps=')) {
      fps = parseInt(arg.split('=')[1], 10);
    } else if (arg === '--crf' && args[i + 1]) {
      crf = parseInt(args[++i], 10);
    } else if (arg.startsWith('--crf=')) {
      crf = parseInt(arg.split('=')[1], 10);
    } else if (!input) {
      input = arg;
    } else if (!output) {
      output = arg;
    }
  }

  if (preview) {
    fps = 18;
    crf = 24;
  }

  let fileId = null;
  let nodeId = null;
  if (input.includes('jitter.video')) {
    try {
      const u = new URL(input);
      fileId = u.searchParams.get('id');
      nodeId = u.searchParams.get('nodeId');
    } catch (e) {}
  }
  if (!fileId) {
    const idMatch = input.match(/[a-zA-Z0-9_-]{20,30}/);
    fileId = idMatch ? idMatch[0] : input;
  }

  return { input, fileId, nodeId, output, fps, crf, preview };
}

async function renderJitter(config, onProgress) {
  const chromeExe = findChrome();
  if (!chromeExe) {
    throw new Error('Google Chrome não encontrado no sistema.');
  }

  const log = (msg, pct) => {
    console.log(msg);
    if (onProgress) onProgress({ type: 'progress', percent: pct || 15, step: msg.replace(/^\s+/, '') });
  };

  log(`🔍 [1/4] Abrindo projeto Jitter (${config.fileId})...`, 8);

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jitter-frames-'));
  const framesDir = path.join(tempDir, 'frames');
  fs.mkdirSync(framesDir, { recursive: true });

  const chromeUserDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'chrome-jitter-run-'));
  const chromeProcess = spawn(chromeExe, [
    '--headless=new',
    '--remote-debugging-port=0',
    `--user-data-dir=${chromeUserDataDir}`,
    '--window-size=1920,1080',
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
    throw new Error('Não foi possível iniciar a porta de depuração do Chrome.');
  }

  const targetUrl = config.input.startsWith('http')
    ? config.input
    : `https://jitter.video/file/?id=${config.fileId}${config.nodeId ? `&nodeId=${config.nodeId}` : ''}`;

  const newTab = await fetch(`http://127.0.0.1:${cdpPort}/json/new?${encodeURIComponent(targetUrl)}`, { method: 'PUT' }).then(r => r.json());
  const ws = new WebSocket(newTab.webSocketDebuggerUrl);

  let msgId = 1;
  function sendCdp(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = msgId++;
      const timeout = setTimeout(() => {
        ws.removeEventListener('message', handler);
        reject(new Error(`Timeout CDP no método ${method}`));
      }, 30000);
      const handler = (event) => {
        const data = JSON.parse(event.data);
        if (data.id === id) {
          clearTimeout(timeout);
          ws.removeEventListener('message', handler);
          if (data.error) reject(new Error(data.error.message));
          else resolve(data.result);
        }
      };
      ws.addEventListener('message', handler);
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  await new Promise(r => ws.addEventListener('open', r));

  await sendCdp('Network.enable');
  await sendCdp('Network.setCacheDisabled', { cacheDisabled: true });
  await sendCdp('Page.enable');
  await sendCdp('Runtime.enable');

  // Aguardar o canvas sceneCanvas e o rendererRuntime do Jitter estarem prontos
  let ready = false;
  for (let i = 0; i < 35; i++) {
    await new Promise(r => setTimeout(r, 1000));
    const chk = await sendCdp('Runtime.evaluate', {
      expression: `(() => {
        const canvas = document.getElementById('sceneCanvas');
        return !!(canvas && window.app && window.app.rendererRuntime);
      })()`,
      returnByValue: true
    });
    if (chk.result?.value) {
      ready = true;
      break;
    }
  }

  if (!ready) {
    ws.close();
    chromeProcess.kill();
    try { fs.rmSync(chromeUserDataDir, { recursive: true, force: true }); } catch (e) {}
    throw new Error('Tempo limite excedido aguardando o motor gráfico do Jitter.');
  }

  // Aguardar mais 800ms para garantir carregamento das fontes customizadas
  await new Promise(r => setTimeout(r, 800));

  log('📐 [2/4] Isolando o Scene (Artboard) na resolução exata 1:1...', 18);

  // Extrair coordenadas exatas (x, y, width, height, duration) do Scene/Artboard
  const sceneMetaRes = await sendCdp('Runtime.evaluate', {
    expression: `(() => {
      const app = window.app;
      let title = document.title.replace(/\\s*·\\s*Jitter$/i, '').trim() || 'jitter-scene';
      const state = app.props.observableEditorState.getSnapshot();
      const immConf = app.props.observableImmutableConf.getSnapshot();

      const roots = (immConf && immConf.roots && immConf.roots.length > 0)
        ? immConf.roots
        : (state?.projectSync?.serverConf?.roots || []);

      const requestedNodeId = ${JSON.stringify(config.nodeId || '')};
      let artboard = null;
      if (requestedNodeId) {
        artboard = roots.find(r => r.id === requestedNodeId);
      }
      if (!artboard) {
        artboard = roots.find(r => r.item && r.item.type === 'artboard') || roots[0];
      }

      if (artboard && artboard.item) {
        const it = artboard.item;
        return {
          title: title,
          artboardId: artboard.id,
          name: it.name || 'Scene',
          x: typeof it.x === 'number' ? it.x : 0,
          y: typeof it.y === 'number' ? it.y : 0,
          width: it.width || 1080,
          height: it.height || 1920,
          duration: (it.duration || 2500) / 1000,
          durationMs: it.duration || 2500,
          fillColor: it.fillColor || '#000000'
        };
      }

      // Fallback caso a estrutura roots não esteja direta
      const inputs = Array.from(document.querySelectorAll('input'));
      const durInput = inputs.find(i => /^[0-9.]+\\s*s$/i.test(i.value.trim()));
      const wInput = inputs.find(i => i.getAttribute('aria-label') === 'width');
      const hInput = inputs.find(i => i.getAttribute('aria-label') === 'height');
      const width = (wInput && parseInt(wInput.value, 10)) || 1080;
      const height = (hInput && parseInt(hInput.value, 10)) || 1920;
      const duration = (durInput && parseFloat(durInput.value)) || 2.5;
      const cam = state?.camera || { x: 0, y: 0 };
      const timelineIds = app.props.observableTimelineArtboards?.getSnapshot()?.artboardIds || [];

      return {
        title,
        artboardId: timelineIds[0] || requestedNodeId || 'default',
        name: 'Scene',
        x: cam.x - width / 2,
        y: cam.y - height / 2,
        width,
        height,
        duration,
        durationMs: Math.round(duration * 1000),
        fillColor: '#000000'
      };
    })()`,
    returnByValue: true
  });

  const meta = sceneMetaRes.result?.value;
  if (!meta) {
    throw new Error('Não foi possível obter as dimensões do Scene no Jitter.');
  }

  let sceneWidth = Math.round(meta.width);
  let sceneHeight = Math.round(meta.height);
  if (sceneWidth % 2 !== 0) sceneWidth += 1;
  if (sceneHeight % 2 !== 0) sceneHeight += 1;

  const camCenterX = meta.x + meta.width / 2;
  const camCenterY = meta.y + meta.height / 2;

  console.log(`[META] ${JSON.stringify({ title: meta.title, name: meta.name, width: sceneWidth, height: sceneHeight, duration: meta.duration })}`);
  log(`  ✓ Scene: "${meta.name}" (${meta.title}) — ${sceneWidth}x${sceneHeight} — ${meta.duration}s`, 22);

  // Redimensionar a viewport do Chrome exatamente para o tamanho do Scene
  await sendCdp('Emulation.setDeviceMetricsOverride', {
    width: sceneWidth,
    height: sceneHeight,
    deviceScaleFactor: 1,
    mobile: false
  });

  // Ocultar toda a UI do editor e travar a câmera do CanvasKit exatamente no centro do Scene com zoom=1
  await sendCdp('Runtime.evaluate', {
    expression: `(() => {
      const app = window.app;
      document.querySelectorAll('header, [class*="_timeline_"], [class*="_panelContentWrapper_"], [class*="_topAlert_"], [class*="_hud_"]').forEach(el => {
        el.style.display = 'none';
      });
      if (app.hudCanvasRef && app.hudCanvasRef.current) {
        app.hudCanvasRef.current.style.display = 'none';
      }
      const container = document.querySelector('[class*="_canvasContainer_"]');
      if (container) {
        container.style.position = 'fixed';
        container.style.top = '0px';
        container.style.left = '0px';
        container.style.width = '${sceneWidth}px';
        container.style.height = '${sceneHeight}px';
        container.style.zIndex = '999999';
      }
      const canvas = document.getElementById('sceneCanvas');
      canvas.width = ${sceneWidth};
      canvas.height = ${sceneHeight};
      canvas.style.width = '${sceneWidth}px';
      canvas.style.height = '${sceneHeight}px';

      const origPrepass = app.rendererRuntime.prepass.bind(app.rendererRuntime);
      const origDraw = app.rendererRuntime.draw.bind(app.rendererRuntime);

      window.__forcedTimeMs = 0;

      app.rendererRuntime.prepass = (u) => {
        return origPrepass({
          ...u,
          editorMode: 'paused',
          artboardTimes: { ['${meta.artboardId}']: window.__forcedTimeMs }
        });
      };

      app.rendererRuntime.draw = (d, opts) => {
        return origDraw(d, {
          ...opts,
          editorMode: 'paused',
          camera: {
            x: ${camCenterX},
            y: ${camCenterY},
            zoom: 1
          },
          pixelRatio: 1,
          lossless: true,
          frameBackgroundColor: '${meta.fillColor || '#000000'}',
          shouldDrawPixelGrid: false
        });
      };

      app.drawCanvas(true);
    })()`
  });

  // Pequena pausa para warm-up do shader/blur na nova resolução 1:1
  await new Promise(r => setTimeout(r, 350));

  const totalFrames = Math.max(1, Math.round(meta.duration * config.fps));
  const imgExt = config.preview ? 'jpg' : 'png';
  log(`🎬 [3/4] Renderizando ${totalFrames} quadros lossless do Scene (${sceneWidth}x${sceneHeight} @ ${config.fps} FPS)...`, 25);

  for (let i = 0; i < totalFrames; i++) {
    const timeMs = (i / totalFrames) * meta.durationMs;

    await sendCdp('Runtime.evaluate', {
      expression: `(() => {
        window.__forcedTimeMs = ${timeMs};
        window.app.drawCanvas(true);
      })()`
    });

    const shot = await sendCdp('Page.captureScreenshot', config.preview ? { format: 'jpeg', quality: 85 } : { format: 'png' });
    const frameFile = path.join(framesDir, `frame_${String(i).padStart(5, '0')}.${imgExt}`);
    fs.writeFileSync(frameFile, Buffer.from(shot.data, 'base64'));

    if (i % 5 === 0 || i === totalFrames - 1) {
      const pct = Math.min(88, Math.round(25 + ((i + 1) / totalFrames) * 63));
      const stepMsg = `Renderizando Scene: quadro ${i + 1} de ${totalFrames} (${sceneWidth}x${sceneHeight})...`;
      process.stdout.write(`\r  ${stepMsg}`);
      if (onProgress) {
        onProgress({ type: 'progress', percent: pct, step: stepMsg });
      }
    }
  }
  process.stdout.write('\n');

  // Fechar Chrome
  try { ws.close(); } catch (e) {}
  chromeProcess.kill();
  setTimeout(() => {
    try { fs.rmSync(chromeUserDataDir, { recursive: true, force: true }); } catch (e) {}
  }, 1500);

  // Definir caminho de saída final
  const safeTitle = (meta.title || 'jitter-animation').toLowerCase().replace(/[^a-z0-9_-]/g, '-').replace(/-+/g, '-');
  const outputMp4 = config.output
    ? path.resolve(config.output)
    : path.resolve('exports', `${safeTitle}.mp4`);

  const outDir = path.dirname(outputMp4);
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

  log('🎞️ [4/4] Codificando MP4 H.264 com FFmpeg...', 92);

  const inputPattern = path.join(framesDir, `frame_%05d.${imgExt}`);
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
    ff.on('close', code => {
      if (code === 0) resolve();
      else reject(new Error(`FFmpeg falhou (código ${code}): ${stderr.slice(-300)}`));
    });
  });

  try { fs.rmSync(tempDir, { recursive: true, force: true }); } catch (e) {}

  const stats = fs.statSync(outputMp4);
  const sizeMb = (stats.size / 1024 / 1024).toFixed(2);

  log(`🎉 Concluído! Vídeo salvo em: ${outputMp4} (${sizeMb} MB)`, 100);

  return {
    outputMp4,
    sizeMb,
    duration: meta.duration,
    width: sceneWidth,
    height: sceneHeight,
    title: meta.title
  };
}

async function main() {
  const config = parseArgs();
  await renderJitter(config);
}

if (require.main === module) {
  main().catch(err => {
    console.error('\n❌ Erro durante a execução:', err.message);
    process.exit(1);
  });
}

module.exports = { renderJitter };
