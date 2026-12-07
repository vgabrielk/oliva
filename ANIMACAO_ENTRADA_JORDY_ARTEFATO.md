# Guia de Engenharia Reversa e Prompt de Implementação
## Animações de Entrada e Reveal — Referência: estudioartefato.com/projetos/jordy

> **Objetivo:** Este documento detalha a arquitetura, CSS, JavaScript, curvas de bezier e estrutura HTML necessárias para recriar com precisão cirúrgica a animação de entrada do projeto **Jordy (Artefato Design)** em qualquer projeto web (HTML/CSS/JS puro, React, Next.js, Vue ou Webflow).

---

## 1. Visão Geral da Coreografia de Entrada

A experiência do site é baseada em uma **coreografia em 4 fases sequenciais**:

1. **Fase 1: Preloader com Cortina Dupla (Dual-Curtain Wipe) + Blend Mode Diference**
   - Um preloader em tela cheia (`#loader`) com duas camadas sobrepostas de cores contrastantes (uma bege de fundo e uma preta na frente).
   - O logo/símbolo central possui `mix-blend-mode: difference`, invertendo a cor conforme as cortinas se recolhem.
   - Na saída, a cortina da frente desliza/escala em Y (`scaleY(0)` para baixo), revelando a cortina secundária; após 1s de delay, a cortina secundária recolhe para cima (`scaleY(0)` para cima) e a logo some suavemente.

2. **Fase 2: Desmascaramento Tipográfico (Split-Text Mask Reveal com Curva Elástica)**
   - O título principal ("Jordy") e elementos de destaque utilizam **Split Masking** (`.split-words`, `.split-chars`, `.split-lines`).
   - Cada palavra ou letra fica contida em um `<span>` dentro de um contêiner com `overflow: hidden`.
   - As palavras surgem de baixo para cima (`translateY(100%)` -> `translateY(0)`), com easing de assinatura editorial: `cubic-bezier(.33, .32, .1, 1.03)` (começa dinâmico e tem uma desaceleração elástica muito sutil e sofisticada) e delay escalonado (*stagger*) de **32ms a 64ms**.

3. **Fase 3: Entrada Escalonada dos Metadados (Número, Serviços e Descrição)**
   - O número editorial ("01") entra sincronizado com o título em serifada elegante.
   - A lista de serviços/tags (`.list-services li`) surge em cascata (*stagger* progressivo).
   - O bloco de texto descritivo entra com fade suave (`fadeIn .8s ease-in-out .4s`).

4. **Fase 4: Revelação da Mídia Hero (Imagem / Vídeo)**
   - A imagem ou vídeo da coluna direita entra com delay de 400ms (`data-delay-desktop="400"`).
   - Aplica uma máscara de desvelamento horizontal via `clip-path` (`inset(0 0 0 100%)` para `inset(0 0 0 0)`) ou descompressão de escala de `scale(1.08)` para `scale(1)` com suavização inercial.

---

## 2. Especificação Técnica de Timings e Curvas (EASINGS)

| Elemento | Propriedade Animada | Duração | Curva Bézier / Easing | Delay / Stagger |
| :--- | :--- | :--- | :--- | :--- |
| **Cortina 1 (Frente - Preto)** | `transform: scaleY(0)` | `1.0s` | `cubic-bezier(0.645, 0.045, 0.355, 1.000)` *(easeInOutCubic)* | `0s` |
| **Cortina 2 (Fundo - Bege)** | `transform: scaleY(0)` | `1.0s` | `cubic-bezier(0.645, 0.045, 0.355, 1.000)` | `1.0s` |
| **Ícone do Loader** | `opacity: 0` | `0.6s` | `cubic-bezier(0.645, 0.045, 0.355, 1.000)` | `1.0s` |
| **Título (Split Words)** | `transform: translateY(0)` | `1.2s` | `cubic-bezier(0.330, 0.320, 0.100, 1.030)` *(Signature Elastic)* | `calc(var(--word-index) * 32ms + 0.2s)` |
| **Título (Split Chars)** | `transform: translateY(0)` | `1.2s` | `cubic-bezier(0.330, 0.320, 0.100, 1.030)` | `calc(var(--char-index) * 64ms)` |
| **Número ("01")** | `opacity` + `translateY` | `0.8s` | `cubic-bezier(0.785, 0.135, 0.150, 0.860)` | `0.1s` |
| **Tags de Serviços** | `opacity` + `translateY` | `0.6s` | `ease-in-out` | `0.1s * index` |
| **Imagem Hero** | `clip-path` ou `scale` | `1.2s` | `cubic-bezier(0.190, 1.000, 0.220, 1.000)` *(expoOut)* | `0.4s` |

