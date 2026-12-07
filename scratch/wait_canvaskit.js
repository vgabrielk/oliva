const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');

async function waitAndInspectCanvasKit() {
  const artId = '2ce2cfec-7e41-4caf-8579-c0dc098534e5';
  const chromeExe = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

  const chromeUserDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'chrome-ck-'));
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

  const targetUrl = `https://www.lottielab.com/lottie/${artId}`;
  const newTab = await fetch(`http://127.0.0.1:${cdpPort}/json/new?${encodeURIComponent(targetUrl)}`, { method: 'PUT' }).then(r => r.json());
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

  console.log('Aguardando até o canvas / animação carregar (até 25s)...');
  
  for (let s = 1; s <= 20; s++) {
    await new Promise(r => setTimeout(r, 1000));
    const res = await sendCdp('Runtime.evaluate', {
      expression: `
        (() => {
          const canvases = document.querySelectorAll('canvas');
          const svgs = document.querySelectorAll('svg');
          const text = document.body.innerText;
          return {
            second: ${s},
            canvases: canvases.length,
            svgs: svgs.length,
            textSnippet: text.substring(0, 100).replace(/\\n/g, ' ')
          };
        })()
      `,
      returnByValue: true
    });
    console.log(`[${s}s]`, res.result?.value);
    if (res.result?.value?.canvases > 0 || (res.result?.value?.svgs > 1 && !res.result?.value?.textSnippet.includes('spinner'))) {
      console.log('🎉 ANIMAÇÃO CARREGOU!');
      break;
    }
  }

  // Capturar screenshot de teste
  const shot = await sendCdp('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('scratch/showcase_screenshot.png', Buffer.from(shot.data, 'base64'));
  console.log('Screenshot salvo em scratch/showcase_screenshot.png');

  ws.close();
  chromeProcess.kill();
}

waitAndInspectCanvasKit().catch(console.error);
