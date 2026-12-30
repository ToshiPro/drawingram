# Drawingram (colour nonograms)

The first game of the collection. It lives in `src/game3.tpl.html`, which is also the shell of `index.html`: the other games are put into it by `build.js`. What the games share is in [other-games.md](other-games.md).

## Files

- `game3.tpl.html`: UI, rendering, input, menus of the nonograms, profiles, saves, settings, update check. `build.js` fills the placeholders: `/*CORE*/ /*PACKS*/ /*PAINTINGS*/ /*FRESCOES*/ /*EASY*/ /*LAB*/ /*FONTS*/ /*VER*/ /*CHANGELOG*/ /*SW*/ <!--PWA-->` for this game and `<!--SUITE--> /*SUITEJS*/ /*TUBECORE*/ /*TUBES*/ /*SUDOKU*/ /*MERGECORE*/ /*LUDOCORE*/` for the others.
- `core.js`: puzzle engine (UMD, also usable from Node). Clues (`makeClues`, `cluesWithHidden`), line-logic solver (`solve`; `{full: true}` = whole-line logic, the default `{}` = colour by colour, which the generators use and is stricter), grid generator (`make`, `harden`, `addMystery`), picture repair (`repairPicture`, `compactColors`), hints (`hint`), fair cross-checks (`fairCheck`, `solveFair`), RNG `mulberry32`.
- `verify.js`: checks every shipped grid (size a multiple of 5, 6 colours at most, 4 per fresco section, unique line-logic solution, stored depth, colours far enough apart) and prints the depth spread per pack. `build.js` runs it and refuses to build on a failure. Results are cached in `.verify-cache.json` (not in git): the first run takes about half a minute to a minute and a half, later ones a second.

## Content

All grids: 6 colours at most, fresco sections 4 at most, every one uniquely solvable by line logic (Expert packs: plus fair cross-checks). Today: 257 logic grids in 11 packs, 153 paintings, 246 easy paintings, 196 frescoes (3,280 sections).

**Appending keeps saves valid. Reordering or editing existing items breaks saved progress**, because ids are positions: `p<i>` paintings, `e<i>` easy paintings, `f<i>-<tile>` fresco sections, `<packkey>-<j>` logic grids.

| File | Made by | Holds |
|---|---|---|
| `packs4.json` | `packs4.js`, `packs5.js`, `packs6.js` | logic packs, 10×15 and 15×20 |
| `paintings.json` | `sprites.js` + `pics.js` | p0 to p19 |
| `paintings_more.json` | `sprites2.js` + `pics2.js` | p20 to p84 |
| `paintings_big.json` | `paintings5.js` | p85 to p125, 15×15 and 15×20 |
| `paintings_big2.json` | `paintings6.js` + `paintings6.txt` | p126 to p152, 15×15 and 15×20 |
| `frescoes.json` | `scenes.js` + `frescoes.js` | f0 to f4 |
| `frescoes_more.json` | `scenes2.js` + `frescoes2.js` | f5 to f20 |
| `frescoes_wide.json` | `scenes3.js` + `frescoes3.js` | f21 to f26, 100×60 = 10×4 sections, the original's fresco format, palette up to 10 |
| `frescoes_portrait.json` | `portraits.js` | f27 to f141, 30×45 = 3×3 sections |
| `frescoes_wide2.json` | `scenes4.js` | f142 to f181, 100×60 |
| `frescoes_portrait2.json` | `portraits2.js` | f182 to f195, 30×45 |
| `easy.json` | `easy.js` | e0 to e245 |
| `lab.json` | `lab.js` | the solver's own test set, not shipped |

Paintings and frescoes are concatenated in this order. New files go after the last one, in `build.js` and in `verify.js`.

### Scripts

