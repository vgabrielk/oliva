const fs = require('fs');

let html = fs.readFileSync('./reference_assets/page.html', 'utf-8');

// 1. Atualizar caminhos de CSS
html = html.replace(/https:\/\/estudioartefato\.com\/css\/utils\.css\?[^"]+/g, 'css/utils.css');
html = html.replace(/https:\/\/estudioartefato\.com\/css\/app\.css\?[^"]+/g, 'css/app.css');

// 2. Atualizar caminhos de JS
html = html.replace(/https:\/\/estudioartefato\.com\/js\/loader\.js/g, 'js/loader.js');
html = html.replace(/https:\/\/estudioartefato\.com\/js\/libs\.js\?[^"]+/g, 'js/libs.js');
html = html.replace(/https:\/\/estudioartefato\.com\/js\/app\.js\?[^"]+/g, 'js/app.js');

// 3. Atualizar imagens locais de interface
html = html.replace(/https:\/\/estudioartefato\.com\/images\/favicon\.png/g, 'images/favicon.png');
html = html.replace(/https:\/\/estudioartefato\.com\/images\/logo\.svg/g, 'images/logo.svg');
html = html.replace(/https:\/\/estudioartefato\.com\/images\/sobre\.svg/g, 'images/sobre.svg');
html = html.replace(/https:\/\/estudioartefato\.com\/images\/projetos\.svg/g, 'images/projetos.svg');
html = html.replace(/https:\/\/estudioartefato\.com\/images\/tools-menu\.png/g, 'images/tools-menu.png');
html = html.replace(/https:\/\/estudioartefato\.com\/images\/prancheta\.png/g, 'images/prancheta.png');
html = html.replace(/https:\/\/estudioartefato\.com\/images\/contato\.svg/g, 'images/contato.svg');

// 4. Remover / desativar GTM e recaptcha externo para execução limpa sem bloqueios
html = html.replace(/<script async="" src="https:\/\/www\.googletagmanager\.com\/gtm\.js\?id=GTM-PVNXXK7S"><\/script>/g, '');
html = html.replace(/<script async="" src="https:\/\/www\.googletagmanager\.com\/gtag\/js\?id=G-HZYV9WBC6H"><\/script>/g, '');
html = html.replace(/<script src="https:\/\/www\.google\.com\/recaptcha\/api\.js\?render=6LdghwosAAAAAB72DuW8tKvzxRvu-IAXHCBfq8Sk"><\/script>/g, '');
html = html.replace(/<!-- Google Tag Manager -->[\s\S]*?<!-- End Google Tag Manager -->/g, '');

// 5. Atualizar VARS
const oldVarsRegex = /window\.VARS\s*=\s*\{[\s\S]*?\}/;
const newVars = `window.VARS = {
    contactURL: "https://estudioartefato.com/contact/send",
    url: ".",
    analytics: "",
    env: "production",
    gtag: "",
    contactError: "Ocorreu um erro ao enviar a mensagem, tente novamente",
    contactSend: "Enviar",
    contactSending: "Enviando...",
    contactSent: "Feito! Nos falamos em breve :)",
    recaptchaSiteKey: "",
   }`;
html = html.replace(oldVarsRegex, newVars);

// Salvar no index.html da raiz
fs.writeFileSync('./index.html', html, 'utf-8');
console.log('Successfully generated index.html with exact 1:1 replica!');
