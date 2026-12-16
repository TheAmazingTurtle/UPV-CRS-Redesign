// Loaded last: once the page has loaded, run every registered feature (in manifest order),
// then apply the current settings. All changes are reversible: features only add classes
// and elements, and the CSS only acts while <html> has the "crsx" class.
(() => {
  const C = globalThis.CRSX;
  if (!C) return;

  function start() {
    if (!document.body || C.root.hasAttribute("data-crsx-ready")) return;
    C.root.setAttribute("data-crsx-ready", "");
    C.runFeatures();
    C.apply();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
