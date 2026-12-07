const fs = require('fs');

const appCss = fs.readFileSync('./css/app.css', 'utf-8');

// Verificar sintaxe de chaves { e }
let depth = 0;
for (let i = 0; i < appCss.length; i++) {
  if (appCss[i] === '{') depth++;
  if (appCss[i] === '}') depth--;
  if (depth < 0) {
    console.log(`Unmatched closing brace at pos ${i}`);
    break;
  }
}
console.log('Final brace depth:', depth);
if (depth !== 0) {
  console.log('ERROR: Mismatched braces in app.css! Depth is', depth);
}
