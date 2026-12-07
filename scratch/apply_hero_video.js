const fs = require('fs');

// ========================================================
// 1. ATUALIZAR CSS/APP.CSS COM AS REGRAS DO HERO VIDEO
// ========================================================
let appCss = fs.readFileSync('./css/app.css', 'utf-8');

const customMarker = '/* ============================================================';
const markerIdx = appCss.indexOf(customMarker);
if (markerIdx !== -1) {
  appCss = appCss.substring(0, markerIdx).trimEnd() + '\n\n';
}

const brandCss = `/* ============================================================
   IDENTIDADE VISUAL OFICIAL - OLIVA / LUISA FELIX
   Cores:
     Lime Cream:  #EBFFAA (fundo suave, destaque claro, contraste)
     Lavender:    #F607FF (destaque vibrante, CTAs, hovers, acentos)
     Dark Purple: #3D104B (principal escuro, textos, contrastes, footer)
   ============================================================ */

:root {
  --black-1: #3D104B !important;
  --gray-1: rgba(61, 16, 75, 0.15) !important;
  --gray-2: #3D104B !important;
  --white-1: #FFFFFF !important;
  --white-2: #EBFFAA !important;
  --white-3: rgba(235, 255, 170, 0.7) !important;
  --red-1: #F607FF !important;
  --green-1: #EBFFAA !important;
  --beige-1: #EBFFAA !important;
  --dark-purple: #3D104B !important;
  --lime-cream: #EBFFAA !important;
  --lavender: #F607FF !important;
  --bg-active: #3D104B !important;
  --bg-header: #FFFFFF !important;
  --menu-color: #3D104B !important;
}

/* ------------------------------------------------------------
   1. MOUSE / CURSOR CUSTOMIZADO COM cursor.png
   ------------------------------------------------------------ */
html, body, a, button, input, textarea, select, [role="button"], label, .container-link, .btn-tag, * {
  cursor: url('../images/cursor-32.png') 16 16, auto !important;
}

.cursor-wrapper {
  display: none !important;
}

/* ------------------------------------------------------------
   2. FUNDO GERAL, TIPOGRAFIA E CORES DE BASE
   Fundo branco editorial para contrastar com a cortina Lime Cream que sobe
   ------------------------------------------------------------ */
html, body {
  background-color: #FFFFFF !important;
  color: #3D104B !important;
}

.wrapper,
#pg-projetos-post,
.projetos-post-intro,
.projetos-post-content {
  background-color: #FFFFFF !important;
  color: #3D104B !important;
}

h1, h2, h3, h4, h5, h6,
.title, .number, .editor, p, span, li, a {
  color: #3D104B;
}

/* Linhas divisórias das listas de serviços e seções */
#pg-projetos-post .projetos-post-intro .column-1 .list-services li:first-child:before,
#pg-projetos-post .projetos-post-intro .column-1 .list-services li:nth-child(odd):after,
#pg-projetos-post .projetos-post-intro .column-1 .list-services li:before,
#pg-projetos-post .projetos-post-intro .column-1 .list-services li:after {
  background: #3D104B !important;
}

/* Sublinhados interativos com Lavender vibrante */
.btn-underline-black span,
.btn-underline span {
  background-image: linear-gradient(90deg, #F607FF 100%, #F607FF 0) !important;
}
.btn-underline-black:hover span,
.btn-underline:hover span,
.active.btn-underline-black span {
  background-image: linear-gradient(90deg, #F607FF, #F607FF) !important;
}

/* Seleção de texto de alto contraste */
::selection {
  background-color: #F607FF !important;
  color: #FFFFFF !important;
}
::-moz-selection {
  background-color: #F607FF !important;
  color: #FFFFFF !important;
}

/* Scrollbar estilizada */
::-webkit-scrollbar-track {
  background: #FFFFFF !important;
}
::-webkit-scrollbar-thumb {
  background: #3D104B !important;
  border-radius: 1rem !important;
  border: 2px solid #FFFFFF !important;
}
::-webkit-scrollbar-thumb:hover {
  background: #F607FF !important;
}

/* ------------------------------------------------------------
   3. HEADER & LOGO SYSTEM
   ------------------------------------------------------------ */
#header {
  --bg-header: #FFFFFF !important;
  --menu-color: #3D104B !important;
  --color: #3D104B !important;
  background-color: rgba(255, 255, 255, 0.95) !important;
  backdrop-filter: blur(12px) !important;
  -webkit-backdrop-filter: blur(12px) !important;
  border-bottom: 1px solid rgba(61, 16, 75, 0.08) !important;
}

#header:after {
  background: transparent !important;
}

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
  text-decoration: none !important;
  position: relative !important;
}

.header-brand-logo {
  height: clamp(34px, 4vw, 44px) !important;
  width: auto !important;
  max-width: 180px !important;
  object-fit: contain !important;
  display: block !important;
  transition: opacity 0.4s cubic-bezier(0.645, 0.045, 0.355, 1), transform 0.4s ease !important;
}

.header-brand-logo.logo-theme-purple {
  display: block !important;
  opacity: 1 !important;
}
.header-brand-logo.logo-theme-white {
  display: none !important;
  opacity: 0 !important;
}

body.menu-active #header {
  background-color: transparent !important;
  border-bottom: none !important;
}
body.menu-active .header-brand-logo.logo-theme-purple {
  display: none !important;
  opacity: 0 !important;
}
body.menu-active .header-brand-logo.logo-theme-white {
  display: block !important;
  opacity: 1 !important;
}

/* Botão Hamburger */
#bt-menu .bar {
  fill: #3D104B !important;
  transition: fill 0.3s ease, transform 0.35s ease !important;
}
#bt-menu:hover .bar {
  fill: #F607FF !important;
}
body.menu-active #bt-menu .bar {
  fill: #EBFFAA !important;
}
body.menu-active #bt-menu:hover .bar {
  fill: #F607FF !important;
}

/* ------------------------------------------------------------
   4. MENU FULLSCREEN
   ------------------------------------------------------------ */
#header:before {
  background-color: #3D104B !important;
}

body.menu-active nav.menu {
  background: transparent !important;
}

.menu--wrapper .menu--list li .container-link {
  color: #EBFFAA !important;
  transition: color 0.3s ease, transform 0.3s ease !important;
}
.menu--wrapper .menu--list li .container-link:hover {
  color: #F607FF !important;
}
.menu--wrapper .menu--list li .container-link span {
  color: inherit !important;
}

/* ------------------------------------------------------------
   5. PRELOADER DUAL CURTAIN COM AS DUAS LOGOS E CONTRASTE VISÍVEL
   1ª Cortina (Desce): Dark Purple #3D104B com a Logo Branca
   2ª Cortina (Sobe): Lime Cream #EBFFAA com a Segunda Logo (Escura / Roxa #3D104B)
   Hold de visualização da 2ª logo: 0.75s a 1.5s
   Subida sobre a página branca: 1.5s a 2.25s
   ------------------------------------------------------------ */
#loader {
  position: fixed !important;
  inset: 0 !important;
  top: 0 !important;
  left: 0 !important;
  right: 0 !important;
  bottom: 0 !important;
  width: 100vw !important;
  min-width: 100vw !important;
  max-width: 100vw !important;
  height: 100vh !important;
  height: 100dvh !important;
  min-height: 100vh !important;
  min-height: 100dvh !important;
  overflow: hidden !important;
  background: transparent !important;
  z-index: 999999 !important;
  pointer-events: auto !important;
}

#loader:before,
#loader:after {
  display: none !important;
}

.loader__curtain {
  position: absolute !important;
  inset: 0 !important;
  top: 0 !important;
  left: 0 !important;
  width: 100% !important;
  height: 100% !important;
  overflow: hidden !important;
  will-change: clip-path, transform !important;
}

/* Cortina 1 (Trás): Fundo Lime Cream com a Segunda Logo (Escura / Roxa) */
.loader__curtain--light {
  background-color: #EBFFAA !important;
  z-index: 1 !important;
  clip-path: inset(0 0 0 0);
  box-shadow: 0 10px 40px rgba(61, 16, 75, 0.25) !important;
}

/* Cortina 2 (Frente): Fundo Dark Purple com a Primeira Logo (Branca) */
.loader__curtain--dark {
  background-color: #3D104B !important;
  z-index: 2 !important;
  clip-path: inset(0 0 0 0);
}

.loader__logo-wrapper {
  position: absolute !important;
  inset: 0 !important;
  width: 100vw !important;
  height: 100vh !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  pointer-events: none !important;
  user-select: none !important;
}

.loader-brand-logo {
  max-width: clamp(220px, 34vw, 360px) !important;
  height: auto !important;
  display: block !important;
  filter: drop-shadow(0 10px 25px rgba(0, 0, 0, 0.12)) !important;
}

body[data-load="first-loading"] .loader__curtain--dark,
body[data-load="first-loading"] .loader__curtain--light {
  clip-path: inset(0 0 0 0);
}

/* FASE DE SAÍDA (first-leaving):
   1. A cortina Dark Purple DESCE de 0s a 0.75s:
      Corta a logo branca de cima para baixo e revela a SEGUNDA LOGO (ESCURA / ROXA) sobre Lime Cream!
   2. HOLD: De 0.75s a 1.5s (0.75s de permanência), a cortina Lime Cream e a SEGUNDA LOGO ESCURA
      ficam 100% visíveis, estáticas e nítidas no centro da tela!
   3. A cortina Lime Cream SOBE de 1.5s a 2.25s:
      Recolhe para cima contra o fundo branco da página, tornando a subida do background 100% visível!
*/
body[data-load="first-leaving"] .loader__curtain--dark {
  clip-path: inset(100% 0 0 0) !important;
  transition: clip-path 0.75s cubic-bezier(0.645, 0.045, 0.355, 1) 0s !important;
}

body[data-load="first-leaving"] .loader__curtain--light {
  clip-path: inset(0 0 100% 0) !important;
  transition: clip-path 0.75s cubic-bezier(0.645, 0.045, 0.355, 1) 1.5s !important;
}

body[data-load="first-leaving"] .loader__curtain--light .loader__logo-wrapper {
  opacity: 0 !important;
  transition: opacity 0.35s ease 1.9s !important;
}

body[data-load="first-done"] #loader,
body[data-load="done"] #loader {
  opacity: 0 !important;
  pointer-events: none !important;
  visibility: hidden !important;
  display: none !important;
}

/* ------------------------------------------------------------
   6. FOOTER DE ALTO CONTRASTE (DARK PURPLE + LIME CREAM + LAVENDER)
   ------------------------------------------------------------ */
#footer {
  background-color: #3D104B !important;
  color: #EBFFAA !important;
  position: relative !important;
  padding-top: 10rem !important;
  padding-bottom: 10rem !important;
}

#footer h1, #footer h2, #footer h3, #footer p, #footer span, #footer address, #footer label {
  color: #EBFFAA !important;
}

#footer a {
  color: #EBFFAA !important;
  transition: color 0.3s ease !important;
}
#footer a:hover {
  color: #F607FF !important;
}

#footer .btn-underline-black span,
#footer .btn-underline-white span {
  color: #EBFFAA !important;
  background-image: linear-gradient(90deg, #F607FF 100%, #F607FF 0) !important;
}
#footer .btn-underline-black:hover span,
#footer .btn-underline-white:hover span {
  color: #F607FF !important;
  background-image: linear-gradient(90deg, #F607FF, #F607FF) !important;
}

#footer .list-social-media li a i {
  color: #F607FF !important;
}

/* Formulário de contato do Footer */
.form-contato-footer {
  --color: #EBFFAA !important;
  --label-color: #EBFFAA !important;
  --border-color: rgba(235, 255, 170, 0.3) !important;
}

.form-contato-footer label {
  color: #EBFFAA !important;
}

.form-contato-footer input,
.form-contato-footer textarea {
  color: #EBFFAA !important;
  border-bottom: 1px solid rgba(235, 255, 170, 0.35) !important;
  background: transparent !important;
  transition: border-color 0.3s ease !important;
}

.form-contato-footer input:focus,
.form-contato-footer textarea:focus {
  border-bottom-color: #F607FF !important;
  box-shadow: 0 1px 0 #F607FF !important;
  outline: none !important;
}

.form-contato-footer .container-submit .bt-submit {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  background-color: #F607FF !important;
  color: #3D104B !important;
  border: 1px solid #F607FF !important;
  padding: 1.3rem 3.8rem !important;
  border-radius: 4rem !important;
  font-weight: 700 !important;
  cursor: pointer !important;
  transition: transform 0.3s ease, background-color 0.3s ease, box-shadow 0.3s ease !important;
}

.form-contato-footer .container-submit .bt-submit .submit-text,
.form-contato-footer .container-submit .bt-submit i {
  color: #3D104B !important;
  font-weight: 700 !important;
}

.form-contato-footer .container-submit .bt-submit:hover {
  background-color: #EBFFAA !important;
  border-color: #EBFFAA !important;
  transform: translateY(-2px) !important;
  box-shadow: 0 8px 24px rgba(246, 7, 255, 0.4) !important;
}

.footer-brand-logo {
  max-height: 48px !important;
  width: auto !important;
  display: block !important;
  margin-bottom: 3.5rem !important;
}

/* ------------------------------------------------------------
   7. COOKIES BANNER
   ------------------------------------------------------------ */
.container-cookies {
  background: #3D104B !important;
  border: 1px solid rgba(235, 255, 170, 0.25) !important;
  box-shadow: 0 16px 40px rgba(61, 16, 75, 0.4) !important;
}

.container-cookies .text-cookies {
  color: #EBFFAA !important;
}

.container-cookies .text-cookies a {
  color: #F607FF !important;
}

.container-cookies .btn-cookies {
  background-color: #F607FF !important;
  color: #3D104B !important;
  border: none !important;
  font-weight: 700 !important;
  transition: all 0.3s ease !important;
}

.container-cookies .btn-cookies span {
  color: #3D104B !important;
}

.container-cookies .btn-cookies:hover {
  background-color: #EBFFAA !important;
}

/* ------------------------------------------------------------
   8. HERO VIDEO (ZERO INDÍCIO DE VÍDEO PLAYER / CONTROLES / INTERFACE)
   Age exatamente como uma imagem em movimento nativa
   ------------------------------------------------------------ */
.hero-media-video,
.projetos-post-intro .column-2 .container-img video {
  width: 100% !important;
  height: 100% !important;
  object-fit: cover !important;
  pointer-events: none !important;
  user-select: none !important;
  -webkit-user-select: none !important;
  outline: none !important;
  border: none !important;
  background: transparent !important;
}

.hero-media-video::-webkit-media-controls,
.hero-media-video::-webkit-media-controls-panel,
.hero-media-video::-webkit-media-controls-play-button,
.hero-media-video::-webkit-media-controls-start-playback-button,
.hero-media-video::-webkit-media-controls-enclosure,
.hero-media-video::-webkit-media-controls-overlay-play-button {
  display: none !important;
  -webkit-appearance: none !important;
  opacity: 0 !important;
  visibility: hidden !important;
  width: 0 !important;
  height: 0 !important;
}
`;

