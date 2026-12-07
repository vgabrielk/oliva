const { spawn } = require('child_process');
const fs = require('fs');

(async () => {
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const chrome = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9475',
    '--disable-gpu',
    '--no-sandbox',
    'about:blank'
  ]);

  await new Promise(r => setTimeout(r, 1500));
  const newTab = await fetch('http://127.0.0.1:9475/json/new?https://www.lottielab.com/lottie/2ce2cfec-7e41-4caf-8579-c0dc098534e5', { method: 'PUT' }).then(r => r.json());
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
    if (chk.result?.value) {
      console.log('✓ Animation ready at sec', s);
      break;
    }
  }

  // Now install time hijacker
  const hijackRes = await send('Runtime.evaluate', {
    expression: `(() => {
      window.__initialPerf = performance.now();
      window.__initialDate = Date.now();
      window.__simulatedTime = window.__initialPerf;
      window.__rafCbs = new Set();

      const origPerfNow = performance.now.bind(performance);
      const origDateNow = Date.now.bind(Date);

      performance.now = function() {
        return window.__simulatedTime;
      };
      Date.now = function() {
        return window.__initialDate + (window.__simulatedTime - window.__initialPerf);
      };

      window.requestAnimationFrame = function(cb) {
        window.__rafCbs.add(cb);
        return cb;
      };
      window.cancelAnimationFrame = function(cb) {
        window.__rafCbs.delete(cb);
      };

      window.__stepAnimation = function(deltaMs) {
        window.__simulatedTime += deltaMs;
        const currentCbs = Array.from(window.__rafCbs);
        window.__rafCbs.clear();
        for (let i = 0; i < currentCbs.length; i++) {
          try {
            currentCbs[i](window.__simulatedTime);
          } catch (e) {
            console.error('rAF error', e);
          }
        }
        return { cbsRun: currentCbs.length, simulatedTime: window.__simulatedTime };
      };

      return { ok: true, initialSimTime: window.__simulatedTime };
    })()`,
    returnByValue: true
  });

  console.log('Time Hijack Installed:', hijackRes.result?.value);

  // Isolate SVG
  await send('Runtime.evaluate', {
    expression: `(() => {
      const svgs = Array.from(document.querySelectorAll('svg'));
      const svg = svgs.find(s => {
        const vb = (s.getAttribute('viewBox') || '').split(' ');
        return (parseInt(vb[2], 10) || 0) >= 200;
      });
      document.body.appendChild(svg);
      Array.from(document.body.children).forEach(el => {
        if (el !== svg) el.style.display = 'none';
      });
      document.body.style.margin = '0';
      document.body.style.background = '#000000';
      svg.style.position = 'fixed';
      svg.style.top = '0';
      svg.style.left = '0';
      svg.style.width = '1200px';
      svg.style.height = '1200px';
      svg.style.zIndex = '9999999';
      svg.style.background = '#000000';
    })()`
  });

  await send('Emulation.setDeviceMetricsOverride', {
    width: 1200,
    height: 1200,
    deviceScaleFactor: 1,
    mobile: false
  });

  // Step 5 times by 1000ms (1 second each) and capture a shot to see if it advances exactly 1 second per step
  for (let step = 0; step < 4; step++) {
    const advanceInfo = await send('Runtime.evaluate', {
      expression: 'window.__stepAnimation(1000)',
      returnByValue: true
    });
    console.log(`Step ${step + 1}:`, advanceInfo.result?.value);

    const shot = await send('Page.captureScreenshot', { format: 'png' });
    const buf = Buffer.from(shot.data, 'base64');
    fs.writeFileSync(`scratch/step_frame_${step}.png`, buf);
    console.log(`Frame ${step} captured:`, buf.length, 'bytes');
  }

  ws.close();
  chrome.kill();
})();

