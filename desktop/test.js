// START TEST of the built program: node desktop/test.js <program file> [more options for the program]
// Starts it, waits until the game is ready, checks it from inside, saves a picture, closes it.
const {spawn} = require('child_process'), fs = require('fs'), path = require('path'), os = require('os');
const [exe, ...more] = process.argv.slice(2), PORT = 9791, wait = ms => new Promise(r => setTimeout(r, ms));
const ci = !!process.env.GITHUB_ACTIONS; let failed = 0;
const say = (ok, text) => { if (!ok) failed++; console.log((ok ? 'PASS  ' : 'FAIL  ') + text); if (ci) console.log(`::${ok ? 'notice' : 'error'}::${text.replace(/%/g, '%25').replace(/\n/g, '%0A')}`); };

// runs inside the game page
const look = async () => {
  const until = async (f, s) => { for (let i = 0; i < s * 4; i++) { try { if (f()) return true; } catch (e) {} await new Promise(r => setTimeout(r, 250)); } return false; };
  const ready = await until(() => terrain && reef && surf.ready, 240), g = R.getContext(), info = g.getExtension('WEBGL_debug_renderer_info');
  const get = async u => { try { return (await fetch(u)).status; } catch (e) { return 'blocked'; } };
  const n0 = R.info.render.frame, t0 = performance.now(); await until(() => R.info.render.frame > n0 + 200, 60);
  localStorage.setItem('start-test', '1');
  // one piece of music, silent: read, jump to its middle, play on from there
  const tune = await new Promise(done => {
    const a = new Audio('audio/music/Homeward.mp3'), t1 = performance.now(), seen = [], end = ok => { a.pause(); done({ok, length: Math.round(a.duration), seen: seen.join(', ')}); };
    for (const e of ['loadedmetadata', 'seeked', 'canplay', 'playing', 'waiting', 'stalled', 'error']) a.addEventListener(e, () => seen.push(e + ' ' + ((performance.now() - t1) / 1000).toFixed(1) + ' s'));
    a.muted = true; setTimeout(() => { seen.push('at ' + a.currentTime.toFixed(2)); end(false); }, 120000); a.addEventListener('error', () => end(false));
    a.addEventListener('loadedmetadata', () => { a.currentTime = 100; a.play().catch(e => { seen.push(String(e)); end(false); }); }); a.ontimeupdate = () => { if (a.currentTime > 100.4) end(true); };
  });
  getSelection().selectAllChildren(document.body); const marked = getSelection().toString().trim().length;
  return {ready, card: info ? g.getParameter(info.UNMASKED_RENDERER_WEBGL) : '?', error: g.getError(), lost: g.isContextLost(), drawn: R.info.render.frame - n0, bad: R.info.programs.filter(p => p.diagnostics && !p.diagnostics.runnable).length,
    programs: R.info.programs.length, page: [innerWidth, innerHeight, devicePixelRatio], canvas: [R.domElement.width, R.domElement.height], node: typeof require, saved: localStorage.getItem('start-test'),
    internet: await get('https://example.com'), outside: await get('game://app/..%5cmain.js'), own: await get('game://app/core/geo.js'), sound: typeof audio, tune, marked,
    look: {cursor: /^image-set/.test(getComputedStyle(document.body).cursor), fonts: [...document.fonts].filter(f => f.status === 'loaded').length, lists: CSS.supports('appearance', 'base-select'), sounds: uiSound.ready, panel: getComputedStyle(document.querySelector('.box')).backgroundColor}};
};
(async () => {
  const data = fs.mkdtempSync(path.join(os.tmpdir(), 'sea-')), p = spawn(path.resolve(exe), ['--remote-debugging-port=' + PORT, '--user-data-dir=' + data, ...more], {cwd: path.dirname(path.resolve(exe)), stdio: 'ignore'});
  let ended = null; p.on('exit', c => { ended = c; }); p.on('error', e => { ended = String(e); });
  let tab = null; for (let i = 0; i < 120 && !tab && ended === null; i++) { await wait(500); try { tab = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find(t => t.url.startsWith('game:')); } catch (e) {} }
  say(!!tab, tab ? 'the program starts and opens the game' : 'the program did not open the game, ended: ' + ended);
  if (tab) {
    const ws = new WebSocket(tab.webSocketDebuggerUrl), open = new Map(); let id = 0; await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
    ws.onmessage = m => { const d = JSON.parse(m.data); if (open.has(d.id)) { open.get(d.id)(d); open.delete(d.id); } };
    const ask = (method, params = {}) => new Promise(ok => { open.set(++id, ok); ws.send(JSON.stringify({id, method, params})); });
    const a = await ask('Runtime.evaluate', {expression: '(' + look + ')()', awaitPromise: true, returnByValue: true}), r = a.result && a.result.result && a.result.result.value;
    if (!r) say(false, 'the check inside the game failed: ' + JSON.stringify(a).slice(0, 400));
    else {
      say(r.ready, 'the game finished loading'); say(!r.error && !r.lost && !r.bad && r.drawn > 0, `drawing works: ${r.card}, ${r.programs} shaders, ${r.bad} bad, error ${r.error}`);
      say(Math.abs(r.canvas[0] - r.page[0] * r.page[2]) <= 1 && Math.abs(r.canvas[1] - r.page[1] * r.page[2]) <= 1, `full resolution: window ${r.page[0]} x ${r.page[1]}, screen scale ${r.page[2]}, picture ${r.canvas.join(' x ')}`);
      say(r.internet === 'blocked' && r.own === 200, 'game files load, internet is ' + r.internet); say(r.outside === 404 && r.node === 'undefined', 'files outside the game are not reachable'); say(r.saved === '1' && r.sound === 'object', 'settings can be saved, sound is there');
      say(r.look.cursor && r.look.fonts === 2 && r.look.sounds && r.look.panel !== 'rgba(0, 0, 0, 0)', 'interface: ' + JSON.stringify(r.look));
    }
    if (r) say(r.tune.ok && r.tune.length === 207, 'music plays: ' + JSON.stringify(r.tune)), say(r.marked === 0, 'text of the game cannot be marked');
    const s = await ask('Page.captureScreenshot', {format: 'png'}); if (s.result) fs.writeFileSync('start-test.png', Buffer.from(s.result.data, 'base64')); else say(false, 'no picture');
    ask('Browser.close'); for (let i = 0; i < 240 && ended === null; i++) await wait(250); say(ended === 0, 'closes by itself, code ' + ended);
  }
  if (ended === null) p.kill();
  const log = path.join(data, 'log.txt'), t = fs.existsSync(log) ? fs.readFileSync(log, 'utf8') : 'no log'; console.log(t.slice(0, 4000)); const bad = t.split('\n').filter(l => /error:|stopped/.test(l)); say(!bad.length, 'log: ' + (bad.length ? bad.length + ' errors, first: ' + bad[0].slice(0, 500) : 'no errors'));
  console.log(failed ? failed + ' FAILED' : 'ALL PASSED'); process.exit(failed ? 1 : 0);
})();
