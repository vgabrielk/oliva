const fs = require('fs');

const utils = fs.readFileSync('./css/utils.css', 'utf-8');
const app = fs.readFileSync('./css/app.css', 'utf-8');

function findVars(css, name) {
  const matches = css.match(/--[a-zA-Z0-9_-]+:\s*[^;}]+/g) || [];
  console.log(`=== ${name} Variables (${matches.length}) ===`);
  const unique = [...new Set(matches)];
  console.log(unique.filter(v => v.includes('color') || v.includes('bg') || v.includes('black') || v.includes('white') || v.includes('beige') || v.includes('red') || v.includes('green') || v.includes('#')));
}

findVars(utils, 'utils.css');
findVars(app, 'app.css');
