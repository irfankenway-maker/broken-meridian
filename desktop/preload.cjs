const { contextBridge, ipcRenderer } = require('electron');
let beat = null, seen = () => {}; ipcRenderer.on('screen', (_, s) => { beat = s; seen(s); });
let last = null, told = () => {}; ipcRenderer.on('update', (_, u) => { last = u; told(u); });
contextBridge.exposeInMainWorld('deck', { quit: () => ipcRenderer.send('quit'), lock: () => ipcRenderer.send('lock'), update: () => ipcRenderer.send('restart'), onScreen: (f) => { seen = f; if (beat) f(beat); }, onAwake: (f) => ipcRenderer.on('awake', () => f()), onUpdate: (f) => { told = f; f(last); }, version: process.argv.find((a) => a.startsWith('--game-version='))?.slice(15) || '' });
