const { spawn } = require('child_process');

(async () => {
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const chrome = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9476',
    '--disable-gpu',
    '--no-sandbox',
    'about:blank'
  ]);

  await new Promise(r => setTimeout(r, 1500));
  const newTab = await fetch('http://127.0.0.1:9476/json/new?https://www.lottielab.com/lottie/2ce2cfec-7e41-4caf-8579-c0dc098534e5', { method: 'PUT' }).then(r => r.json());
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

  // Check what the text in the time element says when we step
  const testSeek = await send('Runtime.evaluate', {
    expression: `(() => {
      // Find time element
      const allDivs = Array.from(document.querySelectorAll('div, span, p'));
      const timeEl = allDivs.find(d => /\\d+\\.\\d+\\s*\\/\\s*\\d+\\.\\d+/.test(d.innerText));

      window.__initialPerf = performance.now();
      window.__simulatedTime = window.__initialPerf;
      window.__rafCbs = new Set();

      performance.now = function() { return window.__simulatedTime; };
      window.requestAnimationFrame = function(cb) { window.__rafCbs.add(cb); return cb; };
      window.cancelAnimationFrame = function(cb) { window.__rafCbs.delete(cb); };

      function step(ms) {
        window.__simulatedTime += ms;
        const currentCbs = Array.from(window.__rafCbs);
        window.__rafCbs.clear();
        for (let i = 0; i < currentCbs.length; i++) {
          try { currentCbs[i](window.__simulatedTime); } catch(e){}
        }
      }

      const t_before = timeEl ? timeEl.innerText : null;
      step(2000);
      const t_after2s = timeEl ? timeEl.innerText : null;
      step(3000);
      const t_after5s = timeEl ? timeEl.innerText : null;

      return { t_before, t_after2s, t_after5s };
    })()`,
    returnByValue: true
  });

  console.log('Seek Result:\n', JSON.stringify(testSeek.result?.value, null, 2));

  ws.close();
  chrome.kill();
})();

