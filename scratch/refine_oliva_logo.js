const fs = require('fs');

// 1. Atualizar css/app.css
let css = fs.readFileSync('./css/app.css', 'utf-8');

// Remover regras antigas de LOGO OLIVA CUSTOM SYSTEM se existirem
const customIdx = css.indexOf('/* ============================================================');
if (customIdx !== -1) {
  css = css.substring(0, customIdx);
}

const refinedCss = `
/* ============================================================
   REFINED LOGO OLIVA SYSTEM (HEADER & PRELOADER)
   ============================================================ */

/* 1. Header Logo */
#header .container-logo {
  opacity: 1 !important;
  visibility: visible !important;
  pointer-events: auto !important;
  display: flex !important;
  align-items: center !important;
}

#header .container-logo .logo {
  display: inline-flex !important;
  align-items: center !important;
  opacity: 1 !important;
  visibility: visible !important;
  pointer-events: auto !important;
  text-decoration: none !important;
  position: relative !important;
}

#header .container-logo .logo .header-logo-oliva {
  display: inline-flex !important;
  align-items: baseline !important;
  opacity: 1 !important;
  visibility: visible !important;
  position: relative !important;
  pointer-events: auto !important;
  font-family: "BLMelody", "Neue Montreal", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
  font-size: 5.4rem !important;
  font-weight: 700 !important;
  letter-spacing: -0.04em !important;
  line-height: 1 !important;
  color: var(--black-1) !important;
  transition: opacity 0.3s ease;
}

#header .container-logo .logo .header-logo-oliva .dot {
  display: inline-block !important;
  opacity: 1 !important;
  position: relative !important;
  color: var(--black-1) !important;
  margin-left: 0.04em !important;
}

@media only screen and (min-width: 767.98px) and (max-width: 1025px) {
  #header .container-logo .logo .header-logo-oliva {
    font-size: 3.6rem !important;
  }
}

@media only screen and (max-width: 767.98px) {
  #header .container-logo .logo .header-logo-oliva {
    font-size: 2.6rem !important;
  }
}

/* 2. Preloader Dual Curtain Logo */
.loader-logo-oliva {
  display: flex !important;
  flex-direction: column !important;
  align-items: center !important;
  justify-content: center !important;
  text-align: center !important;
  position: relative !important;
  mix-blend-mode: difference !important;
  color: #ffffff !important;
  z-index: 10 !important;
  user-select: none !important;
  pointer-events: none !important;
}

.loader-logo-oliva .loader-brand-main {
  font-family: "BLMelody", "Neue Montreal", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
  font-size: clamp(5rem, 9vw, 10.5rem) !important;
  font-weight: 700 !important;
  letter-spacing: -0.045em !important;
  line-height: 0.95 !important;
  color: #ffffff !important;
  margin-bottom: 1.4rem !important;
  display: block !important;
}

.loader-logo-oliva .loader-brand-main .dot {
  color: #ffffff !important;
  margin-left: 0.04em !important;
  display: inline-block !important;
}

.loader-logo-oliva .loader-brand-sub {
  font-family: "BLMelody", "Neue Montreal", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
  font-size: clamp(1.1rem, 1.35vw, 1.6rem) !important;
  font-weight: 500 !important;
  letter-spacing: 0.38em !important;
  text-transform: uppercase !important;
  color: #ffffff !important;
  opacity: 0.85 !important;
  margin-left: 0.38em !important; /* compensação visual do letter-spacing */
  display: block !important;
}

@media only screen and (max-width: 767.98px) {
  .loader-logo-oliva .loader-brand-main {
    font-size: 4.6rem !important;
    margin-bottom: 1rem !important;
  }
  .loader-logo-oliva .loader-brand-sub {
    font-size: 1.1rem !important;
    letter-spacing: 0.28em !important;
    margin-left: 0.28em !important;
  }
}

/* Transições sincronizadas com o preloader */
body[data-load="first-loading"] #loader .loader-logo-oliva {
  opacity: 1 !important;
  transition: all 1s cubic-bezier(0.645, 0.045, 0.355, 1) !important;
  transition-delay: 0s !important;
}

body[data-load="first-leaving"] #loader .loader-logo-oliva {
  opacity: 0 !important;
  transition: all 0.6s cubic-bezier(0.645, 0.045, 0.355, 1) !important;
  transition-delay: 1s !important;
}
`;

css += refinedCss;
fs.writeFileSync('./css/app.css', css, 'utf-8');
console.log('css/app.css updated with Refined Logo Oliva system!');

// 2. Atualizar index.html
let html = fs.readFileSync('./index.html', 'utf-8');

// Substituir conteúdo do loader
html = html.replace(
  /<div id="loader"[\s\S]*?<div class="flex-center align-self-center w-100">[\s\S]*?<\/div>[\s\S]*?<\/div>/,
  `<div id="loader" data-cursor-style="default">
    <div class="flex-center align-self-center w-100">
        <div class="loader-logo-oliva">
            <span class="loader-brand-main">OLIVA<span class="dot">.</span></span>
            <span class="loader-brand-sub">Design &amp; Direção de Arte</span>
        </div>
    </div>
</div>`
);

// Substituir conteúdo do header logo
html = html.replace(
  /<div class="container-logo"[\s\S]*?<\/div>/,
  `<div class="container-logo" data-cursor-style="default">
                    <a href="./" class="logo link-header-home" data-pjax="" aria-label="Oliva" data-menu-close="" data-pjax-state="">
                        <div class="header-logo-oliva">OLIVA<span class="dot">.</span></div>
                    </a>
                </div>`
);

fs.writeFileSync('./index.html', html, 'utf-8');
console.log('index.html updated successfully!');
