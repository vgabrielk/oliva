const fs = require('fs');

let html = fs.readFileSync('./index.html', 'utf-8');

// 1. Remover o container-language (PT/EN)
const langRegex = /<div class="container-language mr-lg-50 mr-mobile-15">[\s\S]*?<\/div>/;
if (langRegex.test(html)) {
  html = html.replace(langRegex, '');
  console.log('Removed container-language (PT/EN) successfully.');
} else {
  console.log('container-language not found by regex');
}

// 2. Metadados do site
html = html.replace(
  '<meta property="og:url" content="https://estudioartefato.com/projetos/jordy">',
  '<meta property="og:url" content="./">'
);
html = html.replace(
  '<meta name="creator" content="Artefato + Programatório">',
  '<meta name="creator" content="Oliva Design Studio">'
);
html = html.replace(
  '<meta property="og:site_name" content="Artefato Design">',
  '<meta property="og:site_name" content="Oliva Design">'
);

// 3. Links do Menu
html = html.replace(
  'data-href="https://estudioartefato.com#sobre"',
  'data-href="#sobre"'
);
html = html.replace(
  'href="https://estudioartefato.com/projetos"',
  'href="#projetos"'
);
html = html.replace(
  'href="https://estudioartefato.com/artefatools"',
  'href="#artefatools"'
);
html = html.replace(
  'href="https://estudioartefato.com/defato"',
  'href="#defato"'
);
html = html.replace(
  'href="https://estudioartefato.com/contato"',
  'href="#footer" data-scrollto="footer"'
);

// 4. Link "Clique aqui para entrar em contato"
html = html.replace(
  'href="https://estudioartefato.com#contato" data-scrollto="contato"',
  'href="#footer" data-scrollto="footer"'
);
html = html.replace(
  'href="https://estudioartefato.com/contato"',
  'href="#footer" data-scrollto="footer"'
);

// 5. Contatos e Redes do Footer
html = html.replace(
  '<a href="mailto:comercial@estudioartefato.com" class="btn-underline-black" data-pjax-state="">\n        <span>comercial@estudioartefato.com</span>\n    </a>',
  '<a href="mailto:contato@oliva.design" class="btn-underline-black" data-pjax-state="">\n        <span>contato@oliva.design</span>\n    </a>'
);
html = html.replace(
  'href="https://www.instagram.com/estudioartefato/"',
  'href="https://www.instagram.com/"'
);
html = html.replace(
  'href="https://estudioartefato.com/politica-privacidade"',
  'href="#"'
);
html = html.replace(
  'href="https://estudioartefato.com/politica-privacidade"',
  'href="#"'
);
html = html.replace(
  'href="https://estudioartefato.com/politica-privacidade"',
  'href="#"'
);
html = html.replace(
  'href="https://www.tiktok.com/@estudioartefato?_t=ZM-8yPfihvArqw&amp;_r=1"',
  'href="https://www.tiktok.com/"'
);

// 6. contactURL no script
html = html.replace(
  'contactURL: "https://estudioartefato.com/contact/send"',
  'contactURL: "#"'
);

fs.writeFileSync('./index.html', html, 'utf-8');
console.log('Successfully updated index.html!');

// Verificar se restou algum link externo para https://estudioartefato.com/
const remainingLinks = [...html.matchAll(/href="[^"]*estudioartefato[^"]*"/g)].map(m => m[0]);
console.log('Remaining href matches with estudioartefato:', remainingLinks);
