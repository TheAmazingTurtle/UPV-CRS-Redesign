// Academic Events: the table is hidden; calendar.js reads it for the calendar card and modal.
(() => {
  const C = globalThis.CRSX;
  if (!C) return;

  C.feature("academic events", () => {
    const heading = [...document.querySelectorAll("h2")].find((h) => /ACADEMIC EVENTS/i.test(h.textContent));
    // Hide the row that holds the heading and the row that holds the events table.
    [heading, document.querySelector("table.events-table")?.parentElement].forEach((el) => {
      el?.closest("tr")?.classList.add("crsx-hidden");
    });
  });
})();
