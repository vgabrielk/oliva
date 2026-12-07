const fs = require('fs');

async function main() {
  const projId = '5bc4c810-51fe-46b2-9a95-1f7b45c9ef6f';
  const artId = '2ce2cfec-7e41-4caf-8579-c0dc098534e5';

  console.log('--- TEST 1: Editor Page HTML ---');
  const rEdit = await fetch('https://www.lottielab.com/editor?project=' + projId);
  console.log('editor status:', rEdit.status);
  const tEdit = await rEdit.text();
  console.log('editor length:', tEdit.length);

  const nextData = tEdit.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (nextData) {
    console.log('Found __NEXT_DATA__!');
    const parsed = JSON.parse(nextData[1]);
    console.log('page:', parsed.page);
    console.log('query:', parsed.query);
    console.log('buildId:', parsed.buildId);
    console.log('props:', JSON.stringify(parsed.props).substring(0, 500));
  } else {
    console.log('No __NEXT_DATA__');
  }

  // Procurar scripts do bundle
  const scriptTags = tEdit.match(/src="([^"]+\.js)"/g);
  console.log('scripts count:', scriptTags ? scriptTags.length : 0);

  // Testar endpoints da API
  const endpoints = [
    'https://api.lottielab.com/api/v1/projects/' + projId + '/doc',
    'https://api.lottielab.com/api/v1/projects/' + projId + '/document',
    'https://api.lottielab.com/api/v1/projects/' + projId + '/data',
    'https://api.lottielab.com/api/v1/projects/' + projId + '/full',
    'https://api.lottielab.com/api/v1/artboards/' + artId + '/document',
    'https://api.lottielab.com/api/v1/artboards/' + artId + '/doc',
    'https://api.lottielab.com/api/v1/artboards/' + artId + '/data',
    'https://api.lottielab.com/api/v1/lottie/' + artId + '/json',
    'https://api.lottielab.com/api/v1/lottie_files/' + projId + '/json'
  ];

  for (const ep of endpoints) {
    try {
      const res = await fetch(ep);
      console.log(ep, '-->', res.status);
      if (res.ok) {
        const text = await res.text();
        console.log('   Body preview:', text.substring(0, 150));
      }
    } catch(e) {
      console.log(ep, '--> ERR:', e.message);
    }
  }
}

main();
