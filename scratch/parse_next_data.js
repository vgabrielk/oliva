const fs = require('fs');
const file = process.argv[2] || 'scratch/embed_page.html';
const html = fs.readFileSync(file, 'utf8');
const startTag = '<script id="__NEXT_DATA__" type="application/json">';
const endTag = '</script>';
const start = html.indexOf(startTag);
if (start !== -1) {
  const end = html.indexOf(endTag, start);
  const jsonStr = html.substring(start + startTag.length, end);
  const data = JSON.parse(jsonStr);
  console.log('Result for ' + file + ':', JSON.stringify(data.props, null, 2));
} else {
  console.log('NEXT_DATA not found in ' + file);
}
