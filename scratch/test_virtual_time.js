const { spawn } = require('child_process');

(async () => {
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const chrome = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9473',
    '--disable-gpu',
    '--no-sandbox',
    'about:blank'
  ]);

  await new Promise(r => setTimeout(r, 1500));
  const newTab = await fetch('http://127.0.0.1:9473/json/new?https://www.lottielab.com/lottie/2ce2cfec-7e41-4caf-8579-c0dc098534e5', { method: 'PUT' }).then(r => r.json());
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

  // Wait loop for anim SVG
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

  // Check initial performance.now()
  const t0 = await send('Runtime.evaluate', { expression: 'performance.now()' });
  console.log('t0:', t0.result?.value);

  // Set virtual time policy to pause
  const vt = await send('Emulation.setVirtualTimePolicy', {
    policy: 'pause',
    budget: 0
  });
  console.log('Virtual time set:', vt);

  // Sleep real 2 seconds
  await new Promise(r => setTimeout(r, 2000));

  const t1 = await send('Runtime.evaluate', { expression: 'performance.now()' });
  console.log('t1 after 2s pause:', t1.result?.value);

  // Advance by 500ms
  await send('Emulation.setVirtualTimePolicy', {
    policy: 'advance',
    budget: 500
  });
  await new Promise(r => setTimeout(r, 500));

  const t2 = await send('Runtime.evaluate', { expression: 'performance.now()' });
  console.log('t2 after 500ms budget:', t2.result?.value);

  ws.close();
  chrome.kill();
})();

