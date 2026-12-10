# SiteTrack Progress — Housing v2

Construction progress monitoring for **Android** phones: import house-model drawings (multi-sheet images or PDFs) and a BOQ once, stamp out your subdivision blocks and lots (including mirrored duplex/rowhouse pairs), tick structural elements and housing finishing/MEP trades on site, attach compressed/stamped site photos, and print PDF or CSV progress reports.

Runs entirely in the browser. No sign-in, no AI service, no server, and no monthly cost. Works offline after the first visit.

## Files

| File | What it is |
|---|---|
| `index.html`, `styles.css`, `app.js` | The app shell, styles, Housing v2 & Site Photo Attachments logic |
| `manifest.webmanifest`, `icons/` | Lets Android Chrome install it as an app ("Install app" / "Add to Home Screen"), with landscape rotation allowed |
| `sw.js` | Offline cache (`sitetrack-v6`), safe against GitHub Pages redirects/404s |
| `vendor/` | Local PDF reader (`pdf.js` 3.11.174) and Excel reader (`SheetJS` 0.18.5) |
| `fonts/` | Local Barlow Condensed, IBM Plex Sans, and IBM Plex Mono fonts |

## Put it on GitHub Pages (free, no watermark)

1. Create a **public** repository on GitHub (e.g. `sitetrack`).
2. Upload the contents of the `sitetrack-app` folder (`index.html`, `styles.css`, `app.js`, `sw.js`, `manifest.webmanifest`, `icons/`, `fonts/`, `vendor/`) to the root of the `main` branch.
3. Open **Settings → Pages** → Deploy from branch → `main` / `/ (root)` → **Save**.
4. Open the `https://<your-username>.github.io/<repo>/` URL in **Chrome on Android**, then tap **⋮ → Install app**.

## How to use it for a housing project

1. **Import → Drawing sheets:** Upload one or more sheets (Foundation Plan, 2F Framing & Slab, Roof Plan, etc.) as photos, images, or a multi-page PDF.
2. **Plan → Edit layout:** Mark footings, columns, tie beams, beams, slabs, and walls once on each sheet of the house model.
   - Magnifier circle shows above your finger while placing boxes, drawing beams/walls, moving, or resizing.
   - Beams and walls snap to footing/column centers and lock straight when nearly level.
   - Undo/redo for every edit, plus **More** tools (columns on every footing, resize all, renumber, hide types/labels).
3. **Import → Bill of Quantities:** Upload a 1-unit Excel or CSV BOQ. Lines match to structural parts and 9 housing trades (Roofing, Doors & Windows, Plumbing, Electrical, Ceiling, Tiling, Painting, Facade, Carport). Unmapped activities keep default weights so ticked work never drops to 0% inside a part, and the Report warns if any drawn part has no BOQ amount.
4. **Units → Add lots:** Stamp out lots in bulk by Block (with optional alternating **Mirrored** layout and End/Inner tags). Mirrored lots flip the plan and markers horizontally while keeping labels upright.
5. **Track, Photos & Report:** Tick activities on the **Plan** or **Checklist** tab (with 1-tap Undo and editable completion dates). Attach site photos via the camera icon on any lot, element activity, or trade (auto-compressed to ~150 KB JPEG with optional burned-in lot/activity/date stamp). View **All lots** or **Single lot** progress on **Report**, print/save as PDF with the photo grid, or copy/export text or CSV.

## Where data is kept & backups
All data stays on your phone in IndexedDB (drawings and site photos stored separately as blobs for fast saves, and pending changes flush automatically when switching apps). Export a light `.sitetrack.json` backup regularly via **Import → Export project file** (or **Export with photos** for a full archive) and save a copy to Google Drive.

## Updating the app
After changing files, bump `VERSION` in `sw.js` (for example `sitetrack-v7`) and upload again.
