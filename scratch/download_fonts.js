const fs = require('fs');
const https = require('https');
const path = require('path');

const fonts = [
  'https://estudioartefato.com/fonts/leitura-news-roman-1.woff2',
  'https://estudioartefato.com/fonts/leitura-news-roman-1.woff',
  'https://estudioartefato.com/fonts/BLMelody-Light.woff2',
  'https://estudioartefato.com/fonts/BLMelody-Light.woff',
  'https://estudioartefato.com/fonts/icomoon.ttf?h4oocd',
  'https://estudioartefato.com/fonts/icomoon.woff?h4oocd',
  'https://estudioartefato.com/fonts/icomoon.svg?h4oocd'
];

fs.mkdirSync('./fonts', { recursive: true });

async function download(url, dest) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return download(res.headers.location, dest).then(resolve, reject);
      }
      if (res.statusCode !== 200) {
        console.warn('Failed to download', url, res.statusCode);
        return resolve();
      }
      const file = fs.createWriteStream(dest);
      res.pipe(file);
      file.on('finish', () => { file.close(); resolve(); });
    }).on('error', (err) => {
      console.warn('Error downloading', url, err.message);
      resolve();
    });
  });
}

(async () => {
  for (const url of fonts) {
    const cleanName = path.basename(url.split('?')[0]);
    const dest = path.join('./fonts', cleanName);
    console.log('Downloading font:', cleanName);
    await download(url, dest);
  }
  console.log('Fonts downloaded!');
})();
