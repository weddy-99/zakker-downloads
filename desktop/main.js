// Zakker for Windows: a small window that opens the live site.
const { app, BrowserWindow, shell } = require("electron");

const APP_URL = process.env.ZAKKER_URL || "https://zakker-one.vercel.app";
const ALLOWED = [new URL(APP_URL).host, "clerk.accounts.dev", "clerk.com", "accounts.google.com", "github.com"];

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 380,
    backgroundColor: "#242327",
    autoHideMenuBar: true,
    title: "Zakker",
    webPreferences: { contextIsolation: true, sandbox: true },
  });

  // Keep sign-in pages inside the app, open everything else in the browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    const host = new URL(url).host;
    if (ALLOWED.some((h) => host === h || host.endsWith("." + h))) return { action: "allow" };
    shell.openExternal(url);
    return { action: "deny" };
  });

  win.loadURL(APP_URL);
}

if (!app.requestSingleInstanceLock()) app.quit();
app.whenReady().then(createWindow);
app.on("window-all-closed", () => app.quit());
