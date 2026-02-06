const tabsEl = document.getElementById("tabs");
const viewHost = document.getElementById("viewHost");
const internalHost = document.getElementById("internalHost");
const omnibox = document.getElementById("omnibox");

const btnNewTab = document.getElementById("btnNewTab");
const btnGX = document.getElementById("btnGX");
const btnSettings = document.getElementById("btnSettings");
const gxPanel = document.getElementById("gxPanel");
const closeGX = document.getElementById("closeGX");

const apiStatus = document.getElementById("apiStatus");

const backBtn = document.getElementById("back");
const forwardBtn = document.getElementById("forward");
const reloadBtn = document.getElementById("reload");
const goBtn = document.getElementById("go");

let tabs = [];
let activeId = null;

function normalizeUrl(input) {
  const v = (input || "").trim();
  if (!v) return "https://www.google.com";
  if (!/^https?:\/\//i.test(v)) {
    // Looks like a domain?
    if (v.includes(".") && !v.includes(" ")) return "https://" + v;
    // Otherwise: search
    return "https://www.google.com/search?q=" + encodeURIComponent(v);
  }
  return v;
}

function createWebview(id, url) {
  const webview = document.createElement("webview");
  webview.setAttribute("partition", "persist:deyq");
  webview.setAttribute("src", url);
  webview.setAttribute("allowpopups", "true");
  webview.style.width = "100%";
  webview.style.height = "100%";
  webview.dataset.tabId = id;

  // Make DPI/zoom behavior predictable on Windows
  webview.addEventListener("did-finish-load", () => {
    try { webview.setZoomFactor(1); } catch { /* ignore */ }
  });

  webview.addEventListener("page-title-updated", (e) => {
    const tab = tabs.find(t => t.id === id);
    if (tab) tab.title = e.title || tab.title;
    renderTabs();
  });

  webview.addEventListener("did-navigate", () => syncOmnibox());
  webview.addEventListener("did-navigate-in-page", () => syncOmnibox());

  return webview;
}

function getActiveWebview() {
  return [...viewHost.querySelectorAll("webview")].find(x => x.dataset.tabId === activeId);
}

function renderTabs() {
  tabsEl.innerHTML = "";
  for (const t of tabs) {
    const el = document.createElement("div");
    el.className = "tab" + (t.id === activeId ? " active" : "");
    el.onclick = () => setActiveTab(t.id);

    const title = document.createElement("div");
    title.className = "tabTitle";
    title.textContent = t.title;

    const close = document.createElement("button");
    close.className = "tabClose";
    close.textContent = "✕";
    close.onclick = (e) => { e.stopPropagation(); closeTab(t.id); };

    el.appendChild(title);
    el.appendChild(close);
    tabsEl.appendChild(el);
  }
}

function syncOmnibox() {
  const tab = tabs.find(t => t.id === activeId);
  if (!tab) return;

  if (tab.type === "internal") {
    omnibox.value = "";
    return;
  }

  const wv = getActiveWebview();
  if (!wv) return;
  try {
    omnibox.value = wv.getURL();
  } catch {
    // ignore
  }
}

function showInternalNewTab() {
  // Hide all webviews
  for (const wv of viewHost.querySelectorAll("webview")) {
    wv.style.display = "none";
  }

  internalHost.innerHTML = `
    <div class="internalPage">
      <div class="newtabCard">
        <div class="newtabTop">
          <img class="newtabLogo" src="assets/logo.png" alt="Deyq" />
          <div>
            <div class="newtabTitle">Deyq Browser</div>
            <div class="newtabSub">Clean • Purple • Fast</div>
          </div>
        </div>

        <div class="newtabSearch">
          <input id="ntSearch" placeholder="Suche oder URL eingeben…" autocomplete="off" />
          <button id="ntGo">Go</button>
        </div>

        <div class="quicklinks">
          <a href="#" data-url="https://www.google.com">Google</a>
          <a href="#" data-url="https://www.youtube.com">YouTube</a>
          <a href="#" data-url="https://twitch.tv">Twitch</a>
          <a href="#" data-url="https://discord.com">Discord</a>
          <a href="#" data-url="https://github.com">GitHub</a>
        </div>
      </div>
    </div>
  `;

  const ntSearch = document.getElementById("ntSearch");
  const ntGo = document.getElementById("ntGo");

  const go = () => navigateTo(ntSearch.value);

  ntGo.onclick = go;
  ntSearch.addEventListener("keydown", (e) => {
    if (e.key === "Enter") go();
  });

  internalHost.querySelectorAll("[data-url]").forEach(a => {
    a.addEventListener("click", (e) => {
      e.preventDefault();
      navigateTo(a.dataset.url);
    });
  });

  // focus
  setTimeout(() => { try { ntSearch.focus(); } catch {} }, 50);
}

