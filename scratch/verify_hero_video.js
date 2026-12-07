const fs = require('fs');
const wsUrl = 'ws://127.0.0.1:9222/devtools/page/D6D7526F168D0458AC31208034A7AF62';
const ws = new WebSocket(wsUrl);

let msgId = 1;
function send(method, params = {}) {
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

ws.addEventListener('open', async () => {
  console.log('Connected to target');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1920,
    height: 1080,
    deviceScaleFactor: 1,
    mobile: false
  });

  await send('Page.navigate', { url: 'http://localhost:3000/?nocache=' + Date.now() });
  console.log('Navigated to localhost:3000');

  // Wait 3 seconds for preloader curtain to lift and hero video to start playing
  await new Promise(r => setTimeout(r, 3200));

  const videoStatus = await send('Runtime.evaluate', {
    expression: `(() => {
      const v = document.querySelector('.hero-media-video');
      return {
        src: v?.currentSrc || v?.src,
        paused: v?.paused,
        currentTime: v?.currentTime,
        duration: v?.duration,
        videoWidth: v?.videoWidth,
        videoHeight: v?.videoHeight
      };
    })()`,
    returnByValue: true
  });
  console.log('Video status in browser:', videoStatus.result.value);

  const screenshot = await send('Page.captureScreenshot', { format: 'png' });
  const buffer = Buffer.from(screenshot.data, 'base64');
  fs.writeFileSync('scratch/hero_new_video.png', buffer);
  console.log('Saved scratch/hero_new_video.png, size:', buffer.length);
  ws.close();
});