---

## 3. Código Fonte de Implementação (HTML / CSS / JS)

### 3.1. Estrutura HTML

```html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Referência Jordy — Animação de Entrada</title>
  <link rel="stylesheet" href="style.css">
</head>
<body data-load="first-loading">

  <!-- PRELOADER DUAL CURTAIN -->
  <div id="loader" aria-hidden="true">
    <div class="loader-inner">
      <!-- Ícone / Logo central com efeito blend mode difference -->
      <div class="loader-logo">
        <svg viewBox="0 0 100 100" class="logo-symbol">
          <circle cx="50" cy="50" r="30" fill="white" />
        </svg>
      </div>
    </div>
  </div>

  <!-- CONTEÚDO PRINCIPAL -->
  <main class="page-content">
    <section class="hero-project">
      <div class="hero-container">
        
        <!-- Coluna de Tipografia e Dados -->
        <div class="hero-column-info">
          
          <div class="project-header">
            <!-- Título com efeito Split Masking -->
            <h1 class="project-title split-words" aria-label="Jordy">
              <!-- Renderizado via JS para suporte dinâmico -->
              Jordy
            </h1>
            <span class="project-number">01</span>
          </div>

          <!-- Tags de Serviços em Cascata -->
          <ul class="project-services">
            <li><span>Estratégia</span></li>
            <li><span>Motion Graphics</span></li>
            <li><span>Redesenho de Marca</span></li>
            <li><span>Web Design</span></li>
            <li><span>Branding</span></li>
          </ul>

          <!-- Descrição Editorial -->
          <div class="project-description">
            <p>
              A identidade visual traduz a essência artesanal e autoral do projeto,
              afastando-se de estéticas artificiais com base em iluminação natural e texturas orgânicas.
            </p>
          </div>
        </div>

        <!-- Coluna de Mídia Hero -->
        <div class="hero-column-media" data-delay="400">
          <div class="media-mask">
            <img src="hero-image.jpg" alt="Capa Jordy" class="hero-img">
          </div>
        </div>

      </div>
    </section>
  </main>

  <script src="main.js"></script>
</body>
</html>
```

---

### 3.2. Estilos CSS (`style.css`)

