const { contextBridge, ipcRenderer } = require('electron');
let last = null, told = () => {}; ipcRenderer.on('update', (_, u) => { last = u; told(u); });
contextBridge.exposeInMainWorld('deck', { quit: () => ipcRenderer.send('quit'), lock: () => ipcRenderer.send('lock'), update: () => ipcRenderer.send('restart'), onAwake: (f) => ipcRenderer.on('awake', () => f()), onUpdate: (f) => { told = f; f(last); }, version: process.argv.find((a) => a.startsWith('--game-version='))?.slice(15) || '' });
