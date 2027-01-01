// Basic check: the code parses.
const fs = require('fs'), path = require('path'), vm = require('vm');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
for (const f of ['main.js', 'preload.js']) new vm.Script('(function(){' + read(f) + '\n})', { filename: f });
for (const [, js] of read('note.html').matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(js, { filename: 'note.html' });
console.log('PASS code parses');