```css
:root {
  --bg-primary: #f4efe9;   /* Bege editorial claro */
  --bg-dark: #121212;      /* Preto profundo */
  --text-primary: #121212;
  --font-serif: "Leitura News", Georgia, serif;
  --font-sans: "Campaign", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  
  /* Curvas características */
  --ease-elastic: cubic-bezier(0.33, 0.32, 0.1, 1.03);
  --ease-curtain: cubic-bezier(0.645, 0.045, 0.355, 1);
  --ease-reveal: cubic-bezier(0.19, 1, 0.22, 1);
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  background-color: var(--bg-primary);
  color: var(--text-primary);
  font-family: var(--font-sans);
  overflow-x: hidden;
}

body.overflow-hidden {
  overflow: hidden;
}

/* ========================================================
   1. PRELOADER COM DUPLA CORTINA (DUAL CURTAIN WIPE)
   ======================================================== */
#loader {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: auto;
  opacity: 1;
}

/* Cortina de Fundo (Camada 1 - Bege) */
#loader::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: var(--bg-primary);
  z-index: 1;
  transform-origin: top;
  transform: scaleY(1);
  will-change: transform;
}

/* Cortina da Frente (Camada 2 - Preto) */
#loader::after {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: var(--bg-dark);
  z-index: 2;
  transform-origin: bottom;
  transform: scaleY(1);
  will-change: transform;
}

/* Logo central invertida */
.loader-inner {
  position: relative;
  z-index: 10;
  mix-blend-mode: difference;
}

.loader-logo {
  width: 100px;
  height: 100px;
  opacity: 1;
  transition: opacity 0.6s var(--ease-curtain);
}

.loader-logo svg {
  width: 100%;
  height: 100%;
}

/* Estados controlados por data-load no <body> */

/* Estado 1: Carregando */
body[data-load="first-loading"] #loader::after {
  transform: scaleY(1);
  transition: transform 1s var(--ease-curtain) 0s;
}

body[data-load="first-loading"] .loader-logo {
  opacity: 1;
}

/* Estado 2: Saindo (Leaving) - O desvelamento ocorre aqui! */
body[data-load="first-leaving"] #loader::after {
  transform: scaleY(0);
  transition: transform 1s var(--ease-curtain) 0s;
}

body[data-load="first-leaving"] #loader::before {
  transform: scaleY(0);
  transition: transform 1s var(--ease-curtain) 1s; /* Delay de 1s */
}

body[data-load="first-leaving"] .loader-logo {
  opacity: 0;
  transition: opacity 0.6s var(--ease-curtain) 1s; /* Some junto com a segunda cortina */
}

/* Estado 3: Finalizado (Done) */
body[data-load="done"] #loader {
  opacity: 0;
  pointer-events: none;
  visibility: hidden;
  transition: visibility 0s 2.2s;
}

/* ========================================================
   2. REVEAL TIPOGRÁFICO (SPLIT MASK SLIDE-UP)
   ======================================================== */
.split-words,
.split-chars,
.split-lines {
  overflow: hidden;
}

.split-words .wrapper-mask {
  overflow: hidden;
  display: inline-block;
  padding-bottom: 0.2ch;
  margin-bottom: -0.2ch;
  vertical-align: top;
}

.split-words .wrapper-mask > span {
  display: inline-block;
  transform: translateY(115%);
  opacity: 0;
  will-change: transform, opacity;
}

/* Ativação quando a página entra no estado 'done' */
body[data-load="done"] .split-words .wrapper-mask > span {
  animation: slideUpTitle 1.2s var(--ease-elastic) both;
  animation-delay: calc(var(--word-index, 0) * 45ms + var(--split-delay, 0.25s));
}

@keyframes slideUpTitle {
  0% {
    opacity: 0;
    transform: translateY(115%);
  }
  100% {
    opacity: 1;
    transform: translateY(0);
  }
}

/* ========================================================
   3. HERO POST LAYOUT & STAGGER ELEMENTS
   ======================================================== */
.hero-project {
  min-height: 100vh;
  padding: 100px 5vw 60px;
}

.hero-container {
  display: grid;
  grid-template-columns: 1fr 1.6fr;
  gap: 4vw;
  align-items: start;
}

@media (max-width: 900px) {
  .hero-container {
    grid-template-columns: 1fr;
  }
}

.project-header {
  display: flex;
  align-items: baseline;
  gap: 1.5rem;
  margin-bottom: 2rem;
}

.project-title {
  font-family: var(--font-serif);
  font-size: clamp(3.5rem, 8vw, 7.5rem);
  font-weight: 400;
  line-height: 0.95;
  letter-spacing: -0.02em;
}

.project-number {
  font-family: var(--font-serif);
  font-size: clamp(1.8rem, 3.5vw, 3rem);
  font-weight: 300;
  opacity: 0;
  transform: translateY(20px);
  will-change: transform, opacity;
}

body[data-load="done"] .project-number {
  animation: fadeUpItem 0.9s var(--ease-reveal) 0.35s both;
}

/* Lista de Serviços (Tags com Stagger) */
.project-services {
  list-style: none;
  margin-bottom: 2.5rem;
  border-top: 1px solid rgba(0,0,0,0.1);
  padding-top: 1.2rem;
}

.project-services li {
  font-size: 1.15rem;
  line-height: 1.8;
  font-weight: 300;
  opacity: 0;
  transform: translateY(15px);
}

body[data-load="done"] .project-services li {
  animation: fadeUpItem 0.7s var(--ease-reveal) both;
}

/* Delays escalonados para cada tag */
body[data-load="done"] .project-services li:nth-child(1) { animation-delay: 0.4s; }
body[data-load="done"] .project-services li:nth-child(2) { animation-delay: 0.48s; }
body[data-load="done"] .project-services li:nth-child(3) { animation-delay: 0.56s; }
body[data-load="done"] .project-services li:nth-child(4) { animation-delay: 0.64s; }
body[data-load="done"] .project-services li:nth-child(5) { animation-delay: 0.72s; }

/* Parágrafo de Descrição */
.project-description {
  font-size: 1.1rem;
  line-height: 1.6;
  opacity: 0;
  transform: translateY(20px);
}

body[data-load="done"] .project-description {
  animation: fadeUpItem 0.8s ease-in-out 0.8s both;
}

@keyframes fadeUpItem {
  0% {
    opacity: 0;
    transform: translateY(20px);
  }
  100% {
    opacity: 1;
    transform: translateY(0);
  }
}

/* ========================================================
   4. ENTRADA DA MÍDIA HERO COM MÁSCARA (CLIP-PATH OU SCALE)
   ======================================================== */
.hero-column-media {
  position: relative;
  overflow: hidden;
}

.media-mask {
  position: relative;
  width: 100%;
  aspect-ratio: 16/10;
  overflow: hidden;
  clip-path: inset(0 0 0 100%); /* Oculto inicialmente pela direita */
  will-change: clip-path;
}

.hero-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transform: scale(1.1); /* Zoom sutil que desce para 1 */
  will-change: transform;
}

body[data-load="done"] .media-mask {
  animation: revealClipRight 1.3s var(--ease-reveal) 0.45s both;
}

body[data-load="done"] .hero-img {
  animation: scaleDownMedia 1.5s var(--ease-reveal) 0.45s both;
}

@keyframes revealClipRight {
  0% {
    clip-path: inset(0 0 0 100%);
  }
  100% {
    clip-path: inset(0 0 0 0%);
  }
}

@keyframes scaleDownMedia {
  0% {
    transform: scale(1.12);
  }
  100% {
    transform: scale(1);
  }
}
```

