// Right column: a container for the cards, prepended to the site's right column (whose own
// content right-column.css hides). sign-in.js, calendar.js, quick-links.js and contact.js each add one card,
// in that order. They read their data from the site's original content, never from the cards.
(() => {
  const C = globalThis.CRSX;
  if (!C) return;

  C.right = null; // the site's .right-box
  C.side = null;  // our card container inside it

  /** HTML for one card: icon + title, an optional line under the title, then the body. */
  C.card = (icon, title, body, extra = "") =>
    `<section class="crsx-card">
        <h2 class="crsx-card-title">${C.svg(icon)}<span>${title}</span></h2>${extra}${body}
      </section>`;

  /** Append a card's HTML to a column (default: the right one); no-op if the column is missing. */
  C.addCard = (html, column = C.side) => {
    if (column && html) column.insertAdjacentHTML("beforeend", html);
  };

  /** The site's original right-column elements (everything except our cards). */
  C.rightOriginal = () => (C.right ? [...C.right.children].filter((el) => el !== C.side) : []);

  C.feature("right column", () => {
    C.right = document.querySelector(".right-box");
    if (!C.right) return;
    C.side = document.createElement("div");
    C.side.className = "crsx-side";
    C.right.prepend(C.side);
  });
})();
