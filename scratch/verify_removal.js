const fs = require('fs');

const html = fs.readFileSync('./index.html', 'utf-8');
const matches = [...html.matchAll(/(?:href|data-href|action)="[^"]*estudioartefato[^"]*"/gi)].map(m => m[0]);
console.log('Any link attributes with estudioartefato:', matches);

// Checar se restou PT/EN
const ptEnMatches = html.match(/PT\/EN|container-language|list-language/gi) || [];
console.log('PT/EN matches:', ptEnMatches);
