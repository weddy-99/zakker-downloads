import type { CapacitorConfig } from "@capacitor/cli";

// The app opens the live website, so every update of the site updates the app too.
const url = process.env.CAP_SERVER_URL || "https://zakker.online";

const config: CapacitorConfig = {
  appId: "app.zakker",
  appName: "Zakker",
  webDir: "cap-www",
  backgroundColor: "#141317",
  server: {
    url,
    cleartext: false,
    // Shown instead of the browser's own error when the site cannot be reached.
    errorPath: "index.html",
    allowNavigation: [
      new URL(url).host,
      "*.clerk.accounts.dev",
      "*.clerk.com",
      "accounts.google.com",
      "*.convex.cloud",
    ],
  },
  android: {
    backgroundColor: "#141317",
  },
};

export default config;
