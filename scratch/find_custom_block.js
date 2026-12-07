const fs = require('fs');

const appCss = fs.readFileSync('./css/app.css', 'utf-8');
const idx = appCss.lastIndexOf('/* ============================================================');
console.log('Custom block start index:', idx, 'Total length:', appCss.length);
if (idx !== -1) {
  console.log('From idx to end:');
  console.log(appCss.substring(idx, idx + 400));
}
