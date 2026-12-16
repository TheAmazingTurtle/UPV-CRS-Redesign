// Disclaimer: a notice under the banner saying this is an unofficial redesign.
// Always shown while the new look is on; it disappears with everything else when switched off.
(() => {
  const C = globalThis.CRSX;
  if (!C) return;

  Object.assign(C.icons, {
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  });

  C.feature("disclaimer", () => {
    const container = document.querySelector(".responsive-container");
    if (!container) return;
    const note = document.createElement("aside");
    note.className = "crsx-disclaimer";
    note.setAttribute("role", "note");
    note.innerHTML = `${C.svg("info")}<p>This is <b>UPV-CRS-Redesign</b>, an unofficial browser extension that restyles this page in your browser only. It isn't made or endorsed by UP Visayas or the CRS office, and the real site is unchanged.</p>`;
    container.prepend(note);
  });
})();
