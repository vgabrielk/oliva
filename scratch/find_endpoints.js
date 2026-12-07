const fs = require('fs');
const text = fs.readFileSync('scratch/app_chunk.js', 'utf8');

const regex = /\.concat\(["']\/([a-zA-Z0-9_\-\/]+)["']\)/g;
const matches = [...text.matchAll(regex)].map(m => m[1]);
console.log('Concat paths:', [...new Set(matches)]);
