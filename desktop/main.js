// THE WINDOWS PROGRAM: a window around the unchanged game files. No game code in here.
// The game is served from an address of its own (game://app/), not from loose files and not from the internet.
const {app, BrowserWindow, Menu, protocol, session} = require('electron');
const fs = require('fs'), path = require('path');

const GAME = path.join(__dirname, 'game'), HOME = 'game://app/';

// Laptops with two graphics cards: use the fast one. (No frame limit is set anywhere: the picture follows the refresh rate of the screen, as in a browser.)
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

const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.txt': 'text/plain', '.mp3': 'audio/mpeg'};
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

const open = () => {
  const win = new BrowserWindow({
    width: 1600, height: 900, minWidth: 800, minHeight: 500, show: false, backgroundColor: '#06121c', title: 'Sea of Seven Colors',
    webPreferences: {nodeIntegration: false, contextIsolation: true, sandbox: true, spellcheck: false}
  });
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  // F11 or Alt+Enter: full screen
  win.webContents.on('before-input-event', (event, key) => {
    if (key.type !== 'keyDown' || key.isAutoRepeat) return;
    if (key.key === 'F11' || (key.alt && key.key === 'Enter')) { win.setFullScreen(!win.isFullScreen()); event.preventDefault(); }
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
    const s = session.defaultSession, may = ['pointerLock', 'fullscreen'];
    s.setPermissionRequestHandler((contents, what, answer) => answer(may.includes(what)));
    s.setPermissionCheckHandler((contents, what) => may.includes(what));
    s.webRequest.onBeforeRequest((d, answer) => { const ok = /^(game|blob|data|devtools):/.test(d.url); if (!ok) log('Blocked address: ' + d.url.slice(0, 200)); answer({cancel: !ok}); });
    s.setSpellCheckerEnabled(false); // else the browser engine tries to download dictionaries
    protocol.handle('game', serve);
    win = open();
    app.getGPUInfo('complete').then(g => log('Graphics: ' + JSON.stringify({cards: g.gpuDevice, renderer: g.auxAttributes && g.auxAttributes.glRenderer}))).catch(e => log('Graphics card not readable: ' + e));
  });
}
