// UPV-CRS-Redesign — content script
// Runs at document_start so the class is on <html> before first paint (no flash of the old UI).
(() => {
  // Only the CRS home page (/ or /index.jsp), never login or inner pages.
  // The manifest already limits this; this is a second guard.
  if (location.hostname !== "crs.upv.edu.ph" || !["/", "/index.jsp"].includes(location.pathname)) return;

  const root = document.documentElement;
  const DEFAULTS = { enabled: true, theme: "auto" }; // theme: auto | light | dark
  let settings = { ...DEFAULTS };
  let originalTitle = null; // set once the page loads, if the title gets shortened
  const media = window.matchMedia("(prefers-color-scheme: dark)");

  // Optimistically enable right away; corrected once storage answers.
  root.classList.add("crsx");

  function resolvedTheme() {
    if (settings.theme === "auto") return media.matches ? "dark" : "light";
    return settings.theme;
  }

  function apply() {
    root.classList.toggle("crsx", !!settings.enabled);
    root.setAttribute("data-crsx-theme", resolvedTheme());
    const btn = document.querySelector(".crsx-theme-btn");
    if (btn) btn.textContent = resolvedTheme() === "dark" ? "\u2600" : "\u263e";
    if (originalTitle !== null) document.title = settings.enabled ? "UPV CRS" : originalTitle;
  }

  chrome.storage.sync.get(DEFAULTS, (s) => { settings = { ...DEFAULTS, ...s }; apply(); });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "sync") return;
    for (const [k, v] of Object.entries(changes)) settings[k] = v.newValue ?? DEFAULTS[k];
    apply();
  });
  media.addEventListener("change", apply);

  const escHtml = (s) => s.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
  const clean = (s) => s.replace(/[\s\u00a0]+/g, " ").trim();

  // ---------- Right column: Sign in / Quick links / Need help? cards ----------
  // Everything is read from the page's own right column, which is then hidden (not removed)
  // while the new look is on, so switching off restores it.
  const ICONS = {
    login: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"/>',
    cap: '<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    bank: '<path d="M3 21h18M5 21V10m4 11V10m6 11V10m4 11V10M2 10l10-6 10 6z"/>',
    facebook: '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>',
    headset: '<path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
    mobile: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
  };
  const svg = (name, size = 18) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

  // [match on the page's link text, short label, icon]; order here is the tile order.
  const QUICK_LINKS = [
    [/^Academic Calendar$/i, "Calendar", "calendar"],
    [/^OADRTS$/i, "Documents", "file"],
    [/^Downloadable Forms$/i, "Forms", "download"],
    [/^OUR Website$/i, "Registrar", "bank"],
    [/^OUR Facebook Page$/i, "Registrar FB", "facebook"],
    [/^CRSIS Facebook Page$/i, "CRS FB", "facebook"],
  ];

  // Phone numbers come from the page footer, e.g.
  //   "Phone: trunkline (033) 315-9631 / 315-9632 and local numbers 191-192"
  //   "Mobile No. (Calls Only): Smart/TNT-09854345235; Globe-09453446794"
  // and the CRS admin's local from the contact text ("or call local 2242").
  function readPhones(box) {
    const foot = clean(document.querySelector("#footer_shadow")?.textContent || "");
    const out = { landlines: [], local: "", mobiles: [], callsOnly: false };

    const tel = foot.match(/Phone:\s*(?:trunkline\s*)?(.+?)(?:\s+and\s+local\s+numbers?\s+([\d\s\u2013-]+?))?\s*(?:\||Mobile|E-?mail|$)/i);
    if (tel) {
      const area = (tel[1].match(/\((\d+)\)/) || [])[1] || "";
      out.landlines = tel[1].split("/").map((s) => s.trim()).filter(Boolean).map((s) => {
        const digits = s.replace(/\D/g, "");
        const full = /\(/.test(s) ? digits : area + digits;
        return { text: s, href: `tel:+63${full.replace(/^0/, "")}` };
      });
      out.footerLocal = tel[2] ? tel[2].trim() : "";
    }
    const adminLocal = clean(box.textContent).match(/call\s+local\s+(\d+)/i);
    out.local = adminLocal ? adminLocal[1] : out.footerLocal || "";

    const mob = foot.match(/Mobile\s*No\.?\s*(\([^)]*\))?\s*:\s*([^|]+)/i);
    if (mob) {
      out.callsOnly = /calls?\s*only/i.test(mob[1] || "");
      out.mobiles = mob[2].split(/[;,]/).map((s) => s.trim()).filter(Boolean).map((s) => {
        const m = s.match(/^(.*?)[\s-]*((?:\+?63|0)9\d{9})\b/);
        if (!m) return null;
        const digits = m[2].replace(/^\+?63/, "0");
        return {
          network: m[1].trim(),
          text: digits.replace(/^(\d{4})(\d{3})(\d{4})$/, "$1 $2 $3"),
          href: `tel:+63${digits.slice(1)}`,
        };
      }).filter(Boolean);
    }
    return out;
  }

  function readQuickLinks(box) {
    const heading = [...box.querySelectorAll("h2")].find((h) => /QUICK LINKS/i.test(h.textContent));
    if (!heading) return [];
    return [...box.querySelectorAll("a")]
      .filter((a) => heading.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING)
      .map((a) => {
        let desc = "";
        for (let n = a.nextSibling; n && n.nodeType === 3; n = n.nextSibling) desc += n.nodeValue;
        return { href: a.href, text: clean(a.textContent), desc: clean(desc) };
      });
  }

  function readContact(box) {
    const bolds = [...box.querySelectorAll("b")].map((b) => clean(b.textContent));
    const email = bolds.find((t) => /^[^\s@]+@[^\s@]+$/.test(t)) || "crs.upvisayas@up.edu.ph";
    const office = (bolds.find((t) => /Hall|Bldg/i.test(t)) || "Villadolid Hall (Old Admin Bldg.), UP Visayas, Miagao, Iloilo").replace(/\.$/, "");
    // "Villadolid Hall (Old Admin Bldg.), UP Visayas, Miagao, Iloilo" -> building / town on two lines
    const cut = office.indexOf("), ") >= 0 ? office.indexOf("), ") + 1 : office.indexOf(",");
    const [line1, line2] = cut > 0 ? [office.slice(0, cut), office.slice(cut + 1).trim()] : [office, ""];
    return { email, line1, line2 };
  }

  function buildSidebar() {
    const right = document.querySelector(".right-box");
    if (!right) return;
    const panel = right.querySelector(".login-panel");
    const loginHref = (cls) => panel?.querySelector(`a.login-btn.${cls}`)?.getAttribute("href");
    const student = loginHref("student");
    const others = [["Faculty", loginHref("faculty")], ["Admin", loginHref("staff")]].filter(([, h]) => h);

    const links = readQuickLinks(right);
    const tiles = [];
    const used = new Set();
    for (const [re, label, icon] of QUICK_LINKS) {
      const l = links.find((x) => re.test(x.text));
      if (l) { tiles.push({ ...l, label, icon }); used.add(l); }
    }
    let privacy = null;
    for (const l of links) {
      if (used.has(l)) continue;
      if (/privacy/i.test(l.text)) { privacy = l; continue; }
      tiles.push({ ...l, label: l.text, icon: "link" }); // anything new the registrar adds later
    }
    const contact = readContact(right);
    const phones = readPhones(right);

    const card = (icon, title, body, extra = "") =>
      `<section class="crsx-card">
        <h2 class="crsx-card-title">${svg(icon)}<span>${title}</span></h2>${extra}${body}
      </section>`;

    const signIn = student ? card("login", "Sign in to CRS", `
      <a class="crsx-signin-main" href="${escHtml(student)}">${svg("cap")}<span>Student login</span></a>
      ${others.length ? `<p class="crsx-signin-alt">${others
        .map(([label, h]) => `<a href="${escHtml(h)}">${label}</a>`)
        .join('<span aria-hidden="true">&middot;</span>')}</p>` : ""}`,
      `<p class="crsx-card-sub">Use your UP Mail account</p>`) : "";

    const quick = tiles.length ? card("link", "Quick links", `
      <div class="crsx-ql">${tiles.map((t) => `
        <a class="crsx-ql-tile" href="${escHtml(t.href)}" target="_blank" rel="noopener" title="${escHtml(t.desc || t.text)}">
          ${svg(t.icon, 16)}<span>${escHtml(t.label)}</span>
        </a>`).join("")}
      </div>`) : "";

    const help = card("headset", "Need help?", `
      <ul class="crsx-help">
        <li>${svg("mail", 16)}<a href="mailto:${escHtml(contact.email)}">${escHtml(contact.email)}</a></li>
        ${phones.landlines.length ? `<li>${svg("phone", 16)}<span>
          <span>${phones.landlines.map((n) => `<a href="${escHtml(n.href)}">${escHtml(n.text)}</a>`).join(" / ")}</span>
          <small>Trunkline${phones.local ? ` \u00b7 local ${escHtml(phones.local)}` : ""}</small></span></li>` : ""}
        ${phones.mobiles.length ? `<li>${svg("mobile", 16)}<span>
          ${phones.mobiles.map((n) => `<span><a href="${escHtml(n.href)}">${escHtml(n.text)}</a> <em>${escHtml(n.network)}</em></span>`).join("")}
          ${phones.callsOnly ? "<small>Calls only</small>" : ""}</span></li>` : ""}
        <li>${svg("pin", 16)}<span>${escHtml(contact.line1)}${contact.line2 ? `<small>${escHtml(contact.line2)}</small>` : ""}</span></li>
      </ul>`);

    const side = document.createElement("div");
    side.className = "crsx-side";
    side.innerHTML = signIn + quick + help;
    right.prepend(side);

    // The privacy notice moves to the footer, next to the CRS "Privacy" link.
    const footerPrivacy = document.querySelector('a[href="privacy.jsp"]');
    if (privacy && footerPrivacy) {
      const extra = document.createElement("span");
      extra.className = "crsx-only";
      extra.innerHTML = ` &nbsp;|&nbsp; <a class="menubarseagreen" href="${escHtml(privacy.href)}" target="_blank" rel="noopener" title="${escHtml(privacy.desc)}">${escHtml(privacy.text)}</a>`;
      footerPrivacy.after(extra);
    }
  }

  // ---------- DOM enhancements (all reversible: they only add classes/elements) ----------
  function enhance() {
    if (!document.body || root.hasAttribute("data-crsx-ready")) return;
    root.setAttribute("data-crsx-ready", "");

    // 1. Keep the original image banner, marking its rows so the layout CSS leaves them alone.
    document.querySelectorAll('img[src*="crsh_"]').forEach((img) => {
      img.closest("tr")?.classList.add("crsx-banner");
    });

    // Dark-mode button, floating in the top-right corner.
    const themeBtn = document.createElement("button");
    themeBtn.type = "button";
    themeBtn.className = "crsx-theme-btn";
    themeBtn.title = "Toggle dark mode";
    themeBtn.setAttribute("aria-label", "Toggle dark mode");
    themeBtn.textContent = "\u263e";
    themeBtn.addEventListener("click", () => {
      const next = resolvedTheme() === "dark" ? "light" : "dark";
      chrome.storage.sync.set({ theme: next });
    });
    document.body.append(themeBtn);

    // 2. Announcements: turn each bullet row into a card.
    document.querySelectorAll("table.announcement > tbody > tr").forEach((tr) => {
      const cells = tr.children;
      if (cells.length === 2 && cells[0].querySelector("i.fa-circle-dot, i[class*='fa-circle']")) {
        tr.classList.add("crsx-item");
      } else if (cells.length === 2 && !tr.textContent.trim()) {
        tr.classList.add("crsx-hidden"); // empty spacer rows
      }
    });

    // 3. Academic Events: hidden. The Quick links "Calendar" tile links to the official calendar.
    const eventsHeading = [...document.querySelectorAll("h2")].find((h) => /ACADEMIC EVENTS/i.test(h.textContent));
    // Hide the row that holds the heading and the row that holds the events table.
    [eventsHeading, document.querySelector("table.events-table")?.parentElement].forEach((el) => {
      el?.closest("tr")?.classList.add("crsx-hidden");
    });

    // 4. Right column as three cards: Sign in, Quick links, Need help?
    try { buildSidebar(); } catch (err) { console.warn("UPV-CRS-Redesign: sidebar skipped", err); }

    // 5. Nicer tab title
    if (/^\s*UPV CRSIS\s*$/i.test(document.title)) originalTitle = document.title;

    apply();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", enhance);
  } else {
    enhance();
  }
})();
