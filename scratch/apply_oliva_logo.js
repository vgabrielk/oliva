const fs = require('fs');

// 1. Atualizar css/app.css
let css = fs.readFileSync('./css/app.css', 'utf-8');
const customCss = `
/* ============================================================
   LOGO OLIVA CUSTOM SYSTEM (HEADER & PRELOADER)
   ============================================================ */
.container-logo .logo .logo-brand-oliva {
  font-family: campaign, BLMelody, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  font-size: 6.6rem;
  font-weight: 500;
  line-height: 1;
  letter-spacing: -0.025em;
  color: var(--black-1);
  display: inline-flex;
  align-items: flex-start;
  transition: color 0.4s ease;
}
.container-logo .logo .logo-brand-oliva sup {
  font-size: 0.35em;
  top: 0.12em;
  font-weight: 400;
  margin-left: 0.12em;
  position: relative;
}
@media only screen and (min-width: 767.98px) and (max-width: 1025px) {
  .container-logo .logo .logo-brand-oliva {
    font-size: 4rem;
  }
}
@media only screen and (max-width: 767.98px) {
  .container-logo .logo .logo-brand-oliva {
    font-size: 3rem;
  }
}

.loader-logo-oliva {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  position: relative;
  mix-blend-mode: difference;
  color: #fff;
  z-index: 10;
  will-change: opacity, transform;
}
.loader-logo-oliva .loader-brand-title {
  font-family: campaign, BLMelody, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  font-size: 8.5rem;
  font-weight: 500;
  line-height: 1;
  letter-spacing: -0.03em;
  margin-bottom: 0.8rem;
  display: block;
}
.loader-logo-oliva .loader-brand-serif {
  font-family: "Leitura News", Georgia, serif;
  font-size: 5.8rem;
  font-weight: 400;
  line-height: 1.15;
  letter-spacing: -0.015em;
  display: block;
}
.loader-logo-oliva .loader-brand-serif sup {
  font-size: 0.35em;
  top: -0.6em;
  font-weight: 400;
  margin-left: 0.15em;
  position: relative;
}

@media only screen and (max-width: 1025px) {
  .loader-logo-oliva .loader-brand-title {
    font-size: 5.2rem;
  }
  .loader-logo-oliva .loader-brand-serif {
    font-size: 3.6rem;
  }
}
@media only screen and (max-width: 767.98px) {
  .loader-logo-oliva .loader-brand-title {
    font-size: 4rem;
  }
  .loader-logo-oliva .loader-brand-serif {
    font-size: 2.8rem;
  }
}

body[data-load="first-loading"] #loader .loader-logo-oliva {
  opacity: 1;
  transition: all 1s cubic-bezier(0.645, 0.045, 0.355, 1);
  transition-delay: 0s;
}
body[data-load="first-leaving"] #loader .loader-logo-oliva {
  opacity: 0;
  transition: all 0.6s cubic-bezier(0.645, 0.045, 0.355, 1);
  transition-delay: 1s;
}
`;

if (!css.includes('LOGO OLIVA CUSTOM SYSTEM')) {
  css += customCss;
  fs.writeFileSync('./css/app.css', css, 'utf-8');
  console.log('Added custom logo CSS to css/app.css');
}

// 2. Atualizar index.html
let html = fs.readFileSync('./index.html', 'utf-8');

// Substituir o ícone antigo no loader por .loader-logo-oliva
html = html.replace(
  /<div class="flex-center align-self-center w-100">[\s\S]*?<i class="icon-artefato-design-strategy-loader"><\/i>[\s\S]*?<\/div>/,
  `<div class="flex-center align-self-center w-100">
        <div class="loader-logo-oliva">
            <span class="loader-brand-title">Oliva</span>
            <span class="loader-brand-serif">Design &amp;</span>
            <span class="loader-brand-serif">Strategy<sup>®</sup></span>
        </div>
    </div>`
);

// Substituir o logo no header
const oldHeaderLogo = `<div class="container-logo" data-cursor-style="default">
                    <a href="https://estudioartefato.com/" class="logo link-header-home" data-pjax="" aria-label="Artefato Design" data-menu-close="" data-pjax-state="">
                        <i class="icon-logo"></i>
                        <i class="icon-logo-artefatools"></i>
                        <span>Artefato Design</span>
                    </a>
                    <a href="https://estudioartefato.com/artefatools" class="logo link-header-artefatools" data-pjax="" aria-label="Artefato Design" data-menu-close="" data-pjax-state="">
                        <i class="icon-logo"></i>
                        <i class="icon-logo-artefatools"></i>
                        <span>Artefato Design</span>
                    </a>
                </div>`;

const newHeaderLogo = `<div class="container-logo" data-cursor-style="default">
                    <a href="./" class="logo link-header-home" data-pjax="" aria-label="Oliva" data-menu-close="" data-pjax-state="">
                        <span class="logo-brand-oliva">Oliva<sup>®</sup></span>
                    </a>
                </div>`;

if (html.includes('class="icon-logo"')) {
  html = html.replace(oldHeaderLogo, newHeaderLogo);
  console.log('Replaced header logo');
} else {
  console.log('Header logo pattern check needed or already replaced');
}

fs.writeFileSync('./index.html', html, 'utf-8');
console.log('Updated index.html with new Oliva logo!');
