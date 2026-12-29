// THE WINDOWS PROGRAM: a window around the unchanged game files. No game code in here.
// The game is served from an address of its own (game://app/), not from loose files and not from the internet.
const {app, BrowserWindow, Menu, protocol, session, screen, ipcMain} = require('electron');
const fs = require('fs'), path = require('path');

const GAME = path.join(__dirname, 'game'), HOME = 'game://app/';

// WINDOW. Chosen in the settings of the game, kept in window.json in the program's data folder, because V-sync must be known before the browser engine starts.
// mode: borderless (fills the screen, other windows can come in front), full (the same, and stays in front of everything while it is used), window
const view = {mode: 'borderless', size: [1600, 900], vsync: true}, viewFile = () => path.join(app.getPath('userData'), 'window.json');
const take = o => {
  if (!o || typeof o !== 'object') return;
  if (['borderless', 'full', 'window'].includes(o.mode)) view.mode = o.mode;
  if (Array.isArray(o.size) && o.size.length === 2 && o.size.every(n => Number.isInteger(n) && n >= 500 && n <= 16384)) view.size = [...o.size];
  if (typeof o.vsync === 'boolean') view.vsync = o.vsync;
};
try { take(JSON.parse(fs.readFileSync(viewFile(), 'utf8'))); } catch (e) {}
const keep = () => { try { fs.mkdirSync(path.dirname(viewFile()), {recursive: true}); fs.writeFileSync(viewFile(), JSON.stringify(view)); } catch (e) { log('window.json not saved: ' + e); } };
const vsyncNow = view.vsync;
if (!vsyncNow) { app.commandLine.appendSwitch('disable-gpu-vsync'); app.commandLine.appendSwitch('disable-frame-rate-limit'); }

// Laptops with two graphics cards: use the fast one. With V-sync the picture follows the refresh rate of the screen; the game can set a lower limit itself.
app.commandLine.appendSwitch('force_high_performance_gpu');
// The game decides itself when sound starts; it need not wait for a click as on a web page.
// The program never goes online. The browser engine would look for updates of its own parts and for dictionaries, so it finds no address at all.
app.commandLine.appendSwitch('disable-component-update');
app.commandLine.appendSwitch('host-resolver-rules', 'MAP * ~NOTFOUND');
app.commandLine.appendSwitch('no-proxy-server');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

protocol.registerSchemesAsPrivileged([{scheme: 'game', privileges: {standard: true, secure: true, supportFetchAPI: true, stream: true}}]);

// log.txt in the program's data folder: versions, graphics card, errors. Written fresh at every start.
let log = () => {};
const openLog = () => {
  const file = path.join(app.getPath('userData'), 'log.txt');
  try { fs.mkdirSync(path.dirname(file), {recursive: true}); fs.writeFileSync(file, ''); } catch (e) { return; }
  let lines = 0;
  log = text => { if (lines++ < 500) fs.appendFile(file, new Date().toISOString() + ' ' + text + '\n', () => {}); };
};

const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.txt': 'text/plain', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg'};
const serve = async request => {
  const url = new URL(request.url), name = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname).slice(1);
  const file = path.resolve(GAME, name), inside = path.relative(GAME, file);
  if (url.host !== 'app' || !inside || inside.startsWith('..') || path.isAbsolute(inside)) return new Response('Not found', {status: 404});
  try {
    const data = await fs.promises.readFile(file), headers = {'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'accept-ranges': 'bytes'};
    // music players ask for a part of a file
    const part = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get('range') || '');
    if (part && +part[1] < data.length) {
      const from = +part[1], to = Math.min(part[2] ? +part[2] : data.length - 1, data.length - 1);
      return new Response(data.subarray(from, to + 1), {status: 206, headers: {...headers, 'content-range': `bytes ${from}-${to}/${data.length}`, 'content-length': String(to - from + 1)}});
    }
    return new Response(data, {headers});
  }
  catch (e) { log('Missing file: ' + name); return new Response('Not found', {status: 404}); }
};

// brings the window into the chosen form
const shape = win => {
  const full = view.mode !== 'window'; win.setAlwaysOnTop(view.mode === 'full' && win.isFocused());
  const small = () => { const d = screen.getDisplayMatching(win.getBounds()), k = d.scaleFactor, w = Math.round(view.size[0] / k), h = Math.round(view.size[1] / k);
    if (w >= d.workArea.width || h >= d.workArea.height) return win.maximize(); if (win.isMaximized()) win.unmaximize(); win.setContentSize(w, h); win.center(); };
  if (full) { if (!win.isFullScreen()) win.setFullScreen(true); }
  else if (win.isFullScreen()) { win.once('leave-full-screen', () => setTimeout(() => { if (!win.isDestroyed() && view.mode === 'window') small(); }, 50)); win.setFullScreen(false); }
  else small();
};
let last = view.mode === 'window' ? 'borderless' : view.mode; // F11 goes back to this