- `packs4.js`: **do not run it again.** Hardening is time-budgeted, so it would produce different grids and break saves. `packs5.js` only appends packs whose key is not in the file yet.
- `packs6.js`: the **Expert** packs (`cross: 4` on the pack): line logic plus 1 to 3 fair cross-checks, late in the grid. Its header says how they are made (scanned cores, embedding, deepening). Append only; never run it again for an existing key.
- No grid larger than 15×20, see "Removed".
- `portraits.js`: 115 portraits, each a subject from a small drawing enlarged with Scale2x / Scale3x on a backdrop drawn at full size. `scenes4.js`: 40 classic frescoes composed from parts (sky, far layer, middle layer, ground, extras). `portraits2.js`: drawn at full size with a small drawing kit, one original full-frame picture each (ideas taken from the subjects of the original game's portrait frescoes, never its drawings, characters or logos); **this is the better way to add portraits**. The three scripts only write the drawings; `ONLY=<file> node frescoes4.js` turns them into puzzles.
- `frescoes4.js` **rebuilds every fresco** from its drawing (`orig`), since 0.10: each 10×15 section is cut to 4 colours at most (the least important colours fold into the closest kept one), repaired until whole-line logic solves it uniquely, then deepened by nudging cells on ragged borders. Straight edges (3+ cells upright, 6+ level), 1-cell lines and details of 5 cells or fewer are never touched. `--try N` writes one fresco to `/tmp` without saving. Running it again without `ONLY` changes grids, so it voids all fresco saves.
- `paintings4.js`: same steps on whole paintings (`paintings.json` and `paintings_more.json`), keeping their colours (up to 6: at 4 the small pictures lose their subject). Keeps `orig` and the full palette `pal0` so it can be repeated. Voids painting saves.
- `paintings5.js` (0.17): hand-drawn pictures as rows of characters, 15×15 and 15×20, 2 to 5 colours, big plain shapes, depth 2 to 9. Asked by the owner after 15×20 logic grids felt brutal: "make me a bunch of easier 15x20 so I can train on bigger grids", "make paintings not random things". Three drawings were dropped because line logic could not settle them without too many changes (Sun, Anchor, Pineapple): very symmetric pictures tend to fail.
- `paintings6.js` + `paintings6.txt` (0.38): the drawings are text, one line per row. What line logic needs from a drawing: single dots of a colour must form a full lattice (the same columns in every row that has them), twin details in mirrored places are ambiguous, and a rule of thumb is that eyes and nostrils share columns. Pictures that needed more than a handful of changed cells were dropped.
- `easy.js`: the **easy painting book** of beginner profiles: 246 pictures, 5×5, 5×10, 10×10 and 10×15, 2 to 4 colours. The 5×5 and 5×10 ones are drawn in the script; the 10×10 and 10×15 ones reuse the regular paintings' drawings (cropped / cut to 4 colours, repaired only). The one place where grids smaller than 10×15 are allowed.
- `paintings5.js`, `paintings6.js`, `portraits2.js` and `easy.js` write their file once and refuse to overwrite it.
- `lab.js` -> `lab.json`: 10 "Solver test" grids (ids `LAB-<j>`, append only): one solution, which whole-line logic cannot finish without cross-checks (`solve(cl, {full: true, cross: N})`: "if this cell had that colour…", refuted by line logic within N rounds). Since 0.10.1 a short cross-check counts as logic, after the owner solved LAB-0 and LAB-1 that way. Regular content still has to be solvable without any. Difficulty of a check is graded by `fairCheck` / `solveFair` (0.10.2): only checks on a line with two arrangements left count, sized in lines (two-way line + lines in between + the line that breaks). Calibration from the owner: 4 lines is fair (#1 to #3); a six-line check on a five-way line (#8) is too hard even when shown. `node lab.js` regrades, `--add N` searches new ones.
- `recolor.js`: keeps colours that share a grid apart (CIE76 distance in Lab of at least 20, target 22). `node recolor.js --fix` adjusts palettes only, never grids. **Run it on any new painting or fresco file**; `verify.js` refuses a build otherwise.
- `redepth.js`: recomputes the stored logic depth `r` of every grid with whole-line logic (each line is reasoned on with all its colours together, which is what a player does). Run it after adding content. It never changes a grid.

### Reference: the original's fresco sections

Read from screen recordings (never shipped): 3 frescoes of 10×4 sections and 29 of 3×3, 378 sections solved. Every section uses exactly 4 colours (one has 3) and is uniquely solvable by whole-line logic.

| Depth | median | mean | 3 or less | 10 or more | max |
|---|---|---|---|---|---|
| the original | 6 | 6.4 | 3 % | 7 % | 17 |
| ours in 0.10 (frescoes rebuilt) | 8 | 7.9 | 5 % | 32 % | |
| ours today, with the portraits of 0.12 | 7 | 7.1 | 12 % | 23 % | 28 |

## Rules of the game

Each line gives per colour a count, circled = one contiguous block, plain = 2+ blocks. Clues hide once their count is placed (right or wrong); red slash = over count / colour not in line; red `!` = block-shape rule broken. The clue area always reserves 6 colour slots.

Hidden clues (`?`) are still supported by the engine, but no shipped grid has any since 0.10.3: the owner finds them a different game, and `verify.js` rejects them.

## Puzzle screen, measured from the original

All puzzle-screen sizes are in `--u` (1 u = 1 pt on a 1032-pt-wide iPad; `setUnit()` scales it down on smaller screens). Numbers come from a 60 fps recording of the original and are kept as tables in `game3.tpl.html`:

- Layout: top bar 108 u (lower 65 u darkened 10.5 %), toolbar buttons 85.5 u straddling the bar's bottom edge, bottom bar 145 u with 25.5 u of background under it, paint discs 115 u (pitch 166.7 u from the right). Board margins of the original: 27.5 u above / 12.5 u below. Ours is 46 u above (`fit()`), so that the board starts under the toolbar buttons.
- Board: clue slot = 5/6 cell, clue area = slots + 0.184 cell, slots packed against the grid (`SLOT`, `PADK`). With the original's 4 slots this gives its exact 57 u cell; with our 6 slots a 10×15 grid has 52.4 u cells.
- Lines: dashes 0.10 cell thick, 5 per cell (0.147 on / 0.053 off, gaps on the crossings); every-5 lines 0.092 cell; outer frame 0.048 cell. Tiles are drawn over the lines.
- `TILE`: full-cell outline, 4 waves per side, same wave on opposite sides. Shading: black 0 → 7.5 % → 10 % top to bottom.
- Animations (per 60 fps frame): tile grow `GROW_MS` (0.5 → 1, quad ease-out, 10 frames) with `PAW_SZ` and 3 bubbles (`BUB_R`, `BUB_ENV`); erase fade `FADE_MS`; finished clue `VAN_SPIN` + `VAN_SHR`; clue pop-in `POPIN`; colour-select pulse `pulseScale` (1.31 peak at 4 frames, 12 total); bottom-bar wipe radius `WIPE_R`.
- Phone (0.14, tested at 440×956, iPhone 16 Pro Max): `setUnit()` scales against 700×1100 instead of 1032×1376 when the screen is narrower than 700 px; `MU()` does the same for gallery frames (500 instead of 1032); a block of `@media (max-width:620px)` rules tightens the selection pages.
- Frescoes are drawn from a bitmap of one pixel per cell (`fBmp`, `CHK`), never cell by cell.
- Cam (0.14), a chameleon, is drawn by `mascot()` in the corner above the row clues (where the original has its cat): body = colour of the brush in hand, one spot per colour of the grid (always in the grid's colours since 0.15) that lights up when that colour's count is on the board, a blink at the end of a stroke, a tongue at the win. Pixel map in `CAM`.

## Menus

- A wing of the home page opens its list on the first set with something left (`nextStrip`).
- Paintings: grouped by size, smallest first; inside a size sorted by depth and cut into Easy / Medium / Hard when it has 30 pictures or more, in sets of 12 at most (`paintSets()`). The easy book is grouped by number of colours. Sets are views; ids stay `p<index>`.
- Frescoes in three groups (`FGROUPS`, `fGroup`): Classic = 100×60 (10 × 4 sections), Portrait = 30×45 (3 × 3), Patchwork = the rest. Groups are views; ids stay `f<i>-<tile>`.
- Painting ids are the book letter + index: `p<i>` regular, `e<i>` easy (`BOOKS`, `paintPuzzle(i, bk)`).
- Back button at the lower right of every selection screen (`.rback`), as in the original.
- A started or solved grid opens the card (`pick()` → `openCont()`): continue / play again / erase. A fresco page has "Erase this fresco". Settings has a slide-to-confirm "erase all progress" (current profile).
- Pause opens on the second tap within 3 s; a tap outside the pause menu resumes. A finished grid shows one pictogram button. A finished fresco section cannot be reopened. A grid completed in hypothesis mode waits for approval.
- One font (Oswald) for clues, timer and plates.
- Version, "What's new" and "Check for update" live in Settings; only the new-version banner is on the games page and on Drawingram's home.

## Hint (0.15)

`HC.hint(cl, B)` in `core.js` returns the easiest next step from a board: one line colour by colour, then with one or two crossing lines, then one line with all colours, then more crossing lines, then a fair cross-check. The game side is `findHint()` / `hintText()` / `#hintBtn`: a wrong cell on the board is reported first; first tap = the line in yellow and the lines it is read with in blue, second tap = the cells; any change on the board ends the hint; off during a hypothesis. Hints used are kept in the save (`cur.h`), in the record of the best time (`done.h`) and in "Copy my solving times".

## Hypothesis: stacked guesses (0.16, 0.17.1)

Asked by the owner: he relies on stacked guesses for 15×20 and Expert grids, so the feature "needs to be polished", and the rejected cell must be findable "at a glance".

- `G.hyp = { steps: [{ base, undoLen, seq, n }, ...] }`, one entry per guess (`hypPush()`, `hypTop()`, `hypLv(i, v)` = which guess a cell belongs to). The ? button opens a card: add a guess on top, reject the last guess (`hypReject(steps.length - 1)`), reject all (`hypReject(0)`), approve all.
- Undo and the eraser only reach the cells of the current guess. With two or more guesses each tested cell carries the number of its guess and the ? button shows the count. The grid cannot finish before everything is approved, and nothing of a hypothesis is saved (the save holds the board before guess 1).
- The reject marker is the earliest tested cell still on the board (`seq` of the step), not the first cell ever touched. `G.hypMark` gets a short spotlight (the board dims around it), rings spreading from it and a beating tile for about two and a half seconds (`MARK_MS`); it then stays as a faded, struck-out tile ("this colour was wrong here") until the cell is painted or another guess starts. It is not saved.
- While guesses are open, the cell each guess started from is circled (`hypFirst(step, level)`), to tell the guess from the cells that followed from it.

## Saves

- localStorage: `drawingram.profiles`, `drawingram.save.<profileId>` (`done`, `cur` = in-progress board strings, `opts`, and `sort`, `sud`, `merge`, `ludo` for the other games).
- A profile has a level (`kind` in `drawingram.profiles`): `easy` shows only the easy painting book, `full` everything else. Default: a profile named Aurore is `easy`. Switched in the profile list, opened from Drawingram.
- Content that was rebuilt or removed is purged from saves once per profile, with a flag in `S.opts`: `c10` (0.10: paintings and fresco sections rebuilt), `m103` (mystery packs), `d11` (duotone pack), `l111` (solver test), `w121` (0.12.1: f142 to f181 redrawn), `g15`, `g151` (large packs).

## Removed at the owner's request, do not bring back

- Mystery packs (hidden clues, 0.10.3), the duotone pack (0.11), the font picker (0.10).
- The Solver test section (0.11.1): `build.js` ships an empty list; `lab.json` / `lab.js` remain as the solver's own test set and `verify.js` still checks them.
- Everything larger than 15×20. The 25×35 packs (`L-25s`, `L-25h`) and the 20×30 pack (`L-20h`) went in 0.15 ("20x25 may be enjoyable, anything bigger is removed"), the 20×25 pack (`L-20s`) in 0.15.1: "Too big to be enjoyable. Doable but not fun".
