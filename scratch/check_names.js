const fs = require('fs');
const html = fs.readFileSync('./index.html', 'utf-8');

const h1Match = html.match(/<h1 class="title[\s\S]*?<\/h1>/);
console.log('H1:', h1Match ? h1Match[0] : 'not found');

const h2Match = html.match(/<h2 class="title split-words[\s\S]*?<\/h2>/);
console.log('H2:', h2Match ? h2Match[0] : 'not found');

const titleMatch = html.match(/<title>[\s\S]*?<\/title>/);
console.log('TITLE:', titleMatch ? titleMatch[0] : 'not found');
