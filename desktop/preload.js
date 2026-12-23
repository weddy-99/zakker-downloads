// For the title bar: its colour, and the Update button (see setupUpdates in main.js).
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("zakker", {
  onColour: (cb) => ipcRenderer.on("colour", (_e, data) => cb(data)),
  onUpdate: (cb) => ipcRenderer.on("update", (_e, data) => cb(data)),
  installUpdate: () => ipcRenderer.send("install-update"),
});
