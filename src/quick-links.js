// Quick links card: the site's quick links as compact tiles with an icon and a short label
// (hover a tile for the original description). The UP Privacy Notice moves to the footer;
// Downloadable Forms is left out, since forms.js shows the forms in a card of their own, and so is
// Academic Calendar while calendar.js shows its calendar card (which links to it).
(() => {
  const C = globalThis.CRSX;
  if (!C) return;

  Object.assign(C.icons, {
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
    bank: '<path d="M3 21h18M5 21V10m4 11V10m6 11V10m4 11V10M2 10l10-6 10 6z"/>',
    facebook: '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>',
  });

  // [match on the page's link text, short label, icon]; order here is the tile order.
  const QUICK_LINKS = [
    [/^Academic Calendar$/i, "Calendar", "calendar"],
    [/^OADRTS$/i, "Documents", "file"],
    [/^OUR Website$/i, "Registrar", "bank"],
    [/^OUR Facebook Page$/i, "Registrar FB", "facebook"],
    [/^CRSIS Facebook Page$/i, "CRS FB", "facebook"],
  ];

  // The links after the "QUICK LINKS" heading, each with the description text that follows it.
  function readQuickLinks(boxes) {
    const all = (sel) => boxes.flatMap((b) => [...b.querySelectorAll(sel)]);
    const heading = all("h2").find((h) => /QUICK LINKS/i.test(h.textContent));
    if (!heading) return [];
    return all("a")
      .filter((a) => heading.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING)
      .map((a) => {
        let desc = "";
        for (let n = a.nextSibling; n && n.nodeType === 3; n = n.nextSibling) desc += n.nodeValue;
        return { href: a.href, text: C.clean(a.textContent), desc: C.clean(desc) };
      });
  }

  C.feature("quick links", () => {
    const links = readQuickLinks(C.rightOriginal());
    const tiles = [];
    const used = new Set();
    for (const [re, label, icon] of QUICK_LINKS) {
      const l = links.find((x) => re.test(x.text));
      if (!l) continue;
      used.add(l);
      if (icon === "calendar" && C.calendarShown) continue; // the calendar card (calendar.js) has it
      tiles.push({ ...l, label, icon });
    }
    let privacy = null;
    for (const l of links) {
      if (used.has(l)) continue;
      if (/privacy/i.test(l.text)) { privacy = l; continue; }
      if (/^Downloadable Forms$/i.test(l.text)) continue; // shown as the Forms card (forms.js)
      tiles.push({ ...l, label: l.text, icon: "link" }); // anything new the registrar adds later
    }

    if (tiles.length) {
      C.addCard(C.card("link", "Quick links", `
      <div class="crsx-ql">${tiles.map((t) => `
        <a class="crsx-ql-tile" href="${C.escHtml(t.href)}" target="_blank" rel="noopener" title="${C.escHtml(t.desc || t.text)}">
          ${C.svg(t.icon, 16)}<span>${C.escHtml(t.label)}</span>
        </a>`).join("")}
      </div>`));
    }

    // The privacy notice moves to the footer, next to the CRS "Privacy" link.
    const footerPrivacy = document.querySelector('a[href="privacy.jsp"]');
    if (privacy && footerPrivacy) {
      const extra = document.createElement("span");
      extra.className = "crsx-only";
      extra.innerHTML = ` &nbsp;|&nbsp; <a class="menubarseagreen" href="${C.escHtml(privacy.href)}" target="_blank" rel="noopener" title="${C.escHtml(privacy.desc)}">${C.escHtml(privacy.text)}</a>`;
      footerPrivacy.after(extra);
    }
  });
})();