fs.writeFileSync('./css/app.css', appCss + brandCss, 'utf-8');
console.log('Successfully updated app.css with video hero styles!');

// ========================================================
// 2. ATUALIZAR INDEX.HTML: TROCAR A IMAGEM PELO VIDEO
// ========================================================
let html = fs.readFileSync('./index.html', 'utf-8');

// Localizar a tag antiga da imagem do hero
const oldHeroImgRegex = /<div class="col-lg-8 column-2 mt-mobile-40">[\s\S]*?<div class="container-img pointer-events-none"[^>]*>[\s\S]*?<\/div>[\s\S]*?<\/div>/;

const newHeroVideoHtml = `<div class="col-lg-8 column-2 mt-mobile-40">
                <div class="container-img pointer-events-none" data-delay-desktop="400">
                    <video src="images/video-inicial.mp4" data-src="images/video-inicial.mp4" data-preload="" data-autoplay="" autoplay loop muted playsinline webkit-playsinline disablepictureinpicture disableremoteplayback controlslist="nodownload nofullscreen noremoteplayback" class="media hero-media-video"></video>
                </div>
            </div>`;

if (oldHeroImgRegex.test(html)) {
  html = html.replace(oldHeroImgRegex, newHeroVideoHtml);
  console.log('Replaced hero image with video-inicial.mp4 in index.html!');
} else {
  console.log('Regex did not match hero image directly, trying fallback substring search');
  const imgTarget = 'src="https://estudioartefato.com/images/uploads/posts/desktop/prancheta-1.jpg"';
  const imgIdx = html.indexOf(imgTarget);
  if (imgIdx !== -1) {
    const parentStart = html.lastIndexOf('<div class="col-lg-8 column-2', imgIdx);
    const parentEnd = html.indexOf('</div>\n            </div>', imgIdx) + '</div>\n            </div>'.length;
    html = html.substring(0, parentStart) + newHeroVideoHtml + html.substring(parentEnd);
    console.log('Replaced hero image via fallback substring!');
  }
}

