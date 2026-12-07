const fs = require('fs');

async function find25568() {
  const manifest = await fetch('https://www.lottielab.com/_next/static/tker47QNUdv4955me4Ckj/_buildManifest.js').then(r => r.text());
  const chunkRegex = /static\/chunks\/[a-zA-Z0-9_\-\.\/]+\.js/g;
  const chunks = [...new Set(manifest.match(chunkRegex))];
  
  for (const chunk of chunks) {
    const url = 'https://www.lottielab.com/_next/' + chunk;
    const text = await fetch(url).then(r => r.text());
    if (text.includes('25568:')) {
      console.log('Found 25568 in:', chunk);
      const idx = text.indexOf('25568:');
      console.log(text.substring(idx, idx + 1000));
      return;
    }
  }
  console.log('Not found in any chunk');
}
find25568();
