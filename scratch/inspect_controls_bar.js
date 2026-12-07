const { spawn } = require('child_process');

(async () => {
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const chrome = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9478',
    '--disable-gpu',
    '--no-sandbox',
    'about:blank'
  ]);

  await new Promise(r => setTimeout(r, 1500));
  const newTab = await fetch('http://127.0.0.1:9478/json/new?https://www.lottielab.com/lottie/2ce2cfec-7e41-4caf-8579-c0dc098534e5', { method: 'PUT' }).then(r => r.json());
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

  const controlsBar = await send('Runtime.evaluate', {
    expression: `(() => {
      const btn = document.querySelector('button[aria-pressed]');
      const parent = btn ? btn.parentElement : null;
      return {
        parentTag: parent ? parent.tagName : null,
        parentClass: parent ? parent.className : null,
        parentHTML: parent ? parent.outerHTML.substring(0, 500) : null
      };
    })()`,
    returnByValue: true
  });

  console.log('Controls Bar:\n', JSON.stringify(controlsBar.result?.value, null, 2));

  ws.close();
  chrome.kill();
})();

