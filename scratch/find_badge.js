const ws = new WebSocket('ws://127.0.0.1:9222/devtools/page/2021588EA83AFDFB2F3109C780D77877');
ws.addEventListener('open', () => {
  ws.send(JSON.stringify({
    id: 1,
    method: 'Runtime.evaluate',
    params: {
      expression: `(() => {
        function search(root) {
          const res = [];
          const all = root.querySelectorAll('*');
          for (const el of all) {
            if (el.shadowRoot) res.push(...search(el.shadowRoot));
            if (el.innerText && el.innerText.includes('Made with')) {
              res.push({ tag: el.tagName, class: el.className, html: el.outerHTML });
            }
          }
          return res;
        }
        return search(document);
      })()`,
      returnByValue: true
    }
  }));
  ws.addEventListener('message', (e) => {
    console.log(JSON.parse(e.data).result.result.value);
    ws.close();
  });
});
