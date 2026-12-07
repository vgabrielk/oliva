const fs = require('fs');

let html = fs.readFileSync('./index.html', 'utf-8');

// 1. Atualizar o bloco de introdução com o texto da Luisa Felix
const oldIntroPattern = /<ul class="list-services" data-aos="d:loop">[\s\S]*?<\/ul>[\s\S]*?<div class="fs--26 mt-lg-40 mt-mobile-20 editor" data-aos="fadeIn .8s ease-in-out .4s">[\s\S]*?<\/div>/;

const newIntro = `<ul class="list-services" data-aos="d:loop">
                    <li>
                        <span>Branding &amp; Identidade</span>
                    </li>
                    <li>
                        <span>Campanhas &amp; Mídias Pagas</span>
                    </li>
                    <li>
                        <span>Banners &amp; Social Media</span>
                    </li>
                    <li>
                        <span>Edição de Imagem</span>
                    </li>
                    <li>
                        <span>Materiais Impressos &amp; Apresentações</span>
                    </li>
                </ul>
                <div class="fs--26 mt-lg-40 mt-mobile-20 editor" data-aos="fadeIn .8s ease-in-out .4s">
                    <p>Sou designer com mais de 2 anos de experiência em design gráfico, atuando na criação de campanhas, branding, peças para mídias pagas, banners, edição de imagem, apresentações, materiais impressos e artes para social media.</p>
                    <p class="mt-20">Tenho como foco desenvolver soluções visuais criativas e estratégicas, sempre buscando aprender mais, explorar novas ideias e entregar trabalhos que realmente façam sentido e gerem impacto.</p>
                </div>`;

if (oldIntroPattern.test(html)) {
  html = html.replace(oldIntroPattern, newIntro);
  console.log('Replaced intro section with Luisa Felix profile and services!');
} else {
  console.log('Intro pattern not matched directly, investigating...');
}

// 2. Adicionar o nome de Luisa Felix como eyebrow elegante acima do título Oliva
const titleContainerPattern = /<div class="container-title" data-aos="d:loop">[\s\S]*?<h1 class="title lh-100">/;
if (titleContainerPattern.test(html)) {
  html = html.replace(
    titleContainerPattern,
    `<div class="container-title" data-aos="d:loop">
                    <span class="fs--18 font-1 fw-400 text-uppercase d-block mb-10" style="letter-spacing: 0.18em; color: var(--black-1); opacity: 0.85;">Luisa Felix — Sobre Oliva</span>
                    <h1 class="title lh-100">`
  );
  console.log('Added Luisa Felix eyebrow to container-title!');
}

// 3. Atualizar créditos no rodapé
html = html.replace(
  /<span>Designed by <\/span>[\s\S]*?<span>Artefato<\/span>[\s\S]*?<span>Developed by<\/span>[\s\S]*?<span>Programatório<\/span>/g,
  `<span>Designer: </span>
                            <span class="fw-500">Luisa Felix</span> |
                            <span>Oliva Design Studio</span>`
);

html = html.replace(
  /2026 © Artefato Design Studio/g,
  '2026 © Oliva · Luisa Felix'
);

fs.writeFileSync('./index.html', html, 'utf-8');
console.log('Successfully updated index.html with Luisa Felix biography and details!');
