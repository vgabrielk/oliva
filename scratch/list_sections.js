const fs = require('fs');

const html = fs.readFileSync('./index.html', 'utf-8');

const sections = [...html.matchAll(/<(?:section|div|header|footer|nav)[^>]*(?:id|class)="([^"]*)"/g)]
  .map(m => m[0].substring(0, 100));

console.log('Sample sections/containers:');
[...new Set(sections)].slice(0, 30).forEach(s => console.log(s));
