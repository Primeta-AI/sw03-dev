# primeta SW24 DEV S03 interactive 3D viewer

Static site for the primeta SW24 DEV S03 evaluation board: an interactive Three.js 3D model, the verified **$544.14** JLCPCB 10-board order cost ledger, Country of Origin flags, Origin Map, Cost Heatmap, i-dot LED toggle, hollow stadium USB-C port, and verified US-sourced options for all 37 BOM lines (62 placements).

`index.html` is a self-contained offline copy of the viewer. Opening it needs no build step, bundler, or network.

## Open locally

From this directory:

```bash
python3 -m http.server 8080
```

Then visit [http://localhost:8080/](http://localhost:8080/). You can also open `index.html` directly in a browser (`file://`).

On desktop, drag to rotate, scroll to zoom, right-drag to pan, and click a part to inspect cost, origin, and the US-sourced option. On phones, the viewer uses a compact header, a full-height 3D board, and bottom tabs for **3D Board**, **Ledger**, and **Inspector**. Drag to rotate, pinch to zoom, and tap a part to inspect. Hash options such as `#tab=invoice`, `#view=top`, or `#select=U1` jump to a view.

## Deploy as a static site

Publish the repository root as-is on Cloudflare Pages, GitHub Pages, Vercel, or any static host. Set the publish directory to `/` (or the repo root). No install or build command is required; the host only needs to serve `index.html`.

## Source layout

| File | Role |
| --- | --- |
| `index.html` | Published single-file viewer (bundled Three.js, CSS, board textures, and dataset). |
| `s03_data.json` | Structured board, BOM, invoice, origin, and US-path dataset. |
| `viewer.js` | Editable viewer source. Imports Three.js, `s03_data.json`, and injects CSS via the `__CSS__` placeholder. |
| `viewer.css` | Editable viewer styles (layout, ledger, origin legend, US-option panel, responsive container queries). |
| `build_viewer.py` | Rebuilds a single-file HTML viewer from the sources above. |

### `s03_data.json`

Top-level keys:

- `title`, `sources` — dataset title and provenance notes.
- `board` — 34 × 40 × 1.6 mm outline, KiCad origin, and bare-board texture paths.
- `order_summary` — 10-board counts, parts totals, feeder fee, 1k JLCPCB / TI-direct per-board figures, and the $544.14 grand total.
- `subsystems` — six subsystem rollups (lines, placements, extended USD, share).
- `lines` — 37 BOM lines. Each line has designators, MPN/LCSC, order pricing, 1k pricing, Rev-2 verdict, `origin` (COO category, flags, wafer fab / OSAT, manufacturer, evidence), and `us_path` (status, US MPN, plant, fit, pricing note, TAA fallback, evidence).
- `placements` — 62 populated parts with KiCad `x_mm` / `y_mm` / `rot_deg`, side, footprint, and bounding box.
- `unpopulated` — header and DNP footprints drawn as holes only.
- `origin_summary` — verified COO counts and USD by category. Unverified COO is never guessed.
- `us_path_summary` — US sourcing readiness counts (`already_us`, `us_option_verified`, `us_wafer_only`, `us_gap`, `needs_research`).
- `invoice` — JLCPCB order `W2026122111179217`, paid 2026-12-20, grand total `$544.14` (`$54.414`/board), bar segments, and itemized sections (components, bare PCB, PCBA fees, coupons, shipping/tax/tariffs).

### `viewer.js`

`mountS03Viewer(container, options)` builds the UI in a shadow root: header metrics, 3D stage, Cost Heatmap / Origin Map / i-dot LED toggles, Every-Penny Ledger (parts list and full invoice), and the inspect panel. It reads `invoice`, `us_path_summary`, `lines`, `placements`, `unpopulated`, `origin_summary`, and `order_summary` from `s03_data.json`. Board face textures are referenced as `__top__` and `__bottom__` until the builder inlines them.

### `viewer.css`

Dark two-column layout: metrics header, WebGL stage, and the right-hand ledger. Includes heatmap legend, origin swatches, invoice receipt, US-option card, and container-query breakpoints that switch phones to a compact header, touch-friendly controls, and bottom-tab / peek-sheet navigation.

### Rebuilding `index.html`

`build_viewer.py` checks that the dataset still has 62 placements, 37 lines, and a $252.22 parts total, then bundles `viewer.js` with esbuild, inlines `viewer.css`, the IBM Plex fonts, and the top/bottom PNG textures, and writes `s03_viewer.html`. Copy that file to `index.html` to publish. The top texture is the component-side mask and silkscreen; the bottom texture is the underside.

A rebuild also needs files that are not in this repository: `vendor/three.core.js`, `vendor/three.module.js`, `vendor/OrbitControls.js`, `vendor/THREE-LICENSE.txt`, `textures/s03_bare_top.png`, `textures/s03_bare_bottom.png`, and esbuild at `/exec-daemon/node_modules/esbuild-wasm/bin/esbuild`. The committed `index.html` already contains the built viewer, so hosting does not need those extras.
