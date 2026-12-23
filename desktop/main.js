// Zakker for Windows: a small window that opens the live site.
const path = require("path");
const { app, BrowserWindow, WebContentsView, shell } = require("electron");
const { autoUpdater } = require("electron-updater");

const APP_URL = process.env.ZAKKER_URL || "https://zakker.online";
const ALLOWED = [new URL(APP_URL).host, "clerk.accounts.dev", "clerk.com", "accounts.google.com", "github.com"];

const BG = "#141317";
const BAR_HEIGHT = 36;

// Scrollbars float over the page and fade away, instead of a strip along its edge.
app.commandLine.appendSwitch("enable-features", "FluentOverlayScrollbar");

const lightOn = ([r, g, b]) => 0.299 * r + 0.587 * g + 0.114 * b < 140;

function createWindow() {
  // No white Windows title bar: our own bar (titlebar.html) in the colour of the page, so
  // the two are one piece, with the system's window buttons drawn on top.
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 380,
    backgroundColor: BG,
    accentColor: BG, // the thin line Windows draws around a window
    title: "Zakker",
    icon: path.join(__dirname, "build", "icon.png"),
    titleBarStyle: "hidden",
    titleBarOverlay: { color: BG, symbolColor: "#f6f4ef", height: BAR_HEIGHT },
    webPreferences: { contextIsolation: true, sandbox: true, preload: path.join(__dirname, "preload.js") },
  });
  win.loadFile(path.join(__dirname, "titlebar.html"));

  // The site itself sits under the bar.
  const site = new WebContentsView({
    webPreferences: { contextIsolation: true, sandbox: true, preload: path.join(__dirname, "site.js") },
  });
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

  // Another theme in the planner: the whole window takes its colour.
  const paint = (rgb) => {
    const color = "#" + rgb.map((n) => n.toString(16).padStart(2, "0")).join("");
    const ink = lightOn(rgb) ? "#f6f4ef" : "#1b1922";
    win.setBackgroundColor(color);
    site.setBackgroundColor(color);
    if (process.platform === "win32") win.setAccentColor(color);
    win.setTitleBarOverlay({ color, symbolColor: ink, height: BAR_HEIGHT });
    win.webContents.send("colour", { color, ink });
  };
  let rgb = [20, 19, 23];
  site.webContents.ipc.on("colour", (_e, next) => {
    if (!Array.isArray(next) || next.length !== 3 || !next.every((n) => Number.isInteger(n) && n >= 0 && n <= 255)) return;
    rgb = next;
    paint(rgb);
  });
  win.webContents.on("did-finish-load", () => paint(rgb));

  // A grey that can be seen on the dark themes and on the light one.
  site.webContents.on("dom-ready", () => {
    site.webContents.insertCSS(":root { scrollbar-color: rgb(136 136 144 / 75%) transparent; }").catch(() => {});
  });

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
  return { win, site };
}

// Updates of the app itself are published as GitHub releases of zakker-downloads.
// A new version downloads in the background, then the bar and the Me tab show a button
// that restarts Zakker on it. (Website changes show up on their own, no update needed.)
// state: idle, checking, latest, downloading, ready or failed. `next` is the new version.
function setupUpdates({ win, site }) {
  let update = { state: "idle", version: app.getVersion() };
  const tell = (state, extra) => {
    update = { state, version: app.getVersion(), ...extra };
    for (const { webContents } of [win, site]) if (!webContents.isDestroyed()) webContents.send("update", update);
  };
  let next = "";
  autoUpdater.autoDownload = true;
  autoUpdater.on("update-available", (info) => {
    next = info.version;
    tell("downloading", { next, percent: 0 });
  });
  autoUpdater.on("update-not-available", () => tell("latest"));
  autoUpdater.on("download-progress", (p) => tell("downloading", { next, percent: Math.round(p.percent) }));
  autoUpdater.on("update-downloaded", (info) => tell("ready", { next: info.version }));
  autoUpdater.on("error", () => tell("failed"));

  const check = async () => {
    if (["checking", "downloading", "ready"].includes(update.state)) return;
    tell("checking");
    // An error is told above. Nothing at all comes back when this is not the installed app.
    const result = await autoUpdater.checkForUpdates().catch(() => null);
    if (!result && update.state === "checking") tell("idle");
  };
  const install = () => {
    if (update.state === "ready") autoUpdater.quitAndInstall(true, true); // silent, then opens Zakker again
  };
  win.webContents.once("did-finish-load", check);
  setInterval(check, 30 * 60 * 1000);

  win.webContents.ipc.on("install-update", install);
  // Sign-in pages of others open in the same place: only our own site may ask.
  const ours = (e) => e.senderFrame?.origin === new URL(APP_URL).origin;
  site.webContents.ipc.handle("update-state", (e) => (ours(e) ? update : null));
  site.webContents.ipc.on("check-update", (e) => void (ours(e) && check()));
  site.webContents.ipc.on("install-update", (e) => ours(e) && install());
}

if (!app.requestSingleInstanceLock()) app.quit();
app.whenReady().then(() => setupUpdates(createWindow()));
app.on("window-all-closed", () => app.quit());
