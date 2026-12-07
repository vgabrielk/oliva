const fs = require('fs');

let css = fs.readFileSync('./css/app.css', 'utf-8');

const loaderFixCss = `
/* ============================================================
   FIX FULLSCREEN LOADER VIEWPORT GAP & SUBPIXEL BLEED
   ============================================================ */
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
  background-color: var(--black-1) !important;
  z-index: 99999 !important;
}

#loader:before {
  content: "" !important;
  display: block !important;
  position: absolute !important;
  top: -2px !important;
  left: -2px !important;
  right: -2px !important;
  bottom: -2px !important;
  width: calc(100% + 4px) !important;
  height: calc(100% + 4px) !important;
  background-color: var(--beige-1) !important;
  z-index: 5 !important;
  transform-origin: top !important;
}

#loader:after {
  content: "" !important;
  display: block !important;
  position: absolute !important;
  top: -2px !important;
  left: -2px !important;
  right: -2px !important;
  bottom: -2px !important;
  width: calc(100% + 4px) !important;
  height: calc(100% + 4px) !important;
  background-color: var(--black-1) !important;
  z-index: 6 !important;
  transform-origin: bottom !important;
}

body[data-load="first-loading"] #loader:after {
  transform: scaleY(1.02) !important;
}

body[data-load="first-leaving"] #loader:before {
  transform: scaleY(0) !important;
  transition: all 1s cubic-bezier(0.645, 0.045, 0.355, 1) !important;
  transition-delay: 1s !important;
}

body[data-load="first-leaving"] #loader:after {
  transform: scaleY(0) !important;
  transition: all 1s cubic-bezier(0.645, 0.045, 0.355, 1) !important;
  transition-delay: 0s !important;
}

body[data-load="first-done"] #loader {
  opacity: 0 !important;
  pointer-events: none !important;
  visibility: hidden !important;
}
`;

// Anexar ou substituir
if (css.includes('FIX FULLSCREEN LOADER VIEWPORT GAP')) {
  css = css.replace(/\/\* ============================================================\s+FIX FULLSCREEN LOADER VIEWPORT GAP[\s\S]*?body\[data-load="first-done"\] #loader \{[\s\S]*?\}/, loaderFixCss.trim());
} else {
  css += loaderFixCss;
}

fs.writeFileSync('./css/app.css', css, 'utf-8');
console.log('Successfully updated css/app.css with fullscreen loader gap fix!');
