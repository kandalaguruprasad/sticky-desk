// Basic checks: the code parses and the example plan is complete.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
for (const f of ['main.js', 'preload.js']) new vm.Script('(function(){' + read(f) + '\n})', { filename: f });
for (const f of ['note.html', 'roadmap.html']) for (const [, js] of read(f).matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(js, { filename: f });
const days = vm.runInNewContext(read('plan-data.js') + ';PLAN30').days;
assert.strictEqual(days.length, 30);
for (const d of days) {
  assert.ok(d.headline && d.result);
  for (let i = 1; i < d.blocks.length; i++) assert.ok(d.blocks[i].start >= d.blocks[i - 1].end, 'blocks overlap');
}
console.log('PASS code parses, example plan has 30 valid days');
