// Zakker for Windows: a small window that opens the live site.
const path = require("path");
const { app, BrowserWindow, WebContentsView, ipcMain, shell } = require("electron");
const { autoUpdater } = require("electron-updater");

const APP_URL = process.env.ZAKKER_URL || "https://zakker.online";
const ALLOWED = [new URL(APP_URL).host, "clerk.accounts.dev", "clerk.com", "accounts.google.com", "github.com"];

const BG = "#242327";
const BAR_HEIGHT = 36;

function createWindow() {
  // No white Windows title bar: our own dark bar (titlebar.html) with the
  // system's minimize / maximize / close buttons drawn on top in our colours.
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 380,
    backgroundColor: BG,
    title: "Zakker",
    icon: path.join(__dirname, "build", "icon.png"),
    titleBarStyle: "hidden",
    titleBarOverlay: { color: BG, symbolColor: "#e8e6e3", height: BAR_HEIGHT },
    webPreferences: { contextIsolation: true, sandbox: true, preload: path.join(__dirname, "preload.js") },
  });
  win.loadFile(path.join(__dirname, "titlebar.html"));

  // The site itself sits under the bar.
  const site = new WebContentsView({ webPreferences: { contextIsolation: true, sandbox: true } });
  site.setBackgroundColor(BG);
  win.contentView.addChildView(site);
  const fit = () => {
    const [width, height] = win.getContentSize();
    site.setBounds({ x: 0, y: BAR_HEIGHT, width, height: Math.max(0, height - BAR_HEIGHT) });
  };
  fit();
  win.on("resize", fit);
  win.on("maximize", fit);
  win.on("unmaximize", fit);

  // Keep sign-in pages inside the app, open everything else in the browser.
  site.webContents.setWindowOpenHandler(({ url }) => {
    const host = new URL(url).host;
    if (ALLOWED.some((h) => host === h || host.endsWith("." + h))) return { action: "allow" };
    shell.openExternal(url);
    return { action: "deny" };
  });

  // Keep the taskbar name as "Zakker" plus the page, like the browser tab.
  site.webContents.on("page-title-updated", (_e, t) => win.setTitle(t || "Zakker"));

  // No connection: our own page with a button, not an empty window. -3 is a load that was replaced by another.
  site.webContents.on("did-fail-load", (_e, code, _text, _url, isMainFrame) => {
    if (isMainFrame && code !== -3) site.webContents.loadFile(path.join(__dirname, "offline.html"));
  });

  site.webContents.loadURL(APP_URL).catch(() => {}); // told above
  return win;
}

// Updates of the app itself are published as GitHub releases of zakker-downloads.
// A new version downloads in the background, then the bar shows an Update button
// that restarts Zakker on it. (Website changes show up on their own, no update needed.)
function setupUpdates(win) {
  if (!app.isPackaged) return;
  const tell = (state, extra) => win.webContents.send("update", { state, ...extra });
  autoUpdater.autoDownload = true;
  autoUpdater.on("download-progress", (p) => tell("downloading", { percent: Math.round(p.percent) }));
  autoUpdater.on("update-downloaded", (info) => tell("ready", { version: info.version }));
  autoUpdater.on("error", () => tell("idle"));
  const check = () => autoUpdater.checkForUpdates().catch(() => {});
  win.webContents.once("did-finish-load", check);
  setInterval(check, 30 * 60 * 1000);
}
// silent install, then open Zakker again
ipcMain.on("install-update", () => autoUpdater.quitAndInstall(true, true));

if (!app.requestSingleInstanceLock()) app.quit();
app.whenReady().then(() => setupUpdates(createWindow()));
app.on("window-all-closed", () => app.quit());
