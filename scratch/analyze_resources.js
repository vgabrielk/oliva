const fs = require('fs');
const html = fs.readFileSync('./reference_assets/page.html', 'utf-8');
const cssApp = fs.readFileSync('./reference_assets/app.css', 'utf-8');

const urls = new Set();
const regImgVideo = /(?:src|data-src|poster|href)="([^"]+)"/g;
let m;
while ((m = regImgVideo.exec(html)) !== null) {
  if (m[1].startsWith('http') || m[1].startsWith('/')) {
    urls.add(m[1]);
  }
}

const regCssUrl = /url\((['"]?)([^'")]+)\1\)/g;
while ((m = regCssUrl.exec(cssApp)) !== null) {
  urls.add(m[2]);
}

console.log('Total unique URLs/resources:', urls.size);
for (const u of urls) {
  console.log(u);
}
