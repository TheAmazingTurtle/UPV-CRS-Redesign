// Academic calendar: a mini month calendar card in the right column (between Sign in and Quick links)
// that opens a large calendar in a modal, with a Calendar / List switch (remembered in settings).
// The events come from the page's own Academic Events table (hidden by academic-events.js).
// The card replaces the Quick links "Calendar" tile; the modal links to the official calendar.
(() => {
  const C = globalThis.CRSX;
  if (!C) return;

  Object.assign(C.icons, {
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/>',
    expand: '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
    close: '<path d="M18 6 6 18M6 6l12 12"/>',
    left: '<path d="m15 18-6-6 6-6"/>',
    right: '<path d="m9 18 6-6-6-6"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    external: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  });

  const OFFICIAL = "https://our.upv.edu.ph/index.php/academics/academic-information/academic-calendar";
  const MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
  const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July",
    "August", "September", "October", "November", "December"];
  const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const KINDS = [["deadline", "Deadline"], ["reg", "Registration"], ["exam", "Exams"], ["other", "Other"]];
  const esc = C.escHtml;

  const ymd = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const sameMonth = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
  const monthOf = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
  const longDate = (d) => `${DAY_NAMES[d.getDay()]}, ${d.getDate()} ${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;

  function kindOf(text) {
    if (/deadline/i.test(text)) return "deadline";
    if (/exam/i.test(text)) return "exam";
    if (/registration/i.test(text)) return "reg";
    return null;
  }

  // The page leaves the year off its dates ("Mon, 10 Aug") except where they cross into the next one,
  // so use the academic year named in the table ("AY 2026-2027"): Aug-Dec fall in its first year,
  // Jan-Jul in the second. A year written on a date ("07 Jan 2027") wins.
  function academicStartYear(text) {
    const m = text.match(/AY\s*(\d{4})\s*-\s*\d{4}/i);
    if (m) return +m[1];
    const now = new Date();
    return now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1;
  }

  // "Tue, 01 Dec - Fri, 04 Dec; Mon, 07 Dec" -> [{start, end}, {start, end}]
  function parseRanges(text, ay) {
    const ranges = [];
    for (const seg of text.split(";")) {
      const dates = [];
      const re = /(\d{1,2})\s+([A-Za-z]{3})[a-z]*\.?(?:,?\s+(\d{4}))?/g;
      let m;
      while ((m = re.exec(seg))) {
        const mon = MONTHS[m[2].toLowerCase()];
        if (mon === undefined) continue;
        dates.push(new Date(m[3] ? +m[3] : mon >= 7 ? ay : ay + 1, mon, +m[1]));
      }
      if (!dates.length) continue;
      const start = dates[0];
      const end = dates[dates.length - 1] < start ? start : dates[dates.length - 1];
      ranges.push({ start, end });
    }
    return ranges;
  }

  // Rows whose name starts with &nbsp; indentation are sub-events of the row above them.
  function readEvents(table) {
    const ay = academicStartYear(table.textContent);
    const events = [];
    let parent = null;
    for (const tr of table.querySelectorAll("tbody tr")) {
      if (tr.cells.length < 2) continue;
      const raw = tr.cells[0].textContent;
      const name = C.clean(raw);
      const when = C.clean(tr.cells[1].textContent);
      const ranges = parseRanges(when, ay);
      if (!name || !ranges.length) continue;
      const isSub = /^[\s\u00a0]*\u00a0/.test(raw) && parent;
      const short = name.replace(/,?\s*AY\s*\d{4}\s*-\s*\d{4}/i, "");
      const ev = {
        name: short,
        when,
        ranges,
        start: ranges[0].start,
        end: ranges[ranges.length - 1].end,
        kind: kindOf(name) || (isSub ? parent.kind : null) || "other",
        parent: isSub ? parent : null,
        subs: [],
      };
      if (isSub) parent.subs.push(ev);
      else { parent = ev; events.push(ev); }
    }
    return events.sort((a, b) => a.start - b.start);
  }

  // A short label for calendar chips: "Registration - First Year" rather than the full row names.
  const chipName = (ev) => {
    const trim = (s) => s.replace(/\s+for\s+(?:the\s+)?(?:First|Second)\s+Semester|\s+for\s+Midyear/i, "");
    return ev.parent ? `${trim(ev.parent.name)} \u00b7 ${ev.name}` : trim(ev.name);
  };
  // "Mon, 10 Aug - Fri, 14 Aug" -> "10 Aug - 14 Aug"
  const shortWhen = (ev) => ev.when.replace(/\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)[a-z]*,?\s*/g, "").replace(/\s+-\s+/g, " \u2013 ");

  C.feature("calendar", () => {
    if (!C.side) return;
    const table = document.querySelector("table.events-table");
    const events = table ? readEvents(table) : [];
    if (!events.length) return; // no data: Quick links keeps its Calendar tile
    C.calendarShown = true;

    const official = C.rightOriginal().flatMap((b) => [...b.querySelectorAll("a")])
      .find((a) => /^Academic Calendar$/i.test(C.clean(a.textContent)))?.href || OFFICIAL;
    const ayMatch = table.textContent.match(/AY\s*\d{4}\s*-\s*\d{4}/i);
    const ayLabel = ayMatch ? ayMatch[0].replace(/\s+/g, " ").replace(/\s*-\s*/, "\u2013") : "";

    // Calendar items: an event with sub-events shows them in its place (they cover the same days).
    const leaves = events.flatMap((ev) => (ev.subs.length ? ev.subs : [ev]));
    const byDay = new Map();
    for (const ev of leaves) {
      for (const r of ev.ranges) {
        for (let d = r.start, n = 0; d <= r.end && n < 400; d = addDays(d, 1), n++) {
          const key = ymd(d);
          if (!byDay.has(key)) byDay.set(key, []);
          byDay.get(key).push(ev);
        }
      }
    }
    // Single-day items first, so deadlines aren't buried under week-long ranges.
    byDay.forEach((list) => list.sort((a, b) => (a.end - a.start) - (b.end - b.start)));
    const on = (d) => byDay.get(ymd(d)) || [];

    const today = startOfDay(new Date());
    const minMonth = monthOf(new Date(Math.min(events[0].start, today)));
    const maxMonth = monthOf(new Date(Math.max(...events.map((e) => +e.end), +today)));
    const clampMonth = (m) => (m < minMonth ? minMonth : m > maxMonth ? maxMonth : m);
    const status = (ev) => (ev.end < today ? "past" : ev.start <= today ? "now" : "soon");

    // ---------- Grid (shared by the mini card and the modal) ----------
    function weeksOf(month) {
      const first = monthOf(month);
      const gridStart = addDays(first, -first.getDay()); // weeks start on Sunday
      const count = Math.ceil((first.getDay() + new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()) / 7);
      return [...Array(count)].map((_, w) => [...Array(7)].map((__, i) => addDays(gridStart, w * 7 + i)));
    }
    const dayClasses = (d, month, selected) => [
      "crsx-cal-day",
      !sameMonth(d, month) && "is-out",
      +d === +today && "is-today",
      selected && +d === +selected && "is-selected",
      on(d).length && "has-events",
    ].filter(Boolean).join(" ");
    const dayLabel = (d) => {
      const n = on(d).length;
      return `${longDate(d)}${n ? `, ${n} event${n > 1 ? "s" : ""}` : ""}`;
    };
    const weekdayRow = (names) => `<div class="crsx-cal-weekdays" aria-hidden="true">${names.map((n) => `<span>${n}</span>`).join("")}</div>`;

    // ---------- Mini card ----------
    let miniMonth = clampMonth(monthOf(today));

    function upcoming() {
      const next = events.filter((ev) => ev.end >= today).slice(0, 2);
      if (!next.length) return `<p class="crsx-cal-none">No more events listed for ${esc(ayLabel || "this academic year")}.</p>`;
      return `<ul class="crsx-cal-next">${next.map((ev) => `
        <li class="k-${ev.kind}"><span class="crsx-cal-next-name">${esc(chipName(ev))}</span>
          <small>${status(ev) === "now" ? "<b>Now</b> \u00b7 " : ""}${esc(shortWhen(ev))}</small></li>`).join("")}</ul>`;
    }

    function renderMini() {
      const kinds = (d) => [...new Set(on(d).map((e) => e.kind))].slice(0, 3);
      mini.querySelector(".crsx-cal-title").textContent = `${MONTH_NAMES[miniMonth.getMonth()]} ${miniMonth.getFullYear()}`;
      mini.querySelector(".crsx-cal-prev").disabled = +miniMonth <= +minMonth;
      mini.querySelector(".crsx-cal-next-btn").disabled = +miniMonth >= +maxMonth;
      mini.querySelector(".crsx-cal-days").innerHTML = weeksOf(miniMonth).flat().map((d) => `
        <button type="button" class="${dayClasses(d, miniMonth)}" data-day="${+d}" aria-label="${esc(dayLabel(d))}" ${sameMonth(d, miniMonth) ? "" : 'tabindex="-1"'}>
          <span>${d.getDate()}</span><i>${kinds(d).map((k) => `<b class="k-${k}"></b>`).join("")}</i>
        </button>`).join("");
    }

    C.addCard(`
      <section class="crsx-card crsx-cal-card">
        <h2 class="crsx-card-title">${C.svg("calendar")}<span>Academic calendar</span></h2>
        <button type="button" class="crsx-cal-expand" aria-label="Open the full academic calendar" title="Open the full calendar">${C.svg("expand", 16)}</button>
        <div class="crsx-cal-mini">
          <div class="crsx-cal-nav">
            <button type="button" class="crsx-cal-icon crsx-cal-prev" aria-label="Previous month">${C.svg("left", 16)}</button>
            <strong class="crsx-cal-title" aria-live="polite"></strong>
            <button type="button" class="crsx-cal-icon crsx-cal-next-btn" aria-label="Next month">${C.svg("right", 16)}</button>
          </div>
          ${weekdayRow(["S", "M", "T", "W", "T", "F", "S"])}
          <div class="crsx-cal-days"></div>
        </div>
        <div class="crsx-cal-upcoming"><h3>Up next</h3>${upcoming()}</div>
      </section>`);
    const mini = C.side.lastElementChild;
    renderMini();

    mini.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.classList.contains("crsx-cal-prev")) { miniMonth = clampMonth(new Date(miniMonth.getFullYear(), miniMonth.getMonth() - 1, 1)); renderMini(); }
      else if (b.classList.contains("crsx-cal-next-btn")) { miniMonth = clampMonth(new Date(miniMonth.getFullYear(), miniMonth.getMonth() + 1, 1)); renderMini(); }
      else if (b.dataset.day) openModal(new Date(+b.dataset.day), "calendar");
      else if (b.classList.contains("crsx-cal-expand")) openModal(null);
    });

    // ---------- Modal ----------
    let view = "calendar";
    chrome.storage.sync.get({ calendarView: "calendar" }, (s) => { view = s.calendarView === "list" ? "list" : "calendar"; });
    let month = monthOf(today);
    let selected = today;

    const dialog = document.createElement("dialog");
    dialog.className = "crsx-cal-modal";
    dialog.setAttribute("aria-labelledby", "crsx-cal-modal-title");
    dialog.innerHTML = `
      <div class="crsx-cal-modal-in">
        <header class="crsx-cal-modal-head">
          <div class="crsx-cal-modal-heading">${C.svg("calendar", 20)}
            <div><h2 id="crsx-cal-modal-title">Academic calendar</h2>${ayLabel ? `<p>${esc(ayLabel)}</p>` : ""}</div>
          </div>
          <div class="crsx-cal-views" role="radiogroup" aria-label="View">
            <button type="button" role="radio" data-view="calendar">${C.svg("grid", 15)}<span>Calendar</span></button>
            <button type="button" role="radio" data-view="list">${C.svg("list", 15)}<span>List</span></button>
          </div>
          <button type="button" class="crsx-cal-icon crsx-cal-close" aria-label="Close">${C.svg("close", 18)}</button>
        </header>
        <div class="crsx-cal-modal-body">
          <section class="crsx-cal-big" data-pane="calendar">
            <div class="crsx-cal-big-main">
              <div class="crsx-cal-nav">
                <button type="button" class="crsx-cal-icon crsx-cal-prev" aria-label="Previous month">${C.svg("left", 18)}</button>
                <strong class="crsx-cal-title" aria-live="polite"></strong>
                <button type="button" class="crsx-cal-icon crsx-cal-next-btn" aria-label="Next month">${C.svg("right", 18)}</button>
                <button type="button" class="crsx-cal-today">Today</button>
              </div>
              ${weekdayRow(["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"])}
              <div class="crsx-cal-days"></div>
              <div class="crsx-cal-legend">${KINDS.map(([k, label]) => `<span class="k-${k}"><b></b>${label}</span>`).join("")}</div>
            </div>
            <aside class="crsx-cal-panel" aria-live="polite"></aside>
          </section>
          <section class="crsx-cal-list" data-pane="list"></section>
        </div>
        <footer class="crsx-cal-modal-foot">
          <span>Dates from the CRS Academic Events table.</span>
          <a href="${esc(official)}" target="_blank" rel="noopener">${C.svg("external", 14)}<span>Official academic calendar</span></a>
        </footer>
      </div>`;
    document.body.append(dialog);
    const big = dialog.querySelector(".crsx-cal-big");
    const panel = dialog.querySelector(".crsx-cal-panel");
    const listPane = dialog.querySelector(".crsx-cal-list");

    const eventItem = (ev, withParent) => `
      <li class="k-${ev.kind} is-${status(ev)}">
        <span class="crsx-cal-ev-name">${esc(ev.name)}${withParent && ev.parent ? `<small>${esc(ev.parent.name)}</small>` : ""}</span>
        <span class="crsx-cal-ev-when">${esc(shortWhen(ev))}</span>
      </li>`;

    function renderBig() {
      big.querySelector(".crsx-cal-title").textContent = `${MONTH_NAMES[month.getMonth()]} ${month.getFullYear()}`;
      big.querySelector(".crsx-cal-prev").disabled = +month <= +minMonth;
      big.querySelector(".crsx-cal-next-btn").disabled = +month >= +maxMonth;
      big.querySelector(".crsx-cal-days").innerHTML = weeksOf(month).flat().map((d) => {
        const list = on(d);
        // One chip per event: sub-events on the same day share their parent's chip.
        const chips = new Map();
        for (const ev of list) {
          const top = ev.parent || ev;
          if (!chips.has(top)) chips.set(top, []);
          if (ev.parent) chips.get(top).push(ev.name);
        }
        const chipTitle = (top, subs) => `${top.name}${subs.length ? `: ${subs.join(", ")}` : ""}`;
        return `
        <button type="button" class="${dayClasses(d, month, selected)}" data-day="${+d}" aria-label="${esc(dayLabel(d))}" aria-pressed="${+d === +selected}">
          <span class="crsx-cal-num">${d.getDate()}</span>
          ${[...chips].slice(0, 3).map(([top, subs]) => `<span class="crsx-cal-chip k-${top.kind}" title="${esc(chipTitle(top, subs))}">${esc(chipName(top))}</span>`).join("")}
          ${chips.size > 3 ? `<span class="crsx-cal-more">+${chips.size - 3} more</span>` : ""}
          <i>${[...new Set(list.map((e) => e.kind))].slice(0, 3).map((k) => `<b class="k-${k}"></b>`).join("")}</i>
        </button>`;
      }).join("");
      const list = on(selected);
      panel.innerHTML = `<h3>${esc(longDate(selected))}</h3>${list.length
        ? `<ul class="crsx-cal-evs">${list.map((ev) => eventItem(ev, true)).join("")}</ul>`
        : '<p class="crsx-cal-none">No events on this day.</p>'}`;
    }

    function renderList() {
      const groups = new Map();
      for (const ev of events) {
        const key = `${MONTH_NAMES[ev.start.getMonth()]} ${ev.start.getFullYear()}`;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(ev);
      }
      const next = events.find((ev) => ev.end >= today);
      listPane.innerHTML = [...groups].map(([label, evs]) => `
        <div class="crsx-cal-group"><h3>${esc(label)}</h3><ul class="crsx-cal-evs">${evs.map((ev) => `
          <li class="k-${ev.kind} is-${status(ev)}${ev === next ? " is-next" : ""}">
            <span class="crsx-cal-ev-name">${esc(ev.name)}${status(ev) === "now" ? '<em>Now</em>' : ev === next ? "<em>Next</em>" : ""}</span>
            <span class="crsx-cal-ev-when">${esc(shortWhen(ev))}</span>
            ${ev.subs.length ? `<ul class="crsx-cal-subs">${ev.subs.map((s) => eventItem(s)).join("")}</ul>` : ""}
          </li>`).join("")}</ul></div>`).join("");
    }

    function setView(v, save) {
      view = v;
      dialog.dataset.view = v;
      dialog.querySelectorAll("[data-view]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.view === v)));
      if (save) chrome.storage.sync.set({ calendarView: v });
      if (v === "list") {
        renderList();
        // Start at the first event that isn't over yet (just under the sticky month heading).
        const first = listPane.querySelector(":scope > .crsx-cal-group > ul > li:is(.is-now, .is-soon)");
        listPane.scrollTop = 0;
        if (first) {
          const heading = first.closest(".crsx-cal-group").querySelector("h3").offsetHeight;
          listPane.scrollTop = first.getBoundingClientRect().top - listPane.getBoundingClientRect().top - heading - 8;
        }
      } else {
        renderBig();
      }
    }

    function openModal(day, forceView) {
      if (day) { selected = startOfDay(day); month = monthOf(selected); }
      else { selected = today; month = clampMonth(monthOf(today)); }
      C.root.classList.add("crsx-modal-open");
      dialog.showModal(); // first, so the list view can measure where to scroll
      setView(forceView || view);
      (dialog.querySelector(`.crsx-cal-days .is-selected`) || dialog.querySelector(".crsx-cal-close")).focus();
    }

    dialog.addEventListener("close", () => C.root.classList.remove("crsx-modal-open"));
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog) return dialog.close(); // a click on the backdrop
      const b = e.target.closest("button");
      if (!b) return;
      if (b.classList.contains("crsx-cal-close")) dialog.close();
      else if (b.dataset.view) setView(b.dataset.view, true);
      else if (b.classList.contains("crsx-cal-prev")) { month = clampMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1)); renderBig(); }
      else if (b.classList.contains("crsx-cal-next-btn")) { month = clampMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1)); renderBig(); }
      else if (b.classList.contains("crsx-cal-today")) { selected = today; month = clampMonth(monthOf(today)); renderBig(); }
      else if (b.dataset.day) {
        selected = new Date(+b.dataset.day);
        if (!sameMonth(selected, month)) month = monthOf(selected);
        renderBig();
        dialog.querySelector(".crsx-cal-days .is-selected")?.focus();
      }
    });
    // Arrow keys move the selected day in the big calendar.
    big.querySelector(".crsx-cal-days").addEventListener("keydown", (e) => {
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
      if (!step) return;
      e.preventDefault();
      const d = addDays(selected, step);
      if (monthOf(d) < minMonth || monthOf(d) > maxMonth) return;
      selected = d;
      month = monthOf(d);
      renderBig();
      dialog.querySelector(".crsx-cal-days .is-selected")?.focus();
    });
    // Switching the new look off closes the modal along with everything else.
    C.onApply(() => { if (!C.settings.enabled && dialog.open) dialog.close(); });
  });
})();
