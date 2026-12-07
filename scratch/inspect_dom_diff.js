const { spawn } = require('child_process');

(async () => {
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const chrome = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9471',
    '--disable-gpu',
    '--no-sandbox',
    'about:blank'
  ]);

  await new Promise(r => setTimeout(r, 1500));
  const newTab = await fetch('http://127.0.0.1:9471/json/new?https://www.lottielab.com/lottie/2ce2cfec-7e41-4caf-8579-c0dc098534e5', { method: 'PUT' }).then(r => r.json());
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

  // Wait 7s
  await new Promise(r => setTimeout(r, 7000));

  const snap1 = await send('Runtime.evaluate', {
    expression: `(() => {
      const svgs = Array.from(document.querySelectorAll('svg'));
      const animSvg = svgs.find(s => {
        const vb = (s.getAttribute('viewBox') || '').split(' ');
        return (parseInt(vb[2], 10) || 0) >= 200;
      });
      return animSvg ? animSvg.innerHTML.substring(0, 300) : null;
    })()`,
    returnByValue: true
  });

  await new Promise(r => setTimeout(r, 500));

  const snap2 = await send('Runtime.evaluate', {
    expression: `(() => {
      const svgs = Array.from(document.querySelectorAll('svg'));
      const animSvg = svgs.find(s => {
        const vb = (s.getAttribute('viewBox') || '').split(' ');
        return (parseInt(vb[2], 10) || 0) >= 200;
      });
      return animSvg ? animSvg.innerHTML.substring(0, 300) : null;
    })()`,
    returnByValue: true
  });

  console.log('Snap 1:\n', snap1.result?.value);
  console.log('Snap 2:\n', snap2.result?.value);
  console.log('Are different?', snap1.result?.value !== snap2.result?.value);

  ws.close();
  chrome.kill();
})();

