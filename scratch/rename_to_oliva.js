const fs = require('fs');
let html = fs.readFileSync('./index.html', 'utf-8');

// 1. Substituir no title e og:title
html = html.replace(/<title>[\s\S]*?<\/title>/, '<title>\n         Oliva  -       Design & Direção de Arte               \n    </title>');
html = html.replace(/<meta property="og:title" content="[\s\S]*?">/, '<meta property="og:title" content="\n       Oliva  -       Design & Direção de Arte           ">');

// 2. Substituir no H1 da intro do projeto (Jordy -> Oliva)
// Estrutura:
// <h1 class="title lh-100"><span class="split-words words lines splitting" data-aos="" style="--word-total: 1; --line-total: 1;"><span class="word first-word wrapper-mask" data-word="Jordy" style="--word-index: 0; --line-index: 0;"><span class="line-0">Jordy<span>&nbsp;</span></span></span></span></h1>
html = html.replace(
  'data-word="Jordy" style="--word-index: 0; --line-index: 0;"><span class="line-0">Jordy<span>&nbsp;</span></span>',
  'data-word="Oliva" style="--word-index: 0; --line-index: 0;"><span class="line-0">Oliva<span>&nbsp;</span></span>'
);

// 3. Substituir no footer (H2 titles)
// <h2 class="title split-words words lines splitting" data-aos="d:loop" style="--word-total: 1; --line-total: 1;"><span class="word first-word wrapper-mask" data-word="Jordy" style="--word-index: 0; --line-index: 0;"><span class="line-0">Jordy<span>&nbsp;</span></span></span></h2>
html = html.replace(
  '<h2 class="title split-words words lines splitting" data-aos="d:loop" style="--word-total: 1; --line-total: 1;"><span class="word first-word wrapper-mask" data-word="Jordy"',
  '<h2 class="title split-words words lines splitting" data-aos="d:loop" style="--word-total: 1; --line-total: 1;"><span class="word first-word wrapper-mask" data-word="Oliva"'
);

// E o texto interno de Jordy no H2 do footer
const fIdx = html.indexOf('<div class="container-titles">');
if (fIdx !== -1) {
  const fSlice = html.substring(fIdx, fIdx + 1000);
  const updatedFSlice = fSlice.replace(
    'data-word="Oliva" style="--word-index: 0; --line-index: 0;"><span class="line-0">Jordy<span>&nbsp;</span></span>',
    'data-word="Oliva" style="--word-index: 0; --line-index: 0;"><span class="line-0">Oliva<span>&nbsp;</span></span>'
  );
  html = html.substring(0, fIdx) + updatedFSlice + html.substring(fIdx + 1000);
}

// 4. No texto do parágrafo:
html = html.replace('fotógrafo Jordy', 'Oliva');

fs.writeFileSync('./index.html', html, 'utf-8');
console.log('Updated principal name to Oliva!');
