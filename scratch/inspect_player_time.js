const { spawn } = require('child_process');

(async () => {
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const chrome = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9472',
    '--disable-gpu',
    '--no-sandbox',
    'about:blank'
  ]);

  await new Promise(r => setTimeout(r, 1500));
  const newTab = await fetch('http://127.0.0.1:9472/json/new?https://www.lottielab.com/lottie/2ce2cfec-7e41-4caf-8579-c0dc098534e5', { method: 'PUT' }).then(r => r.json());
  const ws = new WebSocket(newTab.webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r, { once: true }));

  let id = 1;
  const send = (method, params = {}) => new Promise(res => {
    const cur = id++;
    const h = e => {
      const d = JSON.parse(e.data);
      if (d.id === cur) { ws.removeEventListener('message', h); res(d.result); }
    };
    ws.addEventListener('message', h);
    ws.send(JSON.stringify({ id: cur, method, params }));
  });

  // Wait loop
  for (let s = 1; s <= 15; s++) {
    await new Promise(r => setTimeout(r, 1000));
    const chk = await send('Runtime.evaluate', {
      expression: `(() => {
        const svgs = Array.from(document.querySelectorAll('svg'));
        return svgs.some(s => {
          const vb = (s.getAttribute('viewBox') || '').split(' ');
          return (parseInt(vb[2], 10) || 0) >= 200;
        });
      })()`,
      returnByValue: true
    });
    if (chk.result?.value) break;
  }

  // Find where time is updated
  const info = await send('Runtime.evaluate', {
    expression: `(() => {
      // Find element that has text like "0.xx / 10.00"
      const allDivs = Array.from(document.querySelectorAll('div, span, p'));
      const timeEl = allDivs.find(d => /\\d+\\.\\d+\\s*\\/\\s*\\d+\\.\\d+/.test(d.innerText));

      let reactProps = null;
      if (timeEl) {
        // inspect React props
        const key = Object.keys(timeEl).find(k => k.startsWith('__reactFiber') || k.startsWith('__reactInternalInstance'));
        if (key) {
          let fiber = timeEl[key];
          let depth = 0;
          while (fiber && depth < 20) {
            if (fiber.memoizedProps) {
              const pKeys = Object.keys(fiber.memoizedProps);
              if (pKeys.some(k => k.includes('time') || k.includes('seek') || k.includes('play') || k.includes('anim') || k.includes('duration'))) {
                reactProps = { pKeys, depth };
                break;
              }
            }
            fiber = fiber.return;
            depth++;
          }
        }
      }

      return {
        foundTimeEl: !!timeEl,
        timeElText: timeEl ? timeEl.innerText : null,
        reactProps
      };
    })()`,
    returnByValue: true
  });

  console.log('Player Time Inspect:\n', JSON.stringify(info.result?.value, null, 2));

  ws.close();
  chrome.kill();
})();

