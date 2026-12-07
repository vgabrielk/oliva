const fs = require('fs');

let html = fs.readFileSync('./index.html', 'utf-8');

// 1. Corrigir container-title: remover o span extra e colocar "Luisa Felix" no h1.title
const oldTitleBlock = /<div class="container-title" data-aos="d:loop">[\s\S]*?<span class="number"><span>01<\/span><\/span>\s*<\/div>/;

const newTitleBlock = `<div class="container-title" data-aos="d:loop">
                    <h1 class="title lh-100"><span class="split-words words lines splitting" data-aos="" style="--word-total: 2; --line-total: 1;"><span class="word first-word wrapper-mask" data-word="Luisa" style="--word-index: 0; --line-index: 0;"><span class="line-0">Luisa<span>&nbsp;</span></span></span><span class="word last-word wrapper-mask" data-word="Felix" style="--word-index: 1; --line-index: 0;"><span class="line-0">Felix<span>&nbsp;</span></span></span></span></h1>
                    <span class="number"><span>01</span></span>
                </div>`;

if (oldTitleBlock.test(html)) {
  html = html.replace(oldTitleBlock, newTitleBlock);
  console.log('Updated container-title to Luisa Felix without colliding eyebrow!');
} else {
  console.log('Title block not matched by regex, checking substring...');
}

// 2. Encurtar o texto descritivo no .editor
const oldEditorBlock = /<div class="fs--26 mt-lg-40 mt-mobile-20 editor" data-aos="fadeIn .8s ease-in-out .4s">[\s\S]*?<\/div>/;

const newEditorBlock = `<div class="fs--26 mt-lg-40 mt-mobile-20 editor" data-aos="fadeIn .8s ease-in-out .4s">
                    <p>Designer com mais de 2 anos de experiência em branding, campanhas e direção de arte. Foco em soluções visuais criativas e estratégicas que geram impacto real.</p>
                </div>`;

if (oldEditorBlock.test(html)) {
  html = html.replace(oldEditorBlock, newEditorBlock);
  console.log('Shortened bio text in .editor successfully!');
}

// 3. Atualizar footer title para Luisa Felix
const oldFooterTitle = /<h2 class="title split-words words lines splitting" data-aos="d:loop"[^>]*><span class="word first-word wrapper-mask" data-word="Oliva"[\s\S]*?<\/h2>/;

const newFooterTitle = `<h2 class="title split-words words lines splitting" data-aos="d:loop" style="--word-total: 2; --line-total: 1;"><span class="word first-word wrapper-mask" data-word="Luisa" style="--word-index: 0; --line-index: 0;"><span class="line-0">Luisa<span>&nbsp;</span></span></span><span class="word last-word wrapper-mask" data-word="Felix" style="--word-index: 1; --line-index: 0;"><span class="line-0">Felix<span>&nbsp;</span></span></span></h2>`;

if (oldFooterTitle.test(html)) {
  html = html.replace(oldFooterTitle, newFooterTitle);
  console.log('Updated footer title to Luisa Felix!');
}

fs.writeFileSync('./index.html', html, 'utf-8');
console.log('Finished updating index.html!');
