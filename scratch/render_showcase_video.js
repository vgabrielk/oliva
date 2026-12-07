const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');

async function renderShowcaseVideo(artId, outputPath, fps = 60, crf = 16) {
  console.log(`\n🚀 Iniciando renderização via Showcase Player para o Artboard: ${artId}...`);
  console.log(`📁 Destino: ${outputPath}`);
  console.log(`⚙️ Config: ${fps} FPS | CRF: ${crf}`);

  const chromeExe = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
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

  // Abre uma aba em branco para poder injetar o script de controle de tempo ANTES da página carregar
  const targetUrl = `https://www.lottielab.com/lottie/${artId}`;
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

  // Habilita o domínio Page (necessário para addScriptToEvaluateOnNewDocument e Page.navigate)
  await sendCdp('Page.enable');

  // Injeta hijack de tempo ANTES do JS da página ser executado
  await sendCdp('Page.addScriptToEvaluateOnNewDocument', {
    source: `
      (function() {
        var __simTime = performance.now();
        var __rafQueue = [];
        var __rafIdCounter = 0;
        performance.now = function() { return __simTime; };
        window.requestAnimationFrame = function(cb) {
          var id = ++__rafIdCounter;
          __rafQueue.push({ id: id, cb: cb });
          return id;
        };
        window.cancelAnimationFrame = function(id) {
          for (var i = 0; i < __rafQueue.length; i++) {
            if (__rafQueue[i] && __rafQueue[i].id === id) { __rafQueue[i] = null; break; }
          }
        };
        window.__stepFrame = function(deltaMs) {
          __simTime += deltaMs;
          var t = __simTime;
          var cbs = __rafQueue.splice(0);
          var ran = 0;
          for (var i = 0; i < cbs.length; i++) {
            if (cbs[i] && cbs[i].cb) { try { cbs[i].cb(t); } catch(e) {} ran++; }
          }
          return { cbsRun: ran, time: t };
        };
      })();
    `
  });

  // Navega para a URL do showcase APÓS a injeção do script de controle de tempo
  await sendCdp('Page.navigate', { url: targetUrl });

  console.log('⏳ Carregando animação no player Skia/SVG...');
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
    throw new Error('Tempo limite excedido aguardando o carregamento da animação.');
  }

  // Obter dimensões e duração reais do documento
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

        let dur = 10;
        const bodyText = document.body.innerText || '';
        const match = bodyText.match(/([0-9]+\\.[0-9]+)\\s*\\/\\s*([0-9]+\\.[0-9]+)/);
        if (match && match[2]) {
          dur = parseFloat(match[2]);
        }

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

  const animW = meta.result.value.w;
  const animH = meta.result.value.h;
  const duration = meta.result.value.duration || 10;
  const totalFrames = Math.round(duration * fps);

  console.log(`  ✓ Dimensões: ${animW}x${animH}`);
  console.log(`  ✓ Duração: ${duration}s (${totalFrames} frames a ${fps} FPS)`);

  await sendCdp('Emulation.setDeviceMetricsOverride', {
    width: animW,
    height: animH,
    deviceScaleFactor: 1,
    mobile: false
  });

  const tempFramesDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lottie-showcase-frames-'));

  console.log(`\n🎬 Extraindo ${totalFrames} frames em alta resolução...`);
  const frameIntervalMs = 1000 / fps;
  const startTime = Date.now();

  for (let f = 0; f < totalFrames; f++) {
    // Avança o tempo simulado exatamente um frame antes de capturar o screenshot
    await sendCdp('Runtime.evaluate', {
      expression: `window.__stepFrame(${frameIntervalMs})`,
      returnByValue: true
    });

    const shot = await sendCdp('Page.captureScreenshot', { format: 'png' });
    const buffer = Buffer.from(shot.data, 'base64');
    fs.writeFileSync(path.join(tempFramesDir, `frame_${String(f).padStart(4, '0')}.png`), buffer);

    if (f % 20 === 0 || f === totalFrames - 1) {
      const pct = Math.round(((f + 1) / totalFrames) * 100);
      const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
      process.stdout.write(`\r  Progresso: ${f + 1}/${totalFrames} quadros (${pct}%) [${elapsed}s]`);
    }
  }

  console.log('\n  ✓ Todos os quadros foram capturados!');

  ws.close();
  chromeProcess.kill();

  // Compilar com FFmpeg
  console.log(`\n🎞️ Compilando arquivo MP4 final com FFmpeg...`);
  const inputPattern = path.join(tempFramesDir, 'frame_%04d.png');
  const dir = path.dirname(outputPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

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
    outputPath
  ];

  await new Promise((resolve, reject) => {
    const ff = spawn('ffmpeg', ffmpegArgs);
    let stderr = '';
    ff.stderr.on('data', d => { stderr += d.toString(); });
    ff.on('close', code => {
      if (code === 0) resolve();
      else reject(new Error('ffmpeg erro: ' + code + '\n' + stderr.trim()));
    });
  });

  // Limpar frames
  try { fs.rmSync(tempFramesDir, { recursive: true, force: true }); } catch (e) {}
  try { fs.rmSync(chromeUserDataDir, { recursive: true, force: true }); } catch (e) {}

  const stats = fs.statSync(outputPath);
  console.log(`\n==========================================================`);
  console.log(`🎉 CONCLUÍDO COM SUCESSO!`);
  console.log(`📁 Arquivo: ${outputPath} (${(stats.size / 1024 / 1024).toFixed(2)} MB)`);
  console.log(`==========================================================\n`);
}

// Executar para o projeto do Daniel
renderShowcaseVideo(
  '2ce2cfec-7e41-4caf-8579-c0dc098534e5',
  path.join(process.env.USERPROFILE || 'C:\\Users\\vfeli', 'Downloads', 'hook-daniel.mp4'),
  60,
  14
).catch(console.error);
