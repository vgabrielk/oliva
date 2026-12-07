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
  console.log('Connected to CDP');
  await send('Page.enable');
  await send('Page.navigate', { url: 'https://cdn.lottielab.com/a/l/117e191b3731d3aaa1c47020.html' });
  console.log('Navigated to player URL');
  setTimeout(async () => {
    const evalRes = await send('Runtime.evaluate', {
      expression: 'document.title + " | " + document.querySelector("lottie-player")?.outerHTML'
    });
    console.log('Page content:', evalRes);
    ws.close();
  }, 3000);
});
