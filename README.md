# UPV-CRS-Redesign

A browser extension that gives the CRS home page (https://crs.upv.edu.ph/) a cleaner, modern look:
the original UP banner, a simple announcement list, a one-button sign-in card, Quick Links tiles, an Academic Events calendar (with a List view), a clearer Contact Us card,
a tidy sign-in panel, light/dark themes, and a mobile-friendly layout.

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
- Under Academic Events, switch between **Calendar** and **List**. Multi-day events are drawn as bars across the days they cover.
  Click a day to see its events. On phones, the bars become thin coloured lines.
- The extension runs only on the CRS home page: `https://crs.upv.edu.ph/` and `https://crs.upv.edu.ph/index.jsp`.
  Login and inner pages (e.g. `/student/login.jsp`, `/student/studentMenu.jsp`, `/faculty/login.jsp`) and every other site are left alone.

## Files
- `content.css`: all styling, scoped under `html.crsx`, so switching it off restores the original page
- `content.js`: adds the dark-mode button, marks announcement rows and event sub-rows, builds the events calendar, handles theme
- `popup.html` / `popup.js`: on/off and theme settings

## Notes
- The calendar reads the dates from the Academic Events table. The page leaves out the year
  ("Mon, 10 Aug"), so it is taken from the "AY 2026-2027" in the event names:
  Aug–Dec fall in the first year, Jan–Jul in the second. A year written on a date (e.g. "07 Jan 2027") wins.
- If the CRS markup changes, check the selectors in `content.css` / `content.js`.
