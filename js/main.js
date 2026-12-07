// Preloader and Entry Animation Orchestrator (Referência Jordy / Artefato Design)
(() => {
  let revealed = false;

  function triggerReveal() {
    if (revealed) return;
    revealed = true;

    // Inicia a animação de descer e subir logo que a página carrega
    setTimeout(() => {
      // Fase 1: Cortina preta desce (0.8s) e cortina bege sobe (0.8s)
      document.body.dataset.load = 'first-leaving';

      // Fase 2: Assim que a subida termina (1.6s), CARREGA O SITE LOGO e destrói o loader
      setTimeout(() => {
        document.body.dataset.load = 'done';
        document.body.classList.remove('overflow-hidden');
      }, 1600);
    }, 250);
  }

  if (document.readyState === 'complete') {
    triggerReveal();
  } else {
    window.addEventListener('load', triggerReveal);
    // Timeout de fallback para evitar travamentos em conexões lentas
    setTimeout(triggerReveal, 2000);
  }
})();

// Mobile nav toggle
const navToggle = document.querySelector('[data-nav-toggle]');
const header = document.querySelector('[data-header]');

if (navToggle) {
  navToggle.addEventListener('click', () => {
    const open = header.classList.toggle('nav-open');
    navToggle.setAttribute('aria-expanded', String(open));
  });

  document.querySelectorAll('.nav a').forEach((link) => {
    link.addEventListener('click', () => {
      header.classList.remove('nav-open');
      navToggle.setAttribute('aria-expanded', 'false');
    });
  });
}

// Hero video: force autoplay (some browsers need an explicit .play() call after
// the source is ready, even with the autoplay attribute) and never show any
// native control/indicator — the video must read exactly like a looping GIF.
(() => {
  const videos = document.querySelectorAll('[data-hero-video], .work__video');
  videos.forEach((video) => {
    video.muted = true;
    video.setAttribute('muted', '');
    video.removeAttribute('controls');

    const tryPlay = () => video.play().catch(() => {
      // Autoplay blocked (rare with muted video) — retry once on first
      // interaction, still without ever exposing play/pause controls.
      const resume = () => { video.play().catch(() => {}); };
      window.addEventListener('pointerdown', resume, { once: true });
      window.addEventListener('touchstart', resume, { once: true });
    });

    if (video.readyState >= 2) tryPlay();
    else video.addEventListener('loadeddata', tryPlay, { once: true });
  });
})();

// Hero: subtle pointer-driven parallax on the title block.
// PLACEHOLDER: cores/velocidade podem ser ajustadas; a lógica só lê
// --color-accent / --color-bg-inv do CSS, então trocar a paleta no CSS
// é suficiente para atualizar o visual em volta.
(() => {
  const hero = document.querySelector('[data-hero]');
  const content = document.querySelector('[data-hero-parallax]');
  if (!hero || !content) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion) return;

  const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
  let raf = null;

  function setPointerFromEvent(e) {
    const rect = hero.getBoundingClientRect();
    pointer.tx = (e.clientX - rect.left) / rect.width;
    pointer.ty = (e.clientY - rect.top) / rect.height;
  }

  hero.addEventListener('pointermove', setPointerFromEvent);
  hero.addEventListener('pointerdown', setPointerFromEvent);
  hero.addEventListener('pointerleave', () => { pointer.tx = 0.5; pointer.ty = 0.5; });

  function loop() {
    pointer.x += (pointer.tx - pointer.x) * 0.06;
    pointer.y += (pointer.ty - pointer.y) * 0.06;

    const dx = (pointer.x - 0.5) * 24; // px
    const dy = (pointer.y - 0.5) * 16; // px
    content.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`;

    raf = requestAnimationFrame(loop);
  }
  loop();
})();

// Scroll reveal for [data-reveal] blocks (about image, project items).
(() => {
  const targets = document.querySelectorAll('[data-reveal]');
  if (!targets.length) return;

  if (!('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -10% 0px' });

  targets.forEach((el) => observer.observe(el));
})();
