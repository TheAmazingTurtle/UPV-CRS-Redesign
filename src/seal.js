// Seal: the registrar's DPO/DPS registration seal sits at the bottom of the announcements table,
// under a spacer row of <br>s. Show a copy under the Forms card (left column) instead, and hide
// the original row and the spacer (hidden, not removed, so switching off restores them).
(() => {
  const C = globalThis.CRSX;
  if (!C) return;

  C.feature("seal", () => {
    const img = document.querySelector('img[src*="corsealupv"]');
    const column = document.querySelector(".crsx-left");
    const row = img?.closest("tr");
    if (!img || !column || !row) return; // no left column: leave the seal where it is

    const fig = document.createElement("div");
    fig.className = "crsx-seal";
    const copy = img.cloneNode();
    copy.removeAttribute("width");
    copy.removeAttribute("height");
    fig.append(copy);
    column.append(fig);

    row.classList.add("crsx-hidden");
    const spacer = row.previousElementSibling;
    if (spacer && !spacer.textContent.trim() && !spacer.querySelector("img, a, input, i")) spacer.classList.add("crsx-hidden");
  });
})();
