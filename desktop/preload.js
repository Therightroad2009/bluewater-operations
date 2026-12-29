// The only bridge between the game page and the program: the window, V-sync and closing. The page gets these few functions and nothing else.
const {contextBridge, ipcRenderer} = require('electron');
contextBridge.exposeInMainWorld('PROGRAM', {
  video: () => ipcRenderer.sendSync('video'),           // {mode, size, vsync, vsyncNow, screen}
  set: o => ipcRenderer.send('video-set', o),           // any of mode, size, vsync
  changed: f => { ipcRenderer.on('video-changed', () => f()); },
  exit: () => ipcRenderer.send('exit'), restart: () => ipcRenderer.send('restart')
});
