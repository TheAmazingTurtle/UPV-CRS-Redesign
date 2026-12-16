// Header: keep the site's own image banner, add a floating dark-mode button,
// and shorten the tab title ("UPV CRSIS" -> "UPV CRS") while the new look is on.
(() => {
  const C = globalThis.CRSX;
  if (!C) return;

  let originalTitle = null; // set once the page loads, if the title gets shortened

  C.onApply(() => {
    const btn = document.querySelector(".crsx-theme-btn");
    if (btn) btn.textContent = C.resolvedTheme() === "dark" ? "\u2600" : "\u263e";
    if (originalTitle !== null) document.title = C.settings.enabled ? "UPV CRS" : originalTitle;
  });

  C.feature("header", () => {
    // Mark the banner rows so the layout CSS leaves them alone.
    document.querySelectorAll('img[src*="crsh_"]').forEach((img) => {
      img.closest("tr")?.classList.add("crsx-banner");
    });

    // Dark-mode button, floating in the bottom-right corner.
    const themeBtn = document.createElement("button");
    themeBtn.type = "button";
    themeBtn.className = "crsx-theme-btn";
    themeBtn.title = "Toggle dark mode";
    themeBtn.setAttribute("aria-label", "Toggle dark mode");
    themeBtn.textContent = "\u263e";
    themeBtn.addEventListener("click", () => {
      C.setTheme(C.resolvedTheme() === "dark" ? "light" : "dark");
    });
    document.body.append(themeBtn);

    if (/^\s*UPV CRSIS\s*$/i.test(document.title)) originalTitle = document.title;
  });
})();
