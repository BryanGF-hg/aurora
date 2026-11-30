# Aurora — Browser Extension (Phase 6, stub)

A minimal Manifest V3 extension that captures the current tab into your
Aurora library. It is intentionally a **stub**: the full extension (its own
local store, offline queue, and background sync) depends on the self-hosted
sync server, which the project spec defers ("no conectes todavía el servidor
ni la IA"). Until then, capture works by handing the tab to the web app's
PWA **share-target** URL.

## How it works now

- Toolbar popup and a right-click "Save to Aurora" context menu.
- Both open the Aurora web app at `/?action=capture&title=…&url=…`, which
  pops the Quick Capture modal pre-filled and saves to IndexedDB.
- The app URL is configurable (popup → "change"); defaults to the Vite dev
  server at `http://localhost:5173`.

## Load it (unpacked)

1. Build/serve the web app (`pnpm --filter @aurora/web dev`).
2. Chrome → `chrome://extensions` → enable Developer mode → "Load unpacked"
   → select this `apps/extension` folder. (Firefox: `about:debugging` →
   "Load Temporary Add-on" → pick `manifest.json`.)

## When the sync server lands

Replace the share-target hand-off in `background.js` / `popup.js` with a
direct `POST` to the server's capture endpoint, and add an offline queue in
the service worker. The UI stays the same.
