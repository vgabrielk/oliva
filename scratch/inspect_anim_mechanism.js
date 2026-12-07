const { spawn } = require('child_process');

(async () => {
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const chrome = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9470',
    '--disable-gpu',
    '--no-sandbox',
    'about:blank'
  ]);

  await new Promise(r => setTimeout(r, 1500));
  const newTab = await fetch('http://127.0.0.1:9470/json/new?https://www.lottielab.com/lottie/2ce2cfec-7e41-4caf-8579-c0dc098534e5', { method: 'PUT' }).then(r => r.json());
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

  const animDetails = await send('Runtime.evaluate', {
    expression: `(() => {
      const svgs = Array.from(document.querySelectorAll('svg'));
      const animSvg = svgs.find(s => {
        const vb = (s.getAttribute('viewBox') || '').split(' ');
        return (parseInt(vb[2], 10) || 0) >= 200;
      });

      // Check if there are CSS animations, SMIL (<animate>, <animateTransform>), or JS attributes changing
      const animTags = animSvg ? Array.from(animSvg.querySelectorAll('animate, animateTransform, animateMotion')).length : 0;
      const elementsWithStyle = animSvg ? Array.from(animSvg.querySelectorAll('[style]')).length : 0;

      // Check window globals
      const globals = Object.keys(window).filter(k => 
        k.toLowerCase().includes('lottie') || 
        k.toLowerCase().includes('player') || 
        k.toLowerCase().includes('anim') ||
        k.toLowerCase().includes('skia') ||
        k.toLowerCase().includes('canvas')
      );

      // Check react fiber on animSvg or its parent
      let fiber = null;
      let el = animSvg;
      while (el && !fiber) {
        const key = Object.keys(el).find(k => k.startsWith('__reactFiber'));
        if (key) fiber = key;
        else el = el.parentElement;
      }

      return {
        hasAnimTags: animTags,
        elementsWithStyle,
        globals,
        hasReactFiber: !!fiber
      };
    })()`,
    returnByValue: true
  });

  console.log('Anim Details:\n', JSON.stringify(animDetails.result?.value, null, 2));

  ws.close();
  chrome.kill();
})();

