# UPV-CRS-Redesign

A browser extension that gives the CRS home page (https://crs.upv.edu.ph/) a cleaner, modern look:
the original UP banner, a notice that this is an unofficial redesign, three columns (a Forms card on the left, a simple announcement list in the middle, and Sign in, Academic calendar, Quick links and Need help? cards on the right),
light/dark themes, and a mobile-friendly layout. The Academic Events table is hidden;
its dates feed a mini calendar that opens a full calendar (Calendar or List view).

It only restyles the page in your own browser. It changes nothing on the server,
and it does not read, store, or send any data.

## Install (Chrome / Edge / Brave)
1. Unzip `upv-crs-redesign.zip`.
2. Go to `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and pick the unzipped `upv-crs-redesign` folder.
4. Open or reload https://crs.upv.edu.ph/.

## Install (Firefox)
1. Go to `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on** and pick `manifest.json`.
   (Temporary add-ons are removed when Firefox restarts.)

## Use
- Click the extension icon to switch the new look on/off and pick Auto / Light / Dark.
- The round ☾ / ☀ button in the bottom-right corner also toggles dark mode.
- Click the mini calendar (or its expand button) to open the full academic calendar. Switch between
  **Calendar** and **List**; your choice is remembered. Arrow keys move between days.
- The calendar reads the dates from the page's Academic Events table. The page leaves out the year
  ("Mon, 10 Aug"), so it is taken from the "AY 2026-2027" in the event names: Aug–Dec fall in the
  first year, Jan–Jul in the second. A year written on a date (e.g. "07 Jan 2027") wins.
- The extension runs only on the CRS home page: `https://crs.upv.edu.ph/` and `https://crs.upv.edu.ph/index.jsp`.
  Login and inner pages (e.g. `/student/login.jsp`, `/student/studentMenu.jsp`, `/faculty/login.jsp`) and every other site are left alone.

## Files
Each part of the page the extension changes has its own file(s) in `src/`. Parts it leaves alone have none.

| Part | Script | Styles |
|---|---|---|
| Core: page check, on/off + theme, shared helpers | `core.js` (loaded first) | `base.css`: colours, dark theme, fonts, three-column page layout |
| Header: original banner, dark-mode button, tab title | `header.js` | `header.css` |
| Disclaimer: "unofficial redesign" notice under the banner | `disclaimer.js` | `disclaimer.css` |
| Announcements | `announcements.js` | `announcements.css` |
| Academic Events (hidden) | `academic-events.js` | none |
| Academic calendar card + modal (Calendar / List), from the Academic Events table | `calendar.js` | `calendar.css` |
| Right column: card container, hides the original column; shared card look | `right-column.js` | `right-column.css` |
| Sign in card | `sign-in.js` | `sign-in.css` |
| Quick links card (+ UP Privacy Notice moved to the footer) | `quick-links.js` | `quick-links.css` |
| Forms card (left column): the registrar's downloadable forms in four tabs, with search | `forms.js` | `forms.css` |
| DPO/DPS seal moved from under the announcements to under the Forms card | `seal.js` | `seal.css` |
| Need help? card (contact) | `contact.js` | `contact.css` |
| Footer | none | `footer.css` |
| Runs every feature once the page loads | `run.js` (loaded last) | none |

The scripts share one object, `CRSX`, set up by `core.js`. Each feature file registers itself with
`CRSX.feature(name, fn)`, and `run.js` runs them in the order `manifest.json` lists them.
To add a feature, create its file(s) in `src/` and add them to `manifest.json` before `run.js`.
All styles are scoped under `html.crsx`, so switching the extension off restores the original page.

- `popup.html` / `popup.js`: on/off and theme settings
- `icons/`: extension icons. `icon.svg` is the source for the 32, 48 and 128px PNGs; `icon-16.svg` is a separate pixel-fitted drawing for 16px

## Notes
- If the CRS markup changes, check the selectors in the matching file in `src/`.
