const fs = require('fs');
const https = require('https');
const path = require('path');

const uiImages = [
  'https://estudioartefato.com/images/favicon.png',
  'https://estudioartefato.com/images/logo.svg',
  'https://estudioartefato.com/images/sobre.svg',
  'https://estudioartefato.com/images/projetos.svg',
  'https://estudioartefato.com/images/tools-menu.png',
  'https://estudioartefato.com/images/prancheta.png',
  'https://estudioartefato.com/images/contato.svg'
];

fs.mkdirSync('./images', { recursive: true });
fs.mkdirSync('./images/cadeira', { recursive: true });

async function download(url, dest) {
  return new Promise((resolve) => {
    https.get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return download(res.headers.location, dest).then(resolve);
      }
      if (res.statusCode !== 200) {
        console.warn('Failed:', res.statusCode, url);
        return resolve();
      }
      const file = fs.createWriteStream(dest);
      res.pipe(file);
      file.on('finish', () => { file.close(); resolve(); });
    }).on('error', (err) => {
      console.warn('Error:', err.message, url);
      resolve();
    });
  });
}

(async () => {
  for (const url of uiImages) {
    const filename = path.basename(url);
    await download(url, path.join('./images', filename));
    console.log('UI img downloaded:', filename);
  }

  console.log('Downloading cadeira frames (1 to 89)...');
  for (let i = 1; i <= 89; i++) {
    const frameName = `${i.toString().padStart(4, '0')}-min.png`;
    const url = `https://estudioartefato.com/images/cadeira/${frameName}`;
    await download(url, path.join('./images/cadeira', frameName));
    if (i % 20 === 0 || i === 89) {
      console.log(`Cadeira frame ${i}/89 downloaded`);
    }
  }
  console.log('Finished UI images and cadeira frames!');
})();
