const { contextBridge, ipcRenderer } = require('electron')

// Only the packaged desktop receives this bridge. Web tabs have no preload.
contextBridge.exposeInMainWorld('midnight', {
  send: (action, id, value) => ipcRenderer.send('browser', action, id, value),
  listen(callback) {
    const handler = (_, message) => callback(message)
    ipcRenderer.on('tab', handler)
    return () => ipcRenderer.off('tab', handler)
  }
})
