const fs = require('fs');

const appCss = fs.readFileSync('./css/app.css', 'utf-8');
const noneMatches = [...appCss.matchAll(/.{0,40}cursor:\s*none.{0,40}/gi)].map(m => m[0]);
console.log('cursor: none in app.css:', noneMatches);
