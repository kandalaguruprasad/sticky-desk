const { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage, screen, dialog, powerMonitor } = require('electron');
const path = require('path');
const fs = require('fs');

// Only one copy may run. A second launch must exit at once and must not run any startup code.
if (!app.requestSingleInstanceLock()) { app.exit(0); return; }

// The windows only ever show the app's own files: no other page may open in them.
app.on('web-contents-created', (_e, wc) => {
  wc.on('will-navigate', (e) => e.preventDefault());
  wc.setWindowOpenHandler(() => ({ action: 'deny' }));
});

// --- Native: push a window to the bottom of the z-order (wallpaper layer) ---
let sendToBottomNative = null;
try {
  const koffi = require('koffi');
  const user32 = koffi.load('user32.dll');
  const SetWindowPos = user32.func('bool __stdcall SetWindowPos(intptr hWnd, intptr after, int x, int y, int cx, int cy, uint flags)');
  sendToBottomNative = (win) => {
    const buf = win.getNativeWindowHandle();
    const hwnd = Number(buf.readBigUInt64LE(0));
    SetWindowPos(hwnd, 1 /* HWND_BOTTOM */, 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0010);
  };
} catch (e) { console.warn('koffi unavailable, notes will not sink to the desktop layer', e.message); }

const COLORS = ['#A5E56E', '#FFD95A', '#7F9BFF', '#FF8F9A', '#5ECF5E', '#FFB56B', '#2FCFF5', '#FF84EE', '#E6E6E6'];
let dataFile, store = { notes: [] };
const wins = new Map(); // id -> BrowserWindow
let tray;

function load() {
  // tolerate a BOM added by other editors
  try { store = JSON.parse(fs.readFileSync(dataFile, 'utf8').replace(/^\uFEFF/, '')); }
  catch (e) {
    store = { notes: [] };
    if (fs.existsSync(dataFile)) { // unreadable file: keep it, never overwrite it silently
      try { fs.copyFileSync(dataFile, dataFile.replace(/\.json$/, '') + '.unreadable-' + Date.now() + '.json'); } catch {}
    }
  }
  if (!Array.isArray(store.notes)) store.notes = [];
}
let saveTimer;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 300);
}
function saveNow() {
  try {
    fs.mkdirSync(path.dirname(dataFile), { recursive: true });
    fs.writeFileSync(dataFile + '.tmp', JSON.stringify(store, null, 2));
    fs.renameSync(dataFile + '.tmp', dataFile);
  } catch (e) { console.error('save failed', e); }
}
const byId = (id) => store.notes.find((n) => n.id === id);

function sink(win, note) {
  if (!sendToBottomNative || win.isDestroyed()) return;
  setTimeout(() => { if (!win.isDestroyed() && !win.isFocused()) sendToBottomNative(win); }, 80);
}

// --- diagnostics: a small log next to notes.json, so a missing note can always be explained ---
let quitting = false;
function log(msg) {
  const file = path.join(app.getPath('userData'), 'sticky.log');
  try { if (fs.statSync(file).size > 1e6) fs.renameSync(file, file + '.old'); } catch {} // keep it small
  try { fs.appendFileSync(file, new Date().toISOString() + ' ' + msg + '\n'); } catch {}
}
process.on('uncaughtException', (e) => log('UNCAUGHT ' + (e && e.stack || e)));
process.on('unhandledRejection', (e) => log('UNHANDLED ' + (e && e.stack || e)));

// A note whose saved position is on a monitor that is not connected (or moved) would be invisible: pull it back.
function onScreen(b) {
  return screen.getAllDisplays().some((d) => {
    const a = d.workArea;
    const ix = Math.min(b.x + b.w, a.x + a.width) - Math.max(b.x, a.x);
    const iy = Math.min(b.y + b.h, a.y + a.height) - Math.max(b.y, a.y);
    return ix >= 80 && iy >= 40;
  });
}
// Only ever changes the geometry object it is given, never the saved note: a monitor that is asleep or
// not ready yet at login must not permanently move the notes. They go back home when the monitor returns.
function rescue(g, i = 0) {
  if (onScreen(g)) return false;
  const a = screen.getPrimaryDisplay().workArea;
  g.x = a.x + 60 + (i % 8) * 40; g.y = a.y + 60 + (i % 8) * 40;
  g.w = Math.min(g.w, a.width - 100); g.h = Math.min(g.h, a.height - 100);
  return true;
}

