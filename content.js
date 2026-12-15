// UPV-CRS-Redesign — content script
// Runs at document_start so the class is on <html> before first paint (no flash of the old UI).
(() => {
  // Only the CRS home page (/ or /index.jsp), never login or inner pages.
  // The manifest already limits this; this is a second guard.
  if (location.hostname !== "crs.upv.edu.ph" || !["/", "/index.jsp"].includes(location.pathname)) return;

  const root = document.documentElement;
  const DEFAULTS = { enabled: true, theme: "auto", view: "calendar" }; // theme: auto | light | dark; view: calendar | list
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
    root.setAttribute("data-crsx-view", settings.view === "list" ? "list" : "calendar");
    const btn = document.querySelector(".crsx-theme-btn");
    if (btn) btn.textContent = resolvedTheme() === "dark" ? "\u2600" : "\u263e";
    if (originalTitle !== null) document.title = settings.enabled ? "UPV CRS" : originalTitle;
    document.querySelectorAll(".crsx-cal-views button").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.view === settings.view));
    });
  }

  chrome.storage.sync.get(DEFAULTS, (s) => { settings = { ...DEFAULTS, ...s }; apply(); });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "sync") return;
    for (const [k, v] of Object.entries(changes)) settings[k] = v.newValue ?? DEFAULTS[k];
    apply();
  });
  media.addEventListener("change", apply);

  // ---------- Academic events → calendar ----------
  const MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
  const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July",
    "August", "September", "October", "November", "December"];
  const DAY_MS = 86400000;
  const KINDS = [
    ["deadline", "Deadline"],
    ["reg", "Registration"],
    ["exam", "Exams"],
    ["other", "Other"],
  ];

  const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const escHtml = (s) => s.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
  const clean = (s) => s.replace(/[\s\u00a0]+/g, " ").trim();

  function kindOf(text) {
    if (/deadline/i.test(text)) return "deadline";
    if (/exam/i.test(text)) return "exam";
    if (/registration/i.test(text)) return "reg";
    return null;
  }

  // Dates on the page have no year ("Mon, 10 Aug"), except where they cross into the next one.
  // Use the academic year named in the table ("AY 2026-2027"): Aug–Dec fall in the first year,
  // Jan–Jul in the second.
  function academicStartYear(text) {
    const m = text.match(/AY\s*(\d{4})\s*-\s*\d{4}/i);
    if (m) return +m[1];
    const now = new Date();
    return now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1;
  }

  function parseRanges(text, ay) {
    const ranges = [];
    for (const seg of text.split(";")) {
      const dates = [];
      const re = /(\d{1,2})\s+([A-Za-z]{3})[a-z]*\.?(?:,?\s+(\d{4}))?/g;
      let m;
      while ((m = re.exec(seg))) {
        const mon = MONTHS[m[2].toLowerCase()];
        if (mon === undefined) continue;
        const year = m[3] ? +m[3] : mon >= 7 ? ay : ay + 1;
        dates.push(new Date(year, mon, +m[1]));
      }
      if (!dates.length) continue;
      const start = dates[0];
      let end = dates[dates.length - 1];
      if (end < start) end = start;
      ranges.push({ start, end });
    }
    return ranges;
  }

  function readEvents(table) {
    const ay = academicStartYear(table.textContent);
    const events = [];
    let parent = null;
    table.querySelectorAll("tbody tr").forEach((tr) => {
      if (tr.cells.length < 2) return;
      const name = clean(tr.cells[0].textContent);
      const when = clean(tr.cells[1].textContent);
      if (!name) return;
      const sub = tr.classList.contains("crsx-sub");
      const ranges = parseRanges(when, ay);
      if (!ranges.length) return;
      const ev = {
        name,
        when,
        ranges,
        parent: sub && parent ? parent.name : null,
        kind: kindOf(name) || (sub && parent ? parent.kind : null) || "other",
      };
      if (!sub) parent = ev;
      events.push(ev);
    });
    return events;
  }

  function buildCalendar(table) {
    const events = readEvents(table);
    if (!events.length) return;

    // date key -> [{ ev, multi }]
    const byDay = new Map();
    let min = null;
    let max = null;
    for (const ev of events) {
      for (const r of ev.ranges) {
        const multi = r.end - r.start > 0;
        for (let t = r.start.getTime(), n = 0; t <= r.end.getTime() && n < 400; t += DAY_MS, n++) {
          const d = new Date(t);
          const key = ymd(d);
          if (!byDay.has(key)) byDay.set(key, []);
          byDay.get(key).push({ ev, multi });
        }
        if (!min || r.start < min) min = r.start;
        if (!max || r.end > max) max = r.end;
      }
    }
    // Single-day items first, so short deadlines aren't buried under week-long ranges.
    byDay.forEach((list) => list.sort((a, b) => a.multi - b.multi));

    const today = startOfDay(new Date());
    const minMonth = new Date(min.getFullYear(), min.getMonth(), 1);
    const maxMonth = new Date(max.getFullYear(), max.getMonth(), 1);
    let month = new Date(today.getFullYear(), today.getMonth(), 1);
    if (month < minMonth) month = minMonth;
    if (month > maxMonth) month = maxMonth;
    let selected = today.getMonth() === month.getMonth() && today.getFullYear() === month.getFullYear()
      ? today
      : firstEventDay(month) || month;

    function firstEventDay(m) {
      const days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
      for (let i = 1; i <= days; i++) {
        const d = new Date(m.getFullYear(), m.getMonth(), i);
        if (byDay.has(ymd(d))) return d;
      }
      return null;
    }

    const cal = document.createElement("section");
    cal.className = "crsx-cal";
    cal.setAttribute("aria-label", "Academic events calendar");
    cal.innerHTML = `
      <div class="crsx-cal-bar">
        <div class="crsx-cal-nav">
          <button type="button" class="crsx-cal-btn crsx-cal-prev" aria-label="Previous month">\u2039</button>
          <b class="crsx-cal-title" aria-live="polite"></b>
          <button type="button" class="crsx-cal-btn crsx-cal-next" aria-label="Next month">\u203a</button>
          <button type="button" class="crsx-cal-btn crsx-cal-today">Today</button>
        </div>
        <div class="crsx-cal-views" role="group" aria-label="View">
          <button type="button" class="crsx-cal-view" data-view="calendar">Calendar</button>
          <button type="button" class="crsx-cal-view" data-view="list">List</button>
        </div>
      </div>
      <div class="crsx-cal-body">
        <div class="crsx-cal-grid"></div>
        <div class="crsx-cal-legend">${KINDS.map(([k, label]) => `<span><i class="crsx-dot k-${k}"></i>${label}</span>`).join("")}</div>
        <div class="crsx-cal-detail" aria-live="polite"></div>
      </div>`;

    const grid = cal.querySelector(".crsx-cal-grid");
    const title = cal.querySelector(".crsx-cal-title");
    const detail = cal.querySelector(".crsx-cal-detail");
    const prev = cal.querySelector(".crsx-cal-prev");
    const next = cal.querySelector(".crsx-cal-next");

    const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
    const shortName = (ev) => (ev.parent ? ev.name : ev.name.replace(/,?\s*AY\s*\d{4}\s*-\s*\d{4}/i, ""));
    const fullName = (ev) => (ev.parent ? `${ev.parent} \u00b7 ${ev.name}` : ev.name);

    const MAX_LANES = 3; // bars per week row before "+N more"
    const dayDiff = (a, b) => Math.round((b - a) / DAY_MS);

    // Cut each event range into one bar per week it touches, then stack the bars in lanes
    // (longest first) so they don't overlap.
    function weekBars(wStart) {
      const wEnd = new Date(wStart.getFullYear(), wStart.getMonth(), wStart.getDate() + 6);
      const segs = [];
      events.forEach((ev, order) => ev.ranges.forEach((r) => {
        if (r.end < wStart || r.start > wEnd) return;
        const s = r.start < wStart ? wStart : r.start;
        const e = r.end > wEnd ? wEnd : r.end;
        segs.push({
          ev, order,
          col: dayDiff(wStart, s),
          len: dayDiff(s, e) + 1,
          contL: r.start < wStart,
          contR: r.end > wEnd,
          past: r.end < today,
        });
      }));
      segs.sort((a, b) => a.col - b.col || b.len - a.len || a.order - b.order);

      const lanes = [];
      const placed = [];
      const hidden = [0, 0, 0, 0, 0, 0, 0];
      for (const sg of segs) {
        const cols = [...Array(sg.len).keys()].map((i) => sg.col + i);
        let lane = 0;
        while (lanes[lane] && cols.some((c) => lanes[lane][c])) lane++;
        if (lane >= MAX_LANES) { cols.forEach((c) => hidden[c]++); continue; }
        lanes[lane] = lanes[lane] || Array(7).fill(false);
        cols.forEach((c) => { lanes[lane][c] = true; });
        placed.push({ ...sg, lane });
      }
      return { placed, hidden };
    }

    function renderGrid() {
      title.textContent = `${MONTH_NAMES[month.getMonth()]} ${month.getFullYear()}`;
      prev.disabled = month <= minMonth;
      next.disabled = month >= maxMonth;

      const first = new Date(month.getFullYear(), month.getMonth(), 1);
      const gridStart = new Date(first.getFullYear(), first.getMonth(), 1 - first.getDay()); // weeks start on Sunday
      const weeks = Math.ceil((first.getDay() + new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()) / 7);

      let html = `<div class="crsx-cal-head">${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
        .map((d) => `<div class="crsx-cal-wd">${d}</div>`).join("")}</div>`;

      for (let w = 0; w < weeks; w++) {
        const wStart = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + w * 7);
        let days = "";
        for (let i = 0; i < 7; i++) {
          const d = new Date(wStart.getFullYear(), wStart.getMonth(), wStart.getDate() + i);
          const key = ymd(d);
          const count = (byDay.get(key) || []).length;
          const cls = ["crsx-cal-day"];
          if (d.getMonth() !== month.getMonth()) cls.push("out");
          if (key === ymd(today)) cls.push("today");
          if (key === ymd(selected)) cls.push("sel");
          const label = `${d.toDateString()}${count ? `, ${count} event${count > 1 ? "s" : ""}` : ""}`;
          days += `<button type="button" class="${cls.join(" ")}" data-date="${key}" aria-label="${esc(label)}"><span class="crsx-cal-num">${d.getDate()}</span></button>`;
        }

        const { placed, hidden } = weekBars(wStart);
        const bars = placed.map((b) => {
          const cls = ["crsx-bar", `k-${b.ev.kind}`];
          if (b.contL) cls.push("cont-l");
          if (b.contR) cls.push("cont-r");
          if (b.past) cls.push("past");
          return `<span class="${cls.join(" ")}" style="grid-column:${b.col + 1} / span ${b.len};grid-row:${b.lane + 2}" title="${esc(fullName(b.ev))}">${esc(shortName(b.ev))}</span>`;
        }).join("") + hidden.map((n, c) => (n
          ? `<span class="crsx-more" style="grid-column:${c + 1};grid-row:${MAX_LANES + 2}">+${n} more</span>`
          : "")).join("");

        html += `<div class="crsx-wk"><div class="crsx-wk-days">${days}</div><div class="crsx-wk-bars" aria-hidden="true">${bars}</div></div>`;
      }
      grid.innerHTML = html;
    }

    function renderDetail() {
      const items = byDay.get(ymd(selected)) || [];
      const heading = selected.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
      let body;
      if (items.length) {
        body = `<ul>${items.map(({ ev }) => `
          <li><i class="crsx-dot k-${ev.kind}"></i>
            <div>${ev.parent ? `<small>${esc(ev.parent)}</small>` : ""}<b>${esc(ev.name)}</b><span>${esc(ev.when)}</span></div>
          </li>`).join("")}</ul>`;
      } else {
        const upcoming = events
          .map((ev) => ({ ev, start: ev.ranges.find((r) => r.end >= selected)?.start }))
          .filter((x) => x.start)
          .sort((a, b) => a.start - b.start)[0];
        body = `<p class="crsx-cal-empty">No events on this day.${upcoming
          ? ` Next: <b>${esc(fullName(upcoming.ev))}</b> (${esc(upcoming.ev.when)}).` : ""}</p>`;
      }
      detail.innerHTML = `<h3>${esc(heading)}</h3>${body}`;
    }

    function render() { renderGrid(); renderDetail(); }

    function goMonth(delta) {
      month = new Date(month.getFullYear(), month.getMonth() + delta, 1);
      selected = firstEventDay(month) || month;
      render();
    }

    prev.addEventListener("click", () => goMonth(-1));
    next.addEventListener("click", () => goMonth(1));
    cal.querySelector(".crsx-cal-today").addEventListener("click", () => {
      month = new Date(today.getFullYear(), today.getMonth(), 1);
      if (month < minMonth) month = minMonth;
      if (month > maxMonth) month = maxMonth;
      selected = month.getMonth() === today.getMonth() && month.getFullYear() === today.getFullYear() ? today : firstEventDay(month) || month;
      render();
    });
    grid.addEventListener("click", (e) => {
      const btn = e.target.closest(".crsx-cal-day");
      if (!btn) return;
      const [y, m, d] = btn.dataset.date.split("-").map(Number);
      selected = new Date(y, m - 1, d);
      if (selected.getMonth() !== month.getMonth()) {
        month = new Date(y, m - 1, 1);
        renderGrid();
      } else {
        grid.querySelector(".sel")?.classList.remove("sel");
        btn.classList.add("sel");
      }
      renderDetail();
    });
    cal.querySelector(".crsx-cal-views").addEventListener("click", (e) => {
      const v = e.target.closest("button")?.dataset.view;
      if (!v) return;
      settings.view = v;
      apply();
      chrome.storage.sync.set({ view: v });
    });

    render();
    table.parentNode.insertBefore(cal, table);
  }

  // Contact Us: rewrite the run-on sentence as labelled lines. The original text is wrapped
  // (not deleted) and hidden only while the new look is on.
  function reformatContact() {
    const box = document.querySelector(".right-box .crsistext") || document.body;
    const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    let start = null;
    while (walker.nextNode()) {
      if (/For any CRSIS related concerns/i.test(walker.currentNode.nodeValue)) { start = walker.currentNode; break; }
    }
    if (!start) return;
    const nodes = [];
    let found = false;
    for (let n = start; n; n = n.nextSibling) {
      nodes.push(n);
      if (n.nodeType === 1 && /Villadolid/i.test(n.textContent)) { found = true; break; }
    }
    if (!found) return;

    const emailEl = nodes.find((n) => n.nodeType === 1 && /@/.test(n.textContent));
    const email = emailEl ? emailEl.textContent.trim() : "crs.upvisayas@up.edu.ph";
    const place = nodes[nodes.length - 1].textContent.trim().replace(/\.$/, "");

    const parent = start.parentNode;
    const orig = document.createElement("span");
    orig.className = "crsx-contact-orig";
    parent.insertBefore(orig, start);
    nodes.forEach((n) => orig.appendChild(n));

    const card = document.createElement("div");
    card.className = "crsx-contact";
    card.innerHTML = `
      <p>For any CRSIS related concerns and inquiries, please contact the administrator through:</p>
      <dl>
        <dt>Email:</dt><dd><a href="mailto:${escHtml(email)}">${escHtml(email)}</a></dd>
        <dt>Tel. No.:</dt><dd>(033) 2242</dd>
      </dl>
      <p>You may also visit the CRSIS Office at:<br><b>${escHtml(place)}</b></p>`;
    parent.insertBefore(card, orig);
  }

  // Quick Links as a 2-column grid of icon tiles. The original links are wrapped (not deleted)
  // and hidden only while the new look is on. Hover a tile for the full description.
  const ICONS = {
    bank: '<path d="M3 21h18M5 21V10m4 11V10m6 11V10m4 11V10M2 10l10-6 10 6z"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    facebook: '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>',
    cap: '<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  };
  const svg = (name) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
  // [match on the link's text, short label, icon]; order here is the tile order.
  const QUICK_LINKS = [
    [/^OUR Website$/i, "Registrar site", "bank"],
    [/^Academic Calendar$/i, "Academic calendar", "calendar"],
    [/^OADRTS$/i, "Request documents", "file"],
    [/^Downloadable Forms$/i, "Forms", "download"],
    [/^OUR Facebook Page$/i, "Registrar FB", "facebook"],
    [/^CRSIS Facebook Page$/i, "CRS FB", "facebook"],
  ];

  function reformatQuickLinks() {
    const heading = [...document.querySelectorAll(".right-box h2")].find((h) => /QUICK LINKS/i.test(h.textContent));
    if (!heading) return;
    const parent = heading.parentNode;
    const anchors = [...parent.querySelectorAll(":scope > a")].filter((a) => heading.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING);
    if (!anchors.length) return;

    const links = anchors.map((a) => {
      const text = clean(a.textContent);
      let desc = "";
      for (let n = a.nextSibling; n && n.nodeType === 3; n = n.nextSibling) desc += n.nodeValue;
      return { href: a.href, text, desc: clean(desc) };
    });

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

    // Wrap everything from the first link to the end of the block.
    const orig = document.createElement("span");
    orig.className = "crsx-ql-orig";
    let start = anchors[0];
    // Take the <br> spacing just above the first link too.
    while (start.previousSibling && (start.previousSibling.nodeName === "BR" ||
      (start.previousSibling.nodeType === 3 && !start.previousSibling.nodeValue.trim()))) start = start.previousSibling;
    parent.insertBefore(orig, start);
    while (orig.nextSibling) orig.appendChild(orig.nextSibling);

    const grid = document.createElement("div");
    grid.className = "crsx-ql";
    grid.innerHTML = tiles.map((t) => `
      <a class="crsx-ql-tile" href="${escHtml(t.href)}" target="_blank" rel="noopener" title="${escHtml(t.desc || t.text)}">
        ${svg(t.icon)}<span>${escHtml(t.label)}</span>
      </a>`).join("");
    parent.insertBefore(grid, orig);

    // The privacy notice moves to the footer, next to the CRS "Privacy" link.
    const footerPrivacy = document.querySelector('a[href="privacy.jsp"]');
    if (privacy && footerPrivacy) {
      const extra = document.createElement("span");
      extra.className = "crsx-only";
      extra.innerHTML = ` &nbsp;|&nbsp; <a class="menubarseagreen" href="${escHtml(privacy.href)}" target="_blank" rel="noopener" title="${escHtml(privacy.desc)}">${escHtml(privacy.text)}</a>`;
      footerPrivacy.after(extra);
    }
  }

  // Sign in: one main Student button, with Faculty and Admin as small links underneath.
  // The original three buttons are hidden (not removed) while the new look is on.
  function reformatSignIn() {
    const panel = document.querySelector(".login-panel");
    if (!panel) return;
    const href = (cls) => panel.querySelector(`a.login-btn.${cls}`)?.getAttribute("href");
    const student = href("student");
    if (!student) return;
    const others = [["Faculty", href("faculty")], ["Admin", href("staff")]].filter(([, h]) => h);

    const card = document.createElement("div");
    card.className = "crsx-signin";
    card.innerHTML = `
      <h2 class="crsx-signin-title">Sign in to CRS</h2>
      <p class="crsx-signin-sub">Use your UP Mail account</p>
      <a class="crsx-signin-main" href="${escHtml(student)}">${svg("cap")}<span>Student login</span></a>
      ${others.length ? `<p class="crsx-signin-alt">${others
        .map(([label, h]) => `<a href="${escHtml(h)}">${label}</a>`)
        .join('<span aria-hidden="true">&middot;</span>')}</p>` : ""}`;
    panel.before(card);
  }

  // ---------- DOM enhancements (all reversible: they only add classes/elements) ----------
  function enhance() {
    if (!document.body || document.querySelector(".crsx-header")) return;

    // 1. Replace the 2006-era image banner with a clean header.
    const bannerRows = new Set();
    document.querySelectorAll('img[src*="crsh_"]').forEach((img) => {
      const tr = img.closest("tr");
      if (tr) bannerRows.add(tr);
    });
    bannerRows.forEach((tr) => tr.classList.add("crsx-hidden"));

    const header = document.createElement("header");
    header.className = "crsx-header";
    header.innerHTML = `
      <div class="crsx-header-inner">
        <div class="crsx-seal">UP</div>
        <div class="crsx-brand">
          <b>UP Visayas CRS</b>
          <span>Computerized Registration System</span>
        </div>
        <div class="crsx-spacer"></div>
        <button class="crsx-theme-btn" type="button" title="Toggle dark mode" aria-label="Toggle dark mode">\u263e</button>
      </div>`;
    header.querySelector(".crsx-theme-btn").addEventListener("click", () => {
      const next = resolvedTheme() === "dark" ? "light" : "dark";
      chrome.storage.sync.set({ theme: next });
    });
    document.body.prepend(header);

    // 2. Announcements: turn each bullet row into a card.
    document.querySelectorAll("table.announcement > tbody > tr").forEach((tr) => {
      const cells = tr.children;
      if (cells.length === 2 && cells[0].querySelector("i.fa-circle-dot, i[class*='fa-circle']")) {
        tr.classList.add("crsx-item");
      } else if (cells.length === 2 && !tr.textContent.trim()) {
        tr.classList.add("crsx-hidden"); // empty spacer rows
      }
    });

    // 3. Academic events: distinguish headline rows from indented sub-rows.
    document.querySelectorAll("table.events-table tbody tr").forEach((tr) => {
      const first = tr.cells[0];
      if (!first) return;
      if (/^[\s\u00a0]+/.test(first.textContent) && /\u00a0/.test(first.textContent.slice(0, 8))) {
        tr.classList.add("crsx-sub");
        // Hide (not delete) the &nbsp; indentation, so switching off restores the original look.
        const node = [...first.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim());
        const m = node && node.textContent.match(/^[\s\u00a0]+/);
        if (m) {
          const indent = document.createElement("span");
          indent.className = "crsx-indent";
          indent.textContent = m[0];
          node.textContent = node.textContent.slice(m[0].length);
          first.insertBefore(indent, node);
        }
      } else {
        tr.classList.add("crsx-main");
      }
    });

    // 4. Academic events calendar (sits above the table; the table stays for List view).
    const events = document.querySelector("table.events-table");
    if (events) {
      try { buildCalendar(events); } catch (err) { console.warn("UPV-CRS-Redesign: calendar skipped", err); }
    }

    // 5. Contact Us as labelled lines.
    try { reformatContact(); } catch (err) { console.warn("UPV-CRS-Redesign: contact skipped", err); }

    // 6. Quick Links as icon tiles.
    try { reformatQuickLinks(); } catch (err) { console.warn("UPV-CRS-Redesign: quick links skipped", err); }

    // 7. Sign-in card: Student first, Faculty / Admin as links.
    try { reformatSignIn(); } catch (err) { console.warn("UPV-CRS-Redesign: sign-in skipped", err); }

    // 8. Nicer tab title
    if (/^\s*UPV CRSIS\s*$/i.test(document.title)) originalTitle = document.title;

    apply();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", enhance);
  } else {
    enhance();
  }
})();
