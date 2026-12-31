// Opens the real app with a temporary folder: notes and settings of an installed copy are not touched.
const { app, BrowserWindow } = require('electron');
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'app-test-'));
app.setPath('userData', dir);
// Stands in for the Windows startup list. Like Windows, it only says "on" for the arguments it was made with.
let startup = null;
app.setLoginItemSettings = ({ openAtLogin, args = [] }) => { startup = openAtLogin ? args.join(' ') : null; };
app.getLoginItemSettings = ({ args = [] } = {}) => ({ openAtLogin: startup === args.join(' ') });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (what, f) => { for (let i = 0; i < 100; i++) { const v = await f(); if (v) return v; await sleep(100); } throw new Error('waited too long for: ' + what); };
let pass = 0, fail = 0;
const ok = async (name, f) => { try { await f(); pass++; console.log('PASS', name); } catch (e) { fail++; console.log('FAIL', name, '->', e.message); } };
const end = () => { console.log(fail ? `${fail} FAILED, ${pass} passed` : `ALL ${pass} PASSED`); app.exit(fail ? 1 : 0); };
setTimeout(() => { console.log('FAIL the test took too long'); app.exit(1); }, 60000);

const file = path.join(dir, 'notes.json'), saved = () => JSON.parse(fs.readFileSync(file, 'utf8')).notes;
const today = new Date().toLocaleDateString('en-CA');
fs.writeFileSync(file, JSON.stringify({ notes: [
  { id: 'a', x: 80, y: 80, w: 280, h: 240, color: '#FFD95A', html: '<div>Hello</div>', pinned: false },
  { id: 'far', x: 99000, y: 99000, w: 280, h: 240, color: '#A5E56E', html: '<div>Far away</div>', pinned: false },
  { id: 'roadmap', kind: 'roadmap', x: 420, y: 40, w: 440, h: 700, color: '#0e131a', html: '', pinned: false, start: today, days: 90, done: {}, sound: false },
] }));
startup = ''; // an entry from version 1.0.0, without "--login"
require('../main.js');

app.whenReady().then(async () => {
  const win = (id) => BrowserWindow.getAllWindows().find((w) => w.noteId === id);
  const js = (id, code) => win(id).webContents.executeJavaScript(code, true);
  await until('three windows', () => ['a', 'far', 'roadmap'].every((id) => win(id) && !win(id).webContents.isLoading()));

  await ok('a saved note opens with its text', async () => assert.match(await js('a', "document.getElementById('ed').innerText"), /Hello/));
  await ok('typing is saved', async () => {
    await js('a', "ed.focus(); getSelection().selectAllChildren(ed); getSelection().collapseToEnd(); document.execCommand('insertText', false, ' world')");
    await until('the saved text', () => /Hello world/.test(saved()[0].html));
  });
  await ok('a checkbox can be added and ticked', async () => {
    await js('a', "document.getElementById('mCheck').click(); ed.querySelector('input').click()");
    await until('the saved tick', () => /class="todo done"/.test(saved()[0].html) && /checked/.test(saved()[0].html));
  });
  await ok('a note from a missing monitor is shown, and keeps its saved place', () => { assert.ok(win('far').getBounds().x < 90000); assert.strictEqual(saved()[1].x, 99000); });
  await ok('a pasted web picture is not loaded', async () => assert.match(await js('a', "new Promise((r) => { document.addEventListener('securitypolicyviolation', (e) => r(e.blockedURI)); const i = new Image(); i.src = 'https://example.com/x.png'; document.body.append(i); setTimeout(() => r('loaded'), 3000); })"), /example\.com/));
  await ok('a note window cannot open a web page', async () => { await js('a', "location.href = 'https://example.com/'; 0"); await sleep(500); assert.match(win('a').webContents.getURL(), /^file:.*note\.html$/); });
  await ok('the 90-day widget shows the countdown, the plan and 90 days', async () => {
    const r = await until('the widget', () => js('roadmap', "document.querySelectorAll('.cell:not(.empty)').length && [document.getElementById('d').textContent, document.querySelector('#today h3').textContent, document.querySelectorAll('.cell:not(.empty)').length]"));
    assert.strictEqual(r[0], '89'); assert.ok(r[1]); assert.strictEqual(r[2], 90);
  });
  await ok('"Mark done" is saved', async () => { await js('roadmap', "document.getElementById('markToday').click()"); await until('the saved day', () => saved()[2].done[today]); });
  await ok('an old startup entry is renewed', () => assert.strictEqual(startup, '--login'));
  await ok('a closed window comes back, a deleted note does not', async () => {
    win('a').destroy(); await until('the window again', () => win('a') && !win('a').webContents.isLoading());
    await js('far', 'api.remove()'); await until('the note to go', () => saved().length === 2 && !win('far')); await sleep(3500); assert.ok(!win('far'));
  });
  end();
});