function createNoteWindow(note) {
  if (wins.has(note.id) && !wins.get(note.id).isDestroyed()) return wins.get(note.id);
  const g = { x: note.x, y: note.y, w: note.w, h: note.h };
  if (rescue(g, store.notes.indexOf(note))) log('note ' + note.id + ': saved position is off-screen right now, showing it on the main screen and keeping the saved position');
  const win = new BrowserWindow({
    x: g.x, y: g.y, width: g.w, height: g.h,
    minWidth: note.kind === 'roadmap' ? 400 : 180, minHeight: note.kind === 'roadmap' ? 520 : 140,
    frame: false, transparent: true, hasShadow: false, resizable: false,
    skipTaskbar: true, show: false, backgroundColor: '#00000000',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true },
  });
  // Windows caps a non-resizable window at the primary monitor's work-area height: briefly allow resizing to apply the saved size
  win.setResizable(true); win.setBounds({ x: g.x, y: g.y, width: g.w, height: g.h }); win.setResizable(false);
  win.noteId = note.id;
  wins.set(note.id, win);
  win.setMenuBarVisibility(false);
  win.setAlwaysOnTop(false);
  win.loadFile(path.join(__dirname, note.kind === 'roadmap' ? 'roadmap.html' : 'note.html')); // absolute: Windows starts login apps from another folder
  let shown = false;
  const reveal = () => { if (shown || win.isDestroyed()) return; shown = true; win.showInactive(); sink(win, note); };
  win.once('ready-to-show', reveal);
  setTimeout(reveal, 4000); // at login the first paint can be late: never leave a note hidden
  win.webContents.on('render-process-gone', (_e, d) => { log('renderer gone for ' + note.id + ': ' + d.reason); if (!win.isDestroyed()) win.reload(); });
  win.on('unresponsive', () => log('note window unresponsive ' + note.id));
  win.on('blur', () => sink(win, byId(note.id) || note));
  const persistBounds = () => {
    const n = byId(note.id); if (!n || win.isDestroyed()) return;
    Object.assign(n, win.getBounds() && { x: win.getBounds().x, y: win.getBounds().y, w: win.getBounds().width, h: win.getBounds().height });
    save();
  };
  win.on('moved', persistBounds);
  win.on('resized', persistBounds);
  win.on('closed', () => {
    if (wins.get(note.id) === win) wins.delete(note.id); // a stale window must not remove its replacement
    if (!quitting && byId(note.id)) { log('window closed but note still saved, reopening ' + note.id); setTimeout(ensureWindows, 300); }
  });
  log('opened note ' + note.id + ' at ' + g.x + ',' + g.y);
  return win;
}

// Every saved note must have a window (self-heals if one was closed by Alt+F4, a crash, or a display change).
function ensureWindows() {
  if (quitting) return;
  store.notes.forEach((n) => { try { if (!wins.has(n.id) || wins.get(n.id).isDestroyed()) createNoteWindow(n); } catch (e) { log('ensureWindows failed for ' + n.id + ': ' + (e && e.stack || e)); } });
}
// After a display change: a note whose saved spot is on a connected monitor goes (back) to that spot;
// a note whose monitor is missing is shown on the main screen for now. The saved position is never changed here.
function fixPositions() {
  store.notes.forEach((n, i) => {
    const w = wins.get(n.id); if (!w || w.isDestroyed()) return;
    const want = { x: n.x, y: n.y, w: n.w, h: n.h };
    rescue(want, i);
    const b = w.getBounds();
    if (b.x === want.x && b.y === want.y && b.width === want.w && b.height === want.h) return;
    w.setResizable(true); w.setBounds({ x: want.x, y: want.y, width: want.w, height: want.h }); w.setResizable(false);
    log('moved note ' + n.id + ' to ' + want.x + ',' + want.y);
  });
}

function newNote() {
  const d = screen.getPrimaryDisplay().workArea;
  const i = store.notes.length;
  const note = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    x: d.x + 120 + (i % 6) * 40, y: d.y + 90 + (i % 6) * 40, w: 280, h: 240,
    color: COLORS[i % COLORS.length], html: '', pinned: false,
  };
  store.notes.push(note);
  save();
  const win = createNoteWindow(note);
  win.once('ready-to-show', () => { win.focus(); });
}

// The 90-day roadmap widget: a live countdown + phase calendar that sits on the desktop like a note.
function addRoadmap() {
  const existing = store.notes.find((n) => n.kind === 'roadmap');
  if (existing) { ensureWindows(); return; }
  const d = screen.getPrimaryDisplay().workArea;
  const note = { id: 'roadmap', kind: 'roadmap', x: d.x + d.width - 460, y: d.y + 20, w: 440, h: Math.min(1060, d.height - 24), color: '#0e131a', html: '', pinned: false, start: new Date().toLocaleDateString('en-CA'), days: 90, done: {} };
  store.notes.push(note); save(); createNoteWindow(note);
}

// Windows only says "on" when it is asked with the same arguments the entry was made with.
const LOGIN = { args: ['--login'] };
const startsWithWindows = () => app.getLoginItemSettings(LOGIN).openAtLogin;

