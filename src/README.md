# Drawingram source

Color nonogram for iPad, served by GitHub Pages from the repo root. Everything in the root (`index.html`, `sw.js`, `version.json`) is **generated** — never edit it by hand; edit here and rebuild.

## Build
```
cd src && node build.js
```
Writes `../index.html`, `../sw.js`, `../version.json`. `manifest.webmanifest` and the icons in the root are static.

## Files
- `game3.tpl.html` — the whole app (UI, rendering, input, menus). Placeholders `/*CORE*/ /*PACKS*/ /*PAINTINGS*/ /*FRESCOES*/ /*VER*/ /*CHANGELOG*/ /*SW*/ <!--PWA-->` are filled by `build.js`.
- `core.js` — puzzle engine (UMD, also usable from Node): clues (`makeClues`, `cluesWithHidden`), line-logic solver (`solve`; `{full: true}` = whole-line logic, the default `{}` = colour by colour, which the generators use and is stricter), grid generator (`make`, `harden`, `addMystery`), picture repair (`repairPicture`, `compactColors`), RNG `mulberry32`.
- `changelog.json` — newest first; `[0].v` is the version shown in the app. **Add an entry for every release.**
- `sw.tpl.js` — service worker template (cache name is set per build). Pages are network-first, other assets cache-first, `version.json` never cached.
- Content (all ≤ 6 colors per grid, every grid uniquely solvable by line logic):
  - `packs4.json` ← `packs4.js` (logic grid packs, 10×15 to 25×35). **Do not re-run `packs4.js`**: hardening is time-budgeted, so it would produce different grids and break saves. Add packs with `packs5.js`, which only appends packs whose key is not in the file yet.
  - `paintings.json` ← `sprites.js` + `pics.js`; `paintings_more.json` ← `sprites2.js` + `pics2.js`
  - `frescoes.json` ← `scenes.js` + `frescoes.js`; `frescoes_more.json` ← `scenes2.js` + `frescoes2.js` (pictures split into 10×15 tiles); `frescoes_wide.json` ← `scenes3.js` + `frescoes3.js` (100×60 pictures = 10×4 tiles, the original's fresco format; palette up to 10, each tile cut to 6). The three files are concatenated in that order, so fresco ids only stay valid if new files are added after the existing ones
  - Appending new items keeps saves valid. Reordering or editing existing items breaks saved progress for those ids (`p<i>`, `f<i>-<tile>`, `<packkey>-<j>`).
- `redepth.js` — recomputes the stored logic depth `r` of every grid with whole-line logic (`solve(cl, {full: true})`: each line is reasoned on with all its colours together, which is what a player does). Run it after adding content. It never changes a grid.
- `verify.js` — checks every shipped grid (size multiple of 5, ≤ 6 colors, unique line-logic solution, stored depth) and prints the depth spread per pack. `build.js` runs it and refuses to build on a failure.
- `test/e2e.js` — Playwright smoke test (set `PLAYWRIGHT` to the module path if not installed locally).

## Game rules implemented
Each line gives per color a count, circled = one contiguous block, plain = 2+ blocks; hidden clues show `?`. Clues hide once their count is placed (right or wrong); red slash = over count / color not in line; red `!` = block-shape rule broken. Clue area always reserves 6 color slots.

## Puzzle screen, measured from the original
All puzzle-screen sizes are in `--u` (1 u = 1 pt on a 1032-pt-wide iPad; `setUnit()` scales it down on smaller screens). Numbers come from a 60 fps recording of the original and are kept as tables in `game3.tpl.html`:
- Layout: top bar 108 u (lower 65 u darkened 10.5 %), toolbar buttons 85.5 u straddling the bar's bottom edge, bottom bar 145 u with 25.5 u of background under it, paint discs 115 u (pitch 166.7 u from the right), board margins 27.5 u above / 12.5 u below.
- Board: clue slot = 5/6 cell, clue area = slots + 0.184 cell, slots packed against the grid (`SLOT`, `PADK`). With the original's 4 slots this gives its exact 57 u cell; Drawingram always reserves 6 slots.
- Lines: dashes 0.10 cell thick, 5 per cell (0.147 on / 0.053 off, gaps on the crossings); every-5 lines 0.092 cell; outer frame 0.048 cell. Tiles are drawn over the lines.
- `TILE`: full-cell outline, 4 waves per side, same wave on opposite sides. Shading: black 0 → 7.5 % → 10 % top to bottom.
- Animations (per 60 fps frame): tile grow `GROW_MS` (0.5 → 1, quad ease-out, 10 frames) with `PAW_SZ` and 3 bubbles (`BUB_R`, `BUB_ENV`); erase fade `FADE_MS`; finished clue `VAN_SPIN` + `VAN_SHR`; clue pop-in `POPIN`; colour-select pulse `pulseScale` (1.31 peak at 4 frames, 12 total); bottom-bar wipe radius `WIPE_R`.

## Saves
localStorage per profile: `drawingram.profiles`, `drawingram.save.<profileId>` (`done`, `cur` = in-progress board strings, `opts`).
