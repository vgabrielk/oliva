const fs = require('fs');

const appCss = fs.readFileSync('./css/app.css', 'utf-8');
const regex = /\/\*\s*={10,}/g;
let match;
while ((match = regex.exec(appCss)) !== null) {
  console.log(`Match at ${match.index}:`);
  console.log(appCss.substring(match.index, match.index + 120));
}