---

### 3.3. Script de Orquestração (`main.js`)

```javascript
/**
 * Orquestrador de Animações de Entrada (Inspirado em estudioartefato.com/projetos/jordy)
 */

document.addEventListener("DOMContentLoaded", () => {
  // 1. Inicializa o Split de Palavras para o Título
  splitWords(".split-words");

  // 2. Trava o scroll durante o loading
  document.body.classList.add("overflow-hidden");

  // 3. Orquestração do Preloader
  const preloaderDuration = 1200; // Tempo de carregamento simulado/real dos assets

  setTimeout(() => {
    // Fase 'leaving': dispara o recolhimento das cortinas
    document.body.dataset.load = "first-leaving";

    // Fase 'done': após as cortinas saírem completamente (1s cortina 1 + 1s cortina 2)
    setTimeout(() => {
      document.body.dataset.load = "done";
      document.body.classList.remove("overflow-hidden");
    }, 1800); // 1.8s sincronizado com o fim das cortinas

  }, preloaderDuration);
});

/**
 * Função utilitária para envelopar palavras em máscaras (<div class="wrapper-mask"><span>palavra</span></div>)
 */
function splitWords(selector) {
  const elements = document.querySelectorAll(selector);

  elements.forEach((el) => {
    const text = el.innerText.trim();
    const words = text.split(/\s+/);
    el.innerHTML = "";

    words.forEach((word, index) => {
      const wrapper = document.createElement("span");
      wrapper.className = "wrapper-mask";

      const span = document.createElement("span");
      span.textContent = word;
      span.style.setProperty("--word-index", index);

      wrapper.appendChild(span);
      el.appendChild(wrapper);

      // Adiciona espaço entre as palavras se não for a última
      if (index < words.length - 1) {
        el.appendChild(document.createTextNode(" "));
      }
    });
  });
}
```

---

## 4. Prompt Pronto para Enviar para Outra IA

> Você pode copiar e colar o texto abaixo diretamente para qualquer IA (ChatGPT, Claude, etc.):

```text
Olá! Preciso que você implemente no meu site a mesma animação de abertura e entrada de página que existe no site de referência https://estudioartefato.com/projetos/jordy (Artefato Design).

A engenharia reversa do comportamento identificou os seguintes requisitos essenciais:

1. PRELOADER COM DUPLA CORTINA (Dual Curtain Wipe):
   - Uma cortina preta frontal e uma cortina bege no fundo ocupando 100vw e 100vh.
   - O ícone central tem 'mix-blend-mode: difference' para inverter a cor conforme o fundo passa.
   - Ao descarregar, a cortina preta sai primeiro com 'scaleY(0)' (origem inferior) em 1s com a curva cubic-bezier(0.645, 0.045, 0.355, 1).
   - A cortina bege de fundo recolhe 1 segundo depois (delay 1s) para o topo ('scaleY(0)', origem superior).
   - O ícone some junto com a segunda cortina.

2. TÍTULO PRINCIPAL COM SPLIT MASK REVEAL:
   - O título principal deve ter as palavras envelopadas em contêineres com 'overflow: hidden'.
   - Cada palavra sobe de 'translateY(115%)' para '0%' usando a curva elástica característica: 'cubic-bezier(0.33, 0.32, 0.1, 1.03)' com duração de 1.2s.
   - Aplique um escalonamento (stagger) de aproximadamente 40ms por palavra.

3. METADADOS E TAGS EM CASCATA:
   - O número de identificação do projeto ("01") e a lista de categorias/serviços devem surgir de baixo para cima com fade e stagger progressivo.
   - O parágrafo descritivo entra com fade sutil após as tags.

4. REVELAÇÃO DA MÍDIA HERO (IMAGEM/VÍDEO):
   - A imagem ou vídeo do projeto entra com delay de ~400ms através de um 'clip-path: inset(0 0 0 100%)' abrindo para 'inset(0 0 0 0)' e uma descompressão suave de escala de 1.12 para 1.0.

Por favor, forneça o código completo e adaptado (HTML, CSS e JavaScript) pronto para uso, mantendo o nível de acabamento refinado e de alta estética.
```
