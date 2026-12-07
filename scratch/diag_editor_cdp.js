const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');

async function testPageNetwork() {
  const projId = '5bc4c810-51fe-46b2-9a95-1f7b45c9ef6f';
  const chromeExe = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

  const chromeUserDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'chrome-diag-'));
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
      const lines = fs.readFileSync(portFile, 'utf8').trim().split('\n');
      cdpPort = parseInt(lines[0], 10);
      break;
    }
    await new Promise(r => setTimeout(r, 100));
  }

  console.log('CDP Port:', cdpPort);

  const newTab = await fetch(`http://127.0.0.1:${cdpPort}/json/new?https://www.lottielab.com/editor?project=${projId}`, { method: 'PUT' }).then(r => r.json());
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

  // Habilitar Network e Console
  await sendCdp('Network.enable');
  await sendCdp('Runtime.enable');

  ws.addEventListener('message', (event) => {
    const data = JSON.parse(event.data);
    if (data.method === 'Network.responseReceived') {
      const url = data.params.response.url;
      if (url.includes('lottielab') && !url.endsWith('.js') && !url.endsWith('.css') && !url.endsWith('.woff2')) {
        console.log('[NET RESPONSE]', data.params.response.status, url);
      }
    }
    if (data.method === 'Runtime.consoleAPICalled') {
      console.log('[BROWSER CONSOLE]', data.params.type, data.params.args.map(a => a.value || a.description).join(' '));
    }
  });

  // Aguardar 8 segundos para a página carregar
  console.log('Aguardando 8s para capturar tráfego...');
  await new Promise(r => setTimeout(r, 8000));

  // Inspecionar objetos globais do editor
  const evalRes = await sendCdp('Runtime.evaluate', {
    expression: `
      (() => {
        const keys = Object.keys(window).filter(k => !k.startsWith('webkit'));
        const lottieKeys = keys.filter(k => k.toLowerCase().includes('lottie') || k.toLowerCase().includes('doc') || k.toLowerCase().includes('editor'));
        return {
          title: document.title,
          canvasCount: document.querySelectorAll('canvas').length,
          svgCount: document.querySelectorAll('svg').length,
          lottieKeys
        };
      })()
    `,
    returnByValue: true
  });

  console.log('Eval result:', evalRes.result?.value);

  ws.close();
  chromeProcess.kill();
}

testPageNetwork().catch(console.error);
