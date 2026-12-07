const fs = require('fs');

const html = fs.readFileSync('./index.html', 'utf-8');

// Listar todas as tags com href ou data-href contendo estudioartefato
const matches = [...html.matchAll(/<([a-zA-Z0-9]+)\s+[^>]*(?:href|data-href)="[^"]*estudioartefato[^"]*"[^>]*>/gi)];
console.log(`Found ${matches.length} link tags with estudioartefato:`);
matches.forEach((m, idx) => {
  console.log(`[#${idx}] <${m[1]}>:`, m[0].substring(0, 150));
});
