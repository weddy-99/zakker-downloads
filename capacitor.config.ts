import type { CapacitorConfig } from "@capacitor/cli";

// The app loads the live website, so every Vercel deploy updates the app too.
// Set CAP_SERVER_URL (GitHub Actions variable) to your Vercel URL.
const url = process.env.CAP_SERVER_URL || "https://zakker-one.vercel.app";

const config: CapacitorConfig = {
  appId: "app.zakker",
  appName: "Zakker",
  webDir: "cap-www",
  backgroundColor: "#111111",
  server: {
    url,
    cleartext: false,
    allowNavigation: [
      new URL(url).host,
      "*.clerk.accounts.dev",
      "*.clerk.com",
      "accounts.google.com",
      "*.convex.cloud",
      "*.edgestore.dev",
    ],
  },
  android: {
    backgroundColor: "#111111",
  },
};

export default config;
