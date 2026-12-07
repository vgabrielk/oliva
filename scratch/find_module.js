const fs = require('fs');

async function findModule() {
  const manifest = await fetch('https://www.lottielab.com/_next/static/tker47QNUdv4955me4Ckj/_buildManifest.js').then(r => r.text());
  // extract all chunk paths
  const chunkRegex = /static\/chunks\/[a-zA-Z0-9_\-\.\/]+\.js/g;
  const chunks = [...new Set(manifest.match(chunkRegex))];
  console.log('Found chunks count:', chunks.length);

  for (const chunk of chunks) {
    const url = 'https://www.lottielab.com/_next/' + chunk;
    const text = await fetch(url).then(r => r.text());
    if (text.includes('63703:') || text.includes('Wb:')) {
      console.log('Found in chunk:', chunk);
      // find snippet around 63703
      const idx = text.indexOf('63703:');
      if (idx !== -1) {
        console.log('Snippet 63703:', text.substring(idx, idx + 500));
      }
      const idxWb = text.indexOf('Wb:');
      if (idxWb !== -1) {
        console.log('Snippet Wb:', text.substring(idxWb - 50, idxWb + 300));
      }
    }
  }
}
findModule();
