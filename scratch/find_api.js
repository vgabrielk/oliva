const fs = require('fs');

async function search() {
  const files = ['scratch/app_chunk.js', 'scratch/editor_chunk.js'];
  for (const f of files) {
    const text = fs.readFileSync(f, 'utf8');
    let pos = 0;
    while ((pos = text.indexOf('apiURL', pos)) !== -1) {
      console.log(`Found apiURL in ${f} at ${pos}:`);
      console.log(text.substring(Math.max(0, pos - 100), Math.min(text.length, pos + 200)));
      console.log('---');
      pos += 6;
    }
  }
}
search();
