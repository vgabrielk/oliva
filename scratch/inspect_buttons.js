const { spawn } = require('child_process');

(async () => {
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const chrome = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9477',
    '--disable-gpu',
    '--no-sandbox',
    'about:blank'
  ]);

  await new Promise(r => setTimeout(r, 1500));
  const newTab = await fetch('http://127.0.0.1:9477/json/new?https://www.lottielab.com/lottie/2ce2cfec-7e41-4caf-8579-c0dc098534e5', { method: 'PUT' }).then(r => r.json());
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

  // Inspect buttons HTML and SVG contents
  const btnInfo = await send('Runtime.evaluate', {
    expression: `(() => {
      return Array.from(document.querySelectorAll('button')).map((b, i) => ({
        index: i,
        outerHTML: b.outerHTML.substring(0, 200),
        className: b.className
      }));
    })()`,
    returnByValue: true
  });

  console.log('Buttons:\n', JSON.stringify(btnInfo.result?.value, null, 2));

  ws.close();
  chrome.kill();
})();