// Inserir script de autoplay silencioso garantido antes de </body> se ainda não existir
if (!html.includes('hero-media-video-script')) {
  const videoScript = `
  <script id="hero-media-video-script">
    (function() {
      function startHeroVideo() {
        var v = document.querySelector('.hero-media-video');
        if (v) {
          v.muted = true;
          v.defaultMuted = true;
          v.playsInline = true;
          var promise = v.play();
          if (promise && promise.catch) {
            promise.catch(function() {
              // Retry on first user interaction if browser policy blocks autoplay
              var resume = function() {
                v.play().catch(function() {});
                document.removeEventListener('click', resume);
                document.removeEventListener('touchstart', resume);
              };
              document.addEventListener('click', resume, { once: true });
              document.addEventListener('touchstart', resume, { once: true });
            });
          }
        }
      }
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', startHeroVideo);
      } else {
        startHeroVideo();
      }
      window.addEventListener('load', startHeroVideo);
    })();
  </script>`;
  html = html.replace('</body>', videoScript + '\n</body>');
  console.log('Added hero-media-video-script to index.html!');
}

// Atualizar cachebuster
html = html.replace(/css\/app\.css(\?v=[a-zA-Z0-9_-]+)?/g, 'css/app.css?v=videoInit1');

fs.writeFileSync('./index.html', html, 'utf-8');
console.log('Successfully updated index.html with video-inicial.mp4!');
