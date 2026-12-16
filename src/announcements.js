// Announcements: mark each bullet row so announcements.css can lay it out as a plain list,
// and hide the empty spacer rows between them.
(() => {
  const C = globalThis.CRSX;
  if (!C) return;

  C.feature("announcements", () => {
    document.querySelectorAll("table.announcement > tbody > tr").forEach((tr) => {
      const cells = tr.children;
      if (cells.length === 2 && cells[0].querySelector("i.fa-circle-dot, i[class*='fa-circle']")) {
        tr.classList.add("crsx-item");
      } else if (cells.length === 2 && !tr.textContent.trim()) {
        tr.classList.add("crsx-hidden"); // empty spacer rows
      }
    });
  });
})();
