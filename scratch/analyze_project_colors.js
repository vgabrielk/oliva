const fs = require('fs');

const html = fs.readFileSync('./index.html', 'utf-8');
const appCss = fs.readFileSync('./css/app.css', 'utf-8');
const utilsCss = fs.readFileSync('./css/utils.css', 'utf-8');

function getHex(str) {
  return [...new Set(str.match(/#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g) || [])];
}

console.log('Hex in index.html:', getHex(html));
console.log('Hex in utils.css:', getHex(utilsCss));
console.log('Hex in app.css (sample):', getHex(appCss).slice(0, 40));

// Procurar onde cursor é usado no app.css e index.html
const cursorMatches = [];
[...appCss.matchAll(/.{0,50}cursor.{0,50}/gi)].forEach(m => cursorMatches.push(m[0]));
console.log('Cursor in app.css count:', cursorMatches.length);
console.log('Cursor samples:', cursorMatches.slice(0, 10));

// Verificar elementos inline de estilo ou svg no index.html
const svgs = html.match(/<svg[\s\S]*?<\/svg>/g) || [];
console.log('SVGs count in index.html:', svgs.length);
svgs.forEach((svg, idx) => {
  const fills = svg.match(/fill="[^"]+"|fill:[^;"]+/g);
  if (fills) console.log(`SVG #${idx} fills:`, fills);
});