function setActiveTab(id) {
  activeId = id;
  const tab = tabs.find(t => t.id === id);

  if (tab && tab.type === "internal" && tab.internal === "newtab") {
    showInternalNewTab();
    renderTabs();
    syncOmnibox();
    return;
  }

  // Clear internal content when showing real web tabs
  internalHost.innerHTML = "";

  for (const wv of viewHost.querySelectorAll("webview")) {
    wv.style.display = (wv.dataset.tabId === id) ? "block" : "none";
  }
  syncOmnibox();
  renderTabs();
}

function newTab() {
  const id = crypto.randomUUID();
  tabs.push({
    id,
    title: "Neuer Tab – Deyq",
    type: "internal",
    internal: "newtab"
  });
  setActiveTab(id);
}

function closeTab(id) {
  const idx = tabs.findIndex(t => t.id === id);
  if (idx === -1) return;

  tabs.splice(idx, 1);

  // Remove webview if exists
  const wv = [...viewHost.querySelectorAll("webview")].find(x => x.dataset.tabId === id);
  if (wv) wv.remove();

  if (activeId === id) {
    const next = tabs[idx] || tabs[idx - 1] || tabs[0];
    activeId = next ? next.id : null;
    if (activeId) setActiveTab(activeId);
  }
  renderTabs();

  if (tabs.length === 0) newTab();
}

function navigateTo(input) {
  const url = normalizeUrl(input);
  const tab = tabs.find(t => t.id === activeId);
  if (!tab) return;

  // If we're on an internal tab, convert it into a web tab
  if (tab.type === "internal") {
    tab.type = "web";
    tab.url = url;
    tab.title = url;

    const webview = createWebview(tab.id, url);
    viewHost.appendChild(webview);

    internalHost.innerHTML = "";
    setActiveTab(tab.id);
    return;
  }

  // Normal web tab navigation
  const wv = getActiveWebview();
  if (!wv) return;
  wv.loadURL(url);
}

btnNewTab.onclick = () => newTab();
btnGX.onclick = () => { gxPanel.hidden = false; };
closeGX.onclick = () => { gxPanel.hidden = true; };

btnSettings.onclick = () => {
  // Placeholder for now (next step: real settings page)
  alert("Settings kommen als Nächstes 🙂");
};

goBtn.onclick = () => navigateTo(omnibox.value);
omnibox.addEventListener("keydown", (e) => {
  if (e.key === "Enter") navigateTo(omnibox.value);
});

backBtn.onclick = () => {
  const wv = getActiveWebview();
  if (wv?.canGoBack()) wv.goBack();
};
forwardBtn.onclick = () => {
  const wv = getActiveWebview();
  if (wv?.canGoForward()) wv.goForward();
};
reloadBtn.onclick = () => getActiveWebview()?.reload();

(function init() {
  const cfg = window.Deyq?.getApiConfig?.() || window.PurpleGX?.getApiConfig?.();
  apiStatus.textContent = cfg?.hasKey
    ? "API Key erkannt (Hook bereit)"
    : "Kein API Key gesetzt (optional)";

  newTab();
  renderTabs();
})();
