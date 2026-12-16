// UPV-CRS-Redesign: core. Loaded first, at document_start, so the class is on <html>
// before first paint (no flash of the old UI).
// Holds the page check, the on/off + theme settings, shared helpers and the feature list.
// Each feature file registers itself with CRSX.feature(); run.js runs them once the page has loaded.
(() => {
  // Only the CRS home page (/ or /index.jsp), never login or inner pages.
  // The manifest already limits this; this is a second guard.
  if (location.hostname !== "crs.upv.edu.ph" || !["/", "/index.jsp"].includes(location.pathname)) return;

  const root = document.documentElement;
  const DEFAULTS = { enabled: true, theme: "auto" }; // theme: auto | light | dark
  const settings = { ...DEFAULTS };
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const features = [];   // [name, fn] in registration (= manifest) order
  const applyHooks = []; // run after every settings change

  // Optimistically enable right away; corrected once storage answers.
  root.classList.add("crsx");

  function resolvedTheme() {
    if (settings.theme === "auto") return media.matches ? "dark" : "light";
    return settings.theme;
  }

  function apply() {
    root.classList.toggle("crsx", !!settings.enabled);
    root.setAttribute("data-crsx-theme", resolvedTheme());
    applyHooks.forEach((fn) => fn());
  }

  chrome.storage.sync.get(DEFAULTS, (s) => { Object.assign(settings, DEFAULTS, s); apply(); });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "sync") return;
    for (const [k, v] of Object.entries(changes)) settings[k] = v.newValue ?? DEFAULTS[k];
    apply();
  });
  media.addEventListener("change", apply);

  // Icons are 24x24 stroke paths; each feature file adds the ones it uses to CRSX.icons.
  const icons = {};

  globalThis.CRSX = {
    root,
    settings,
    icons,
    resolvedTheme,
    apply,
    setTheme: (theme) => chrome.storage.sync.set({ theme }),

    /** Register a feature to run once the page has loaded. */
    feature: (name, fn) => features.push([name, fn]),
    /** Run fn after every settings change (on/off, theme). */
    onApply: (fn) => applyHooks.push(fn),

    runFeatures() {
      for (const [name, fn] of features) {
        try { fn(); } catch (err) { console.warn(`UPV-CRS-Redesign: ${name} skipped`, err); }
      }
    },

    escHtml: (s) => s.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]),
    clean: (s) => s.replace(/[\s\u00a0]+/g, " ").trim(),
    svg: (name, size = 18) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`,
  };
})();