function buildTray() {
  tray = new Tray(nativeImage.createFromPath(path.join(__dirname, 'assets', 'sticky-desk.ico')));
  tray.setToolTip('Sticky Desk');
  const menu = () => Menu.buildFromTemplate([
    { label: 'New note', click: newNote },
    { label: '90-day roadmap widget', click: addRoadmap },
    { label: 'Show all notes', click: () => { ensureWindows(); fixPositions(); wins.forEach((w) => { w.showInactive(); w.moveTop(); }); } },
    { label: 'Send all notes to desktop', click: () => wins.forEach((w) => { const n = byId(w.noteId); if (n) sink(w, n); }) },
    { type: 'separator' },
    {
      label: 'Start with Windows', type: 'checkbox',
      checked: startsWithWindows(),
      click: (m) => app.setLoginItemSettings({ openAtLogin: m.checked, ...LOGIN }),
    },
    { type: 'separator' },
    { label: 'Quit', click: () => { quitting = true; saveNow(); app.quit(); } },
  ]);
  tray.on('click', () => tray.popUpContextMenu(menu()));
  tray.on('right-click', () => tray.popUpContextMenu(menu()));
}

// --- IPC ---
const noteOf = (e) => byId(BrowserWindow.fromWebContents(e.sender)?.noteId);
ipcMain.handle('note:get', (e) => ({ ...noteOf(e), colors: COLORS }));
ipcMain.on('note:update', (e, patch) => {
  const n = noteOf(e); if (!n) return;
  for (const k of ['html', 'color', 'done', 'sound']) if (k in patch) n[k] = patch[k];
  save();
});
ipcMain.handle('note:size', (e) => BrowserWindow.fromWebContents(e.sender).getSize());
ipcMain.on('note:resize', (e, w, h) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  if (noteOf(e)?.pinned) return;
  win.setResizable(true);
  win.setSize(Math.max(180, Math.round(w)), Math.max(140, Math.round(h)));
  win.setResizable(false);
  const n = noteOf(e); if (n) { const b = win.getBounds(); Object.assign(n, { x: b.x, y: b.y, w: b.width, h: b.height }); save(); }
});
ipcMain.handle('note:togglePin', (e) => {
  const win = BrowserWindow.fromWebContents(e.sender); const n = noteOf(e);
  n.pinned = !n.pinned; // pinned = locked in place (never on top of other apps)
  save();
  return n.pinned;
});
ipcMain.handle('note:confirmDelete', async (e) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const r = await dialog.showMessageBox(win, { type: 'question', buttons: ['Delete note', 'Cancel'], defaultId: 1, cancelId: 1, message: 'Delete this note?' });
  return r.response === 0;
});
ipcMain.on('note:remove', (e) => {
  const win = BrowserWindow.fromWebContents(e.sender); const n = noteOf(e); if (!n) return;
  store.notes = store.notes.filter((x) => x.id !== n.id);
  saveNow(); win.close();
});
ipcMain.on('note:new', newNote);

app.on('second-instance', () => { ensureWindows(); wins.forEach((w) => w.showInactive()); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function step(name, fn) { try { fn(); log('ok: ' + name); return true; } catch (e) { log('FAILED ' + name + ': ' + (e && e.stack || e)); return false; } }
function ensureTray() { if (tray) return; if (!step('tray', buildTray)) setTimeout(ensureTray, 10000); } // the taskbar may not exist yet at login: keep retrying

app.whenReady().then(async () => {
  dataFile = path.join(app.getPath('userData'), 'notes.json');
  log('ready; args: ' + process.argv.slice(1).join(' '));
  step('load notes', load);
  if (process.argv.includes('--login')) { log('started at login: waiting 8 s for the desktop'); await sleep(8000); }
  log('start, ' + store.notes.length + ' notes, displays: ' + screen.getAllDisplays().map((d) => d.bounds.x + ',' + d.bounds.y + ' ' + d.bounds.width + 'x' + d.bounds.height).join(' | '));
  // windows come first: nothing else (tray, hooks) is allowed to stop them from opening
  step('open windows', () => { if (!store.notes.length) newNote(); else ensureWindows(); });
  setInterval(ensureWindows, 3000); // self-heal: every saved note always has a window
  // keep notes on the desktop layer: any note that isn't being used sinks behind other apps
  setInterval(() => { try { wins.forEach((w) => { const n = byId(w.noteId); if (n && !w.isDestroyed() && !w.isFocused()) sendToBottomNative && sendToBottomNative(w); }); } catch {} }, 1500);
  ensureTray();
  step('display + power hooks', () => {
    screen.on('display-added', () => setTimeout(fixPositions, 1000));
    screen.on('display-removed', () => setTimeout(fixPositions, 1000));
    screen.on('display-metrics-changed', () => setTimeout(fixPositions, 1000));
    powerMonitor.on('resume', () => setTimeout(() => { ensureWindows(); fixPositions(); }, 2000));
    powerMonitor.on('shutdown', saveNow);
  });
  // Version 1.0.0 could leave an entry without "--login": renew it.
  step('login item', () => { if (app.getLoginItemSettings().openAtLogin) app.setLoginItemSettings({ openAtLogin: true, ...LOGIN }); });
});
app.on('window-all-closed', (e) => e.preventDefault()); // stay alive in tray
app.on('before-quit', () => { quitting = true; saveNow(); });