const open = () => {
  const b = view.mode === 'window' ? {width: 1600, height: 900} : screen.getPrimaryDisplay().bounds; // as large as the screen from the first moment
  const win = new BrowserWindow({
    ...b, minWidth: 800, minHeight: 500, show: false, backgroundColor: '#06121c', title: 'Sea of Seven Colors',
    webPreferences: {nodeIntegration: false, contextIsolation: true, sandbox: true, spellcheck: false, preload: path.join(__dirname, 'preload.js')}
  });
  // full screen only once the window is visible: asked for earlier, the window can call itself full screen and still be small
  win.once('ready-to-show', () => { win.show(); shape(win); });
  // the full screen mode lies in front of everything, but gives way as soon as another program is chosen
  win.on('focus', () => win.setAlwaysOnTop(view.mode === 'full')); win.on('blur', () => win.setAlwaysOnTop(false));
  // F11 or Alt+Enter: a window, and back
  win.webContents.on('before-input-event', (event, key) => {
    if (key.type !== 'keyDown' || key.isAutoRepeat) return;
    if (key.key === 'F11' || (key.alt && key.key === 'Enter')) { if (view.mode !== 'window') { last = view.mode; view.mode = 'window'; } else view.mode = last; keep(); shape(win); win.webContents.send('video-changed'); event.preventDefault(); }
  });
  // the window shows the game and nothing else
  win.webContents.setWindowOpenHandler(() => ({action: 'deny'}));
  win.webContents.on('will-navigate', (event, url) => { if (!url.startsWith(HOME)) event.preventDefault(); });
  win.webContents.on('console-message', d => { if (d.level === 'warning' || d.level === 'error') log(d.level + ': ' + d.message.slice(0, 1000)); });
  win.webContents.on('render-process-gone', (event, d) => log('The game stopped: ' + d.reason + ', code ' + d.exitCode));
  win.loadURL(HOME);
  return win;
};

if (!app.requestSingleInstanceLock()) app.quit();
else {
  let win = null;
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.on('child-process-gone', (event, d) => log('A part of the program stopped: ' + d.type + ', ' + d.reason));
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(() => {
    openLog();
    log(`Sea of Seven Colors ${app.getVersion()}, Electron ${process.versions.electron}, Chromium ${process.versions.chrome}, ${process.platform} ${process.getSystemVersion()}`);
    Menu.setApplicationMenu(null);
    const s = session.defaultSession, may = ['pointerLock', 'fullscreen', 'speaker-selection', 'keyboardLock'];
    // 'media' may only be looked up, never opened: that gives the names of the loudspeakers for the settings. A request for a microphone is refused above all
    s.setPermissionRequestHandler((contents, what, answer) => answer(may.includes(what)));
    s.setPermissionCheckHandler((contents, what) => what === 'media' || may.includes(what));
    const ours = e => e.senderFrame && e.senderFrame.url.startsWith(HOME);
    ipcMain.on('video', e => { const d = win ? screen.getDisplayMatching(win.getBounds()) : screen.getPrimaryDisplay(); e.returnValue = ours(e) ? {...view, vsyncNow, screen: [Math.round(d.size.width * d.scaleFactor), Math.round(d.size.height * d.scaleFactor)]} : null; });
    ipcMain.on('video-set', (e, o) => { if (!ours(e) || !win) return; const was = JSON.stringify([view.mode, view.size]); take(o); if (view.mode !== 'window') last = view.mode; keep(); if (JSON.stringify([view.mode, view.size]) !== was) shape(win); });
    ipcMain.on('exit', e => { if (ours(e)) app.quit(); }); ipcMain.on('restart', e => { if (ours(e)) { app.relaunch(); app.quit(); } });
    s.webRequest.onBeforeRequest((d, answer) => { const ok = /^(game|blob|data|devtools):/.test(d.url); if (!ok) log('Blocked address: ' + d.url.slice(0, 200)); answer({cancel: !ok}); });
    s.setSpellCheckerEnabled(false); // else the browser engine tries to download dictionaries
    protocol.handle('game', serve);
    win = open();
    app.getGPUInfo('complete').then(g => log('Graphics: ' + JSON.stringify({cards: g.gpuDevice, renderer: g.auxAttributes && g.auxAttributes.glRenderer}))).catch(e => log('Graphics card not readable: ' + e));
  });
}
