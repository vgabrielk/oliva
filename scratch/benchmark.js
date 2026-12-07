const fs = require('fs');
const wsUrl = 'ws://127.0.0.1:9222/devtools/page/2021588EA83AFDFB2F3109C780D77877';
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
  const start = Date.now();
  for (let f = 0; f < 10; f++) {
    await send('Runtime.evaluate', {
      expression: `window.anim.goToAndStop(${f * 3}, true)`
    });
    await send('Page.captureScreenshot', { format: 'png' });
  }
  const elapsed = Date.now() - start;
  console.log('10 frames took:', elapsed, 'ms (avg', elapsed / 10, 'ms/frame)');
  ws.close();
});
