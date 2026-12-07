const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');

async function extractLottieInstance() {
  const artId = '2ce2cfec-7e41-4caf-8579-c0dc098534e5';
  const chromeExe = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

  const chromeUserDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'chrome-svg-'));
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

  console.log('Aguardando até o SVG carregar...');
  for (let s = 1; s <= 20; s++) {
    await new Promise(r => setTimeout(r, 1000));
    const chk = await sendCdp('Runtime.evaluate', {
      expression: `!!document.querySelector('svg[viewBox*="1200"]')`
    });
    if (chk.result?.value) {
      console.log(`SVG 1200x1200 carregou em ${s}s!`);
      break;
    }
  }

  const res = await sendCdp('Runtime.evaluate', {
    expression: `
      (() => {
        const svg = document.querySelector('svg[viewBox*="1200"]');
        const parent = svg.parentElement;
        
        // Inspecionar o React Fiber do parent ou do svg
        for (const k in parent) {
          if (k.startsWith('__reactFiber') || k.startsWith('__reactInternalInstance')) {
            let curr = parent[k];
            while (curr) {
              const p = curr.memoizedProps;
              if (p && (p.animationData || p.lottie || p.anim)) {
                return {
                  source: 'props',
                  anim: p.animationData || p.lottie || p.anim
                };
              }
              const s = curr.memoizedState;
              if (s && (s.animationData || s.lottie || s.anim)) {
                return {
                  source: 'state',
                  anim: s.animationData || s.lottie || s.anim
                };
              }
              curr = curr.return;
            }
          }
        }

        // Tentar bodymovin / lottie global
        if (window.lottie && window.lottie.registeredAnimations) {
          return {
            source: 'registeredAnimations',
            anim: window.lottie.registeredAnimations[0].animationData
          };
        }

        return { notFound: true };
      })()
    `,
    returnByValue: true
  });

  console.log('Result source:', res.result?.value?.source);
  if (res.result?.value?.anim) {
    fs.writeFileSync('scratch/extracted_animation.json', JSON.stringify(res.result.value.anim, null, 2));
    console.log('🎉 SUCESSO! Animação extraída com', res.result.value.anim.layers?.length, 'camadas!');
  }

  ws.close();
  chromeProcess.kill();
}

extractLottieInstance().catch(console.error);
