# Drawingram source

Color nonogram for iPad, served by GitHub Pages from the repo root. Everything in the root (`index.html`, `sw.js`, `version.json`) is **generated** — never edit it by hand; edit here and rebuild.

## Build
```
cd src && node build.js
```
Writes `../index.html`, `../sw.js`, `../version.json`. `manifest.webmanifest` and the icons in the root are static.

## Files
- `game3.tpl.html` — the whole app (UI, rendering, input, menus). Placeholders `/*CORE*/ /*PACKS*/ /*PAINTINGS*/ /*FRESCOES*/ /*VER*/ /*CHANGELOG*/ /*SW*/ <!--PWA-->` are filled by `build.js`.
- `core.js` — puzzle engine (UMD, also usable from Node): clues (`makeClues`, `cluesWithHidden`), line-logic solver (`solve`), grid generator (`make`, `harden`, `addMystery`), picture repair (`repairPicture`, `compactColors`), RNG `mulberry32`.
- `changelog.json` — newest first; `[0].v` is the version shown in the app. **Add an entry for every release.**
- `sw.tpl.js` — service worker template (cache name is set per build). Pages are network-first, other assets cache-first, `version.json` never cached.
- Content (all ≤ 6 colors per grid, every grid uniquely solvable by line logic):
  - `packs4.json` ← `packs4.js` (logic grid packs, 10×15 to 25×35)
  - `paintings.json` ← `sprites.js` + `pics.js`; `paintings_more.json` ← `sprites2.js` + `pics2.js`
  - `frescoes.json` ← `scenes.js` + `frescoes.js`; `frescoes_more.json` ← `scenes2.js` + `frescoes2.js` (pictures split into 10×15 tiles)
  - Appending new items keeps saves valid. Reordering or editing existing items breaks saved progress for those ids (`p<i>`, `f<i>-<tile>`, `<packkey>-<j>`).
- `test/e2e.js` — Playwright smoke test (set `PLAYWRIGHT` to the module path if not installed locally).

## Game rules implemented
Each line gives per color a count, circled = one contiguous block, plain = 2+ blocks; hidden clues show `?`. Clues hide once their count is placed (right or wrong); red slash = over count / color not in line; red `!` = block-shape rule broken. Clue area always reserves 6 color slots.

## Saves
localStorage per profile: `drawingram.profiles`, `drawingram.save.<profileId>` (`done`, `cur` = in-progress board strings, `opts`).
