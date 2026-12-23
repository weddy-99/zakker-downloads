// Runs beside the site. Tells the window which colour the page has, for the title bar.
const { ipcRenderer } = require("electron");

let last = "";
let waiting = false;
const tell = () => {
  waiting = false;
  const page = document.querySelector(".zk") || document.body;
  const colour = page && getComputedStyle(page).backgroundColor;
  const rgb = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(colour || "");
  if (!rgb || colour === last) return;
  last = colour;
  ipcRenderer.send("colour", rgb.slice(1).map(Number));
};
const soon = () => {
  if (waiting) return;
  waiting = true;
  setTimeout(tell, 50);
};

addEventListener("DOMContentLoaded", () => {
  tell();
  // The theme is a class on the planner.
  new MutationObserver(soon).observe(document.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["class"],
  });
});
