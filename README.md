# UPV-CRS-Redesign

A browser extension that gives the CRS home page (https://crs.upv.edu.ph/) a cleaner, modern look:
the original UP banner, a simple announcement list, a right column of three cards (Sign in, Quick links, Need help?),
light/dark themes, and a mobile-friendly layout. The Academic Events table is hidden;
the Quick links "Calendar" tile opens the official academic calendar instead.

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
- The extension runs only on the CRS home page: `https://crs.upv.edu.ph/` and `https://crs.upv.edu.ph/index.jsp`.
  Login and inner pages (e.g. `/student/login.jsp`, `/student/studentMenu.jsp`, `/faculty/login.jsp`) and every other site are left alone.

## Files
- `content.css`: all styling, scoped under `html.crsx`, so switching it off restores the original page
- `content.js`: adds the dark-mode button, marks announcement rows, builds the right-column cards, hides Academic Events, handles theme
- `popup.html` / `popup.js`: on/off and theme settings

## Notes
- If the CRS markup changes, check the selectors in `content.css` / `content.js`.
