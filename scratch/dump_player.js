const ws = new WebSocket('ws://127.0.0.1:9222/devtools/page/2021588EA83AFDFB2F3109C780D77877');
ws.addEventListener('open', () => {
  ws.send(JSON.stringify({
    id: 1,
    method: 'Runtime.evaluate',
    params: {
      expression: `(() => {
        const p = document.querySelector('lottie-player');
        return {
          playerOuter: p.outerHTML,
          shadowHTML: p.shadowRoot.innerHTML
        };
      })()`,
      returnByValue: true
    }
  }));
  ws.addEventListener('message', (e) => {
    const val = JSON.parse(e.data).result.result.value;
    require('fs').writeFileSync('scratch/player_dump.json', JSON.stringify(val, null, 2));
    console.log('Saved scratch/player_dump.json');
    ws.close();
  });
});
