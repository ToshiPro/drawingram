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
- Content (all ≤ 6 colors per grid, fresco sections ≤ 4, every grid uniquely solvable by line logic):
  - `packs4.json` ← `packs4.js` (logic grid packs, 10×15 and 15×20; every larger pack was removed in 0.15 and 0.15.1, do not add grids larger than 15×20). **Do not re-run `packs4.js`**: hardening is time-budgeted, so it would produce different grids and break saves. Add packs with `packs5.js`, which only appends packs whose key is not in the file yet.
  - `paintings.json` ← `sprites.js` + `pics.js`; `paintings_more.json` ← `sprites2.js` + `pics2.js`
  - `frescoes.json` ← `scenes.js` + `frescoes.js`; `frescoes_more.json` ← `scenes2.js` + `frescoes2.js` (pictures split into 10×15 tiles); `frescoes_wide.json` ← `scenes3.js` + `frescoes3.js` (100×60 pictures = 10×4 tiles, the original's fresco format; palette up to 10, each tile cut to 6). The three files are concatenated in that order, so fresco ids only stay valid if new files are added after the existing ones
  - `frescoes_portrait.json` ← `portraits.js`: 115 portrait frescoes (30×45 = 3 × 3 sections), each a subject from a small drawing enlarged with Scale2x / Scale3x on a backdrop drawn at full size. `frescoes_wide2.json` ← `scenes4.js`: 40 classic frescoes (100×60) composed from parts (sky, far layer, middle layer, ground, extras). Both scripts only write the drawings; `ONLY=<file> node frescoes4.js` turns them into puzzles. `frescoes_portrait2.json` ← `portraits2.js`: portrait frescoes drawn at full size with a small drawing kit, one original full-frame picture each (ideas taken from the subjects of the original game's portrait frescoes, never its drawings, characters or logos); this is the better way to add portraits. Fresco files are concatenated in this order: frescoes, frescoes_more, frescoes_wide, frescoes_portrait, frescoes_wide2, frescoes_portrait2. New files go after these.
  - Appending new items keeps saves valid. Reordering or editing existing items breaks saved progress for those ids (`p<i>`, `f<i>-<tile>`, `<packkey>-<j>`).
- `frescoes4.js` — **rebuilds every fresco** from its drawing (`orig`), since 0.10: each 10×15 section is cut to 4 colours at most (the least important colours fold into the closest kept one), repaired until whole-line logic solves it uniquely, then deepened by nudging cells on ragged borders. Straight edges (3+ cells upright, 6+ level), 1-cell lines and details of 5 cells or fewer are never touched. `--try N` writes one fresco to `/tmp` without saving. Re-running it changes grids, so it voids fresco saves.
- `paintings4.js` — same steps on whole paintings, keeping their colours (up to 6: at 4 the small pictures lose their subject). Keeps `orig` and the full palette `pal0` so it can be repeated. Voids painting saves.
- `lab.js` → `lab.json` — the "Solver test" grids (ids `LAB-<j>`, append only): one solution, which whole-line logic cannot finish without cross-checks (`solve(cl, {full: true, cross: N})`: "if this cell had that colour…", refuted by line logic within N rounds). Since 0.10.1 a short cross-check counts as logic, after the owner solved LAB-0 and LAB-1 that way. Regular content still has to be solvable without any. Difficulty of a check is graded by `fairCheck` / `solveFair` in `core.js` (0.10.2): only checks on a line with two arrangements left count, sized in lines (two-way line + lines in between + the line that breaks). Calibration from the owner: 4 lines is fair (#1 to #3); a six-line check on a five-way line (#8) is too hard even when shown. `node lab.js` regrades, `--add N` searches new ones.
- `easy.js` → `easy.json` — the **easy painting book** of beginner profiles (ids `e<i>`, append only): 246 pictures, 5×5, 5×10, 10×10 and 10×15, 2 to 4 colours. The 5×5 and 5×10 ones are drawn in the script; the 10×10 and 10×15 ones reuse the regular paintings' drawings (cropped / cut to 4 colours, repaired only). The one place where grids smaller than 10×15 are allowed.
- `packs6.js` — the **Expert** logic packs (`cross: 4` on the pack): line logic plus 1 to 3 fair cross-checks, late in the grid. See its header for how they are made (scanned cores, embedding, deepening). Append only; never re-run for an existing key.
- `recolor.js` — keeps colours that share a grid apart (CIE76 distance in Lab of at least 20, target 22): `node recolor.js --fix` adjusts palettes only, never grids. **Run it on any new painting or fresco file**; `verify.js` refuses a build otherwise.
- `redepth.js` — recomputes the stored logic depth `r` of every grid with whole-line logic (`solve(cl, {full: true})`: each line is reasoned on with all its colours together, which is what a player does). Run it after adding content. It never changes a grid.
- `verify.js` — checks every shipped grid (size multiple of 5, ≤ 6 colors, unique line-logic solution, stored depth) and prints the depth spread per pack. `build.js` runs it and refuses to build on a failure.
- `test/e2e.js` — Playwright smoke test (set `PLAYWRIGHT` to the module path if not installed locally).

## Game rules implemented
Each line gives per color a count, circled = one contiguous block, plain = 2+ blocks; hidden clues show `?` (still supported by the engine, but no shipped grid has any since 0.10.3: the owner finds them a different game, and `verify.js` rejects them). Clues hide once their count is placed (right or wrong); red slash = over count / color not in line; red `!` = block-shape rule broken. Clue area always reserves 6 color slots.

## Puzzle screen, measured from the original
All puzzle-screen sizes are in `--u` (1 u = 1 pt on a 1032-pt-wide iPad; `setUnit()` scales it down on smaller screens). Numbers come from a 60 fps recording of the original and are kept as tables in `game3.tpl.html`:
- Layout: top bar 108 u (lower 65 u darkened 10.5 %), toolbar buttons 85.5 u straddling the bar's bottom edge, bottom bar 145 u with 25.5 u of background under it, paint discs 115 u (pitch 166.7 u from the right), board margins 27.5 u above / 12.5 u below.
- Board: clue slot = 5/6 cell, clue area = slots + 0.184 cell, slots packed against the grid (`SLOT`, `PADK`). With the original's 4 slots this gives its exact 57 u cell; Drawingram always reserves 6 slots.
- Lines: dashes 0.10 cell thick, 5 per cell (0.147 on / 0.053 off, gaps on the crossings); every-5 lines 0.092 cell; outer frame 0.048 cell. Tiles are drawn over the lines.
- `TILE`: full-cell outline, 4 waves per side, same wave on opposite sides. Shading: black 0 → 7.5 % → 10 % top to bottom.
- Animations (per 60 fps frame): tile grow `GROW_MS` (0.5 → 1, quad ease-out, 10 frames) with `PAW_SZ` and 3 bubbles (`BUB_R`, `BUB_ENV`); erase fade `FADE_MS`; finished clue `VAN_SPIN` + `VAN_SHR`; clue pop-in `POPIN`; colour-select pulse `pulseScale` (1.31 peak at 4 frames, 12 total); bottom-bar wipe radius `WIPE_R`.

## Saves
localStorage per profile: `drawingram.profiles`, `drawingram.save.<profileId>` (`done`, `cur` = in-progress board strings, `opts`).

## Reference: the original's fresco sections
Read from screen recordings (never shipped): 3 frescoes of 10×4 sections and 29 of 3×3, 378 sections solved. Every section uses exactly 4 colours (one has 3) and is uniquely solvable by whole-line logic. Depth: median 6, mean 6.4, 3% at 3 or less, 7% at 10 or more, max 17. Since 0.10 ours measure median 8, mean 7.9, 5% at 3 or less, 32% at 10 or more.

## Menus (0.10)
- Paintings: groups by size and difficulty (`paintSets()`: sorted by depth inside a size, cut into Easy / Medium / Hard when there are 36 or more, sets of 12 at most). Sets are views; ids stay `p<index>`.
- Back button at the lower right of every selection screen (`.rback`), as in the original.
- A started or solved grid opens the card (`pick()` → `openCont()`): continue / play again / erase. A fresco page has "Erase this fresco". Settings has a slide-to-confirm "erase all progress" (current profile).
- One font (Oswald) for clues, timer and plates; the picker was removed at the owner's request.
- 0.10 dropped saves of paintings and fresco sections once per profile (`S.opts.c10`), because those grids were rebuilt.

## Profiles, groups and other 0.11 rules
- A profile has a level (`kind` in `drawingram.profiles`): `easy` shows only the easy painting book, `full` everything else. Default: a profile named Aurore is `easy`. Switched in the profile list.
- Painting ids are the book letter + index: `p<i>` regular, `e<i>` easy (`BOOKS`, `paintPuzzle(i, bk)`).
- Frescoes are shown in three groups (`FGROUPS`, `fGroup`): Classic = 100×60 (10 × 4 sections), Portrait = 30×45 (3 × 3), Patchwork = the rest. Groups are views; ids stay `f<i>-<tile>`.
- Removed at the owner's request, do not bring back: mystery packs (hidden clues), the duotone pack, the font picker, the Solver test section (0.11.1: `build.js` ships an empty list; `lab.json` / `lab.js` remain as the solver's own test set and `verify.js` still checks them).
- Pause opens on the second tap within 3 s; a tap outside the pause menu resumes. A finished grid shows one pictogram button. A finished fresco section cannot be reopened. A grid completed in hypothesis mode waits for approval.

## 0.14: mascot and phone layout
- Cam, a chameleon, is drawn by `mascot()` in the corner above the row clues (where the original has its cat): body = colour of the brush in hand, one spot per colour of the grid that lights up when that colour's count is on the board, a blink at the end of a stroke, a tongue at the win. Pixel map in `CAM`.
- Phone layout (tested at 440×956, iPhone 16 Pro Max): `setUnit()` scales the puzzle screen against 700×1100 instead of 1032×1376 when the screen is narrower than 700 px; `MU()` does the same for gallery frames; a block of `@media (max-width:620px)` rules tightens the selection pages.
- Version, "What's new" and "Check for update" live in Settings; only the new-version banner stays on the home page.

## 0.15: hint, hypothesis marker, 25×35 removed
- Hint: `HC.hint(cl, B)` in `core.js` returns the easiest next step from a board (one line colour by colour, then with one or two crossing lines, then one line with all colours, then more crossing lines, then a fair cross-check). The game side is `findHint()` / `hintText()` / `#hintBtn`: a wrong cell on the board is reported first; first tap = the line in yellow and the lines it is read with in blue, second tap = the cells; any change on the board ends the hint; off during a hypothesis. Hints used are kept in the save (`cur.h`), in the record of the best time (`done.h`) and in "Copy my solving times".
- Hypothesis reject marker: the earliest tested cell still on the board (`G.hyp.seq`), not the first cell ever touched.
- The 25×35 packs (`L-25s`, `L-25h`) and the 20×30 pack (`L-20h`) are gone, at the owner's request ("20x25 may be enjoyable, anything bigger is removed"); their saves are purged once (`S.opts.g15`). Then 0.15.1 removed the 20×25 pack (`L-20s`, flag `S.opts.g151`): "Too big to be enjoyable. Doable but not fun". Largest logic grid: 15×20.
- Cam's spots always show the colours of the grid.

## 0.16: hypothesis with steps
- `G.hyp = { steps: [{ base, undoLen, seq, n }, ...] }`, one entry per guess (`hypPush()`, `hypTop()`, `hypLv(i, v)` = which guess a cell belongs to). The ? button opens a card: add a guess on top, reject the last guess (`hypReject(steps.length - 1)`), reject all (`hypReject(0)`), approve all. Asked by the owner so that being stuck on the Expert grids can be worked through by stacked guesses instead of a single one.
- Undo and the eraser only reach the cells of the current guess. With two or more guesses each tested cell carries the number of its guess and the ? button shows the count. The grid still cannot finish before everything is approved, and nothing of a hypothesis is saved (the save holds the board before guess 1).

## 0.17: paintings at 15×15 and easy 15×20
- `paintings5.js` → `paintings_big.json` (ids p85 and up, after `paintings.json` and `paintings_more.json`; APPEND ONLY, the script refuses to overwrite the file): hand-drawn pictures as rows of characters, 15×15 and 15×20, 2 to 5 colours, big plain shapes, depth 2 to 9. Asked by the owner after 15×20 logic grids felt brutal: "make me a bunch of easier 15x20 so I can train on bigger grids", "make paintings not random things".
- Paintings are grouped by size (smallest first), each size sorted by depth and cut into Easy / Medium / Hard when it has 30 pictures or more.
- Three drawings were dropped because line logic could not settle them without too many changes (Sun, Anchor, Pineapple): very symmetric pictures tend to fail.

## 0.17.1: guess feature polish
- Asked by the owner: he relies on stacked guesses for 15×20 grids, so the feature "needs to be polished", and the rejected cell must be findable "at a glance".
- Rejecting a guess: `G.hypMark` (first cell of the rejected guess) gets a short spotlight (the board dims around it), rings spreading from it and a beating tile for about two seconds; it then stays as a faded, struck-out tile ("this colour was wrong here") until the cell is painted or another guess starts. It is not saved.
- While guesses are open, the cell each guess started from is circled (`hypFirst(step, level)`), to tell the guess from the cells that followed from it.

## 0.18 to 0.20: a collection of games
The app opens on a game selection page (`#hub`). `GM` is the game on screen (`null` = selection, `'draw'` = the nonograms of `game3.tpl.html`). The newer games register in `GAMES` (`suite.js`) and share themes (`THEMES`, light to dark, per profile), the profile chip, the started-level card, the win card, the clock and the backup. All games are open to every profile, each with its own saves. Asked by the owner: plain, familiar game names; one distinctive logo per game; a way back to the selection on each game's home; back button at the lower right.
- Files: `suite.html` / `suite.js` (shared), `sort.js`, `sudoku.js`, `merge.html` / `merge.js`; `build.js` puts them in the page. Theme variables exist only while a themed game is open, because the nonogram pages use some of the same names.
- Saves: `S.sort`, `S.sud`, `S.merge` beside `S.done` / `S.cur`, never mixed with the grid ids. **Level ids are positions: only append to `tubes.json` and `sudoku.json`** (the pick scripts refuse to overwrite).
- Icon: `icon.py` (dark grey controller with four coloured buttons, chosen by the owner among eight; no light icon, no mosaic of small icons). iOS keeps the old icon until the app is added again, and removing an app can erase its storage: hence the backup in Settings.
- Tests in `test/`: serve the repo root on port 8123 first (`python3 -m http.server 8123`); on `file://` Chromium loses localStorage between reloads.

- Top of every page: `padding-top: var(--clear)`, never the bare safe-area inset. iPadOS blurs the top of an installed app down to about 72 pt (measured on the owner's screenshot); nothing readable or tappable may sit there.

### Color Sort (`tubes/`)
`gen.c` makes levels and finds the exact shortest solution (A*), the losing pours along it and how often a short-sighted player gets through; `pick.js` chose the 60 levels; `check.js` replays each stored solution with the app's engine (run by `build.js`). Classic levels with equal tubes and two spares are forgiving; padlocks and mixed heights make the traps. No hidden units.

### Sudoku (`sudoku/`)
`gen.c`: full grid that respects the rules → clues read off it → givens removed while a human-style solver (priced techniques, no trial) still finishes. Difficulty `d` = summed price; `o` = solving order with the hardest technique before each cell (hints). `pick.js` chose 500 in 13 sections, sorted by `d`. `check.js` tests rules (build runs `--quick`); `count.js | count` (C) is an independent search: every puzzle must come out with exactly one solution.

0.22: `grow.js` appended 617 puzzles (Medium to Expert) and the Queen section (only the 9s are queens; all nine digits as queens is impossible on 9×9). File order is no longer display order: the app sorts by `gr` (grade 0 to 3), then `d` (`SVIEW` / `SRANK`). `sSees(i, v)` gives the cells that cannot repeat digit v of cell i. Puzzles are generated, not copied from setters: the repository is public.

Play rules asked by the owner (0.20.2): a tap on a selected cell unselects it, also inside a group; with no cell selected a number key highlights that digit; with several cells the seen-cells highlight is the intersection; with several cells selected a digit is always written as a note (last type picked, centre at first), never big; mistakes are never shown (red digits are a setting, off). 0.21, also at the owner's request: no Check, no Hint, no rule text or switches on the play screen (they are in the settings behind the gear), number keys as large as the room allows with only the digit on them, and only the colours in Color mode. The solving order `o` stays in `sudoku.json` but is no longer shipped.

Dark sheets (0.21.3): the owner finds pure white digits and a blue-gray board tiring. Digits stay off-white (`dig`), lines dim, and each dark theme has its own `board` colour.

### Merge (`merge/`)
`engine.js` holds rules, families, recipes, buildings and prices; `sim.js` plays whole games with a bot. No energy, timers or payments, at the owner's request: pressure comes from room on the board (cells open slowly) and the order bonus, which shrinks per tap. A source only gives its own family: 0.20 mixed in 25% of items from other families, and the owner read it as broken buttons (removed in 0.20.1, do not bring back). The bot needs about 28,000 actions for the 24 buildings. After any change of numbers, run `node sim.js`.

### Ludo (`ludo/`), 0.23
Only on Aurore's profile (`only: ludoOnly`, `hereGames()`). `engine.js`: rules, AI, die; `sim.js` checks the die (chi-square on 6 million throws), every move, the strength of the levels and the length of games: run it after any change.
- `F` petits chevaux: 56 squares, no passing over any horse, exact stop at the foot of the staircase (surplus = moves back), steps 1 to 6 with their exact number, then a 6. Published rules differ on details (blocked horse stays or moves back, last 6); this set follows the most common ones. Colours clockwise red, green, blue, yellow. `L` international Ludo: 52 squares, two pawns = block, third 6 in a row lost. Colours clockwise red, green, yellow, blue.
- `LD.roll()` takes no argument and rejects bytes 252 to 255. Nothing may ever weight it, not even to help a losing player (owner's rule).
- A throw and a move are saved before they are shown, so reloading cannot replay a throw. The first player's corner is turned to the bottom left.
- 0.23.1: the whole game is in French (`tx`, `trLudo` and `FRW` in `suite.js` for the shared dialogs; every new text of this game must be French). One level per AI (`set.lvs`, order of `lAIs`). Safe squares: `S.safe` 0 / 1 / 2, `LD.kept`.

### Golden Pixel (`gold/`), 0.24 to 0.26
A page of its own (`gold.html` at the root, assets in `../gold/`), because of its size; the games page only holds its card (`goldcard.js`). Inspired by 10 Million Pixels; name, maps and drawings are ours. Never copy that game's drawings.
- `engine.c`: all physics, one byte per pixel (codes at the top of the file). `make.sh` compiles it to `../gold/engine.wasm` with clang; run it after any change. `rules.js`: worlds, balls, trees, prices, bonuses, shared with `sim.js`, a bot that plays whole games (`node sim.js world seed`; `MAX` seconds, `W` = JSON that overrides a world). Always re-run it after touching a number: target about 1.5 to 2 h for world 1, 2.5 h for world 2.
- `draw.py` (line-art helpers), `art1.py`, `art2.py` (maps), `pack.py world pixels` -> `../gold/w1.bin`: finds the radius, turns cracks under 3 pixels into wall, checks that every breakable pixel is linked to the start side to side and that the count is exact. Put the printed R and S in `rules.js`. A shape that is closed stays empty and is never counted.
- `render.js`: the map is a texture; changed pixels are drawn into it as points, so nothing is uploaded again. `main.js`: play screen, input, saves. `sound.js`: synthesised.
- Saves: IndexedDB `goldenpixel`, the map in 256-pixel squares (only changed ones are rewritten) and one `meta` record, in one transaction; `drawingram.gold.<profile>` in localStorage holds progress, bonuses and options. The text backup covers only the latter, not a map in progress. All squares are stored, so a change of generator or art never breaks a game in progress, but a change of S does.
- Owner's rules: number of balls never capped, only prices; no auto-shooters; merging comes at 8 silver pixels (`NMERGE`; first 15, moved by the owner on 23 Dec 2026), one per world, a new expensive ball; little carries over between worlds; worlds 1 and 2 have no special rule; large empty areas are wanted (distance is the difficulty); a variant must be a challenge, never a help; the seven balls stay as in the original, recall included; last-pixel highlight only after a full clear of world 1, with a switch.
- 0.25, after the owner's first try: the core look and feel must stay as in 10 Million Pixels (checked on its store trailers); only maps, merging and added content are ours. So: a 3x3 opening that is not counted; visibility by steps from an opening (side to side): 1 full, 2 about 60 %, 3 about 20 %, then black (`picture()` in the engine for a whole map, `pvis` points for each broken pixel, second channel of the map texture); one flat colour per value of health (`RAMP`); purple and light blue always visible, silver and gold only when close; small dots as balls, radius .15 pixel; about 22 pixels across the screen at the start; the tree is a grid (`NODES` in rules.js) with bought, next and hidden nodes. Our drawings stay original.
- 0.26, measured on the owner's recording of the original's first minute and on tenmillionpixels.wikitactics.com: the numbers in `rules.js` for world 1 ARE the original's (ball speeds with 100 % = 8 px/s, damage, costs, 269 points, prices, 9 pixels at the start). Don't retune them; pace with the merged ball's price, the silver tree, `red`, `slope`. The owner refused an "all balls faster" upgrade. Orange ball: piercing damage starts at 0, 7 levels of 4 points, it goes through a pixel only if its health is within both damage and piercing damage. Lightning: 1 of 8 directions, 4 px. Poison: a chain that jumps between visible neighbours. Smash: 1 to 8 uncovered neighbours. Health (`gen`): noise bands, mostly 1, 2 to 7 in contours, plus regions further out. Purple and blue pixels are hidden until an open pixel is within 30 px on each axis. 12 rows of pixels at the start. Only the directional ball flies straight (`skew`). Aim: pull back like a slingshot (option), a 1.7 px dotted line, no bounce shown. A hit pixel swells to 1.38 in its new colour and settles in .16 s; a broken one swells, shrinks and fades. Balls under 6.5 px/s leave no trail. The counter and the upgrade button come with the first purple pixel.
- 0.27, upgrade tree as in the original near its end (owner's second recording): one compact grid around the directional ball, each upgrade a node of its own at the wiki's coordinates (`BALLS[].lines[].nodes`), bought next to one you own of the same ball; the directional ball comes first and opens the other balls. `G.tn` = nodes bought, `G.up` = sums of their amounts. Worlds 2 to 6 add nodes on the nearest free places (`NODES(w)`). Choosing a node shows a tilted card above it (mouse: hover, then click; touch: tap, tap again). The silver tree is a view of its own (`SNODES`). His recordings come from a build older than the release (blue ball +40 % per level instead of +50 %): the wiki's numbers win.
- Map near the start, measured on his first recording: about 9 % of the pixels next to the opening are white walls, about a third to a half are health 1, bands 2 to 4 px wide (`base`, `NOISE` in `gen`). `art1`/`art2` hold patterns of single white pixels around the start; `pack.py` leaves cracks alone there.
- Recall, silver and golden balls follow their wiki pages (0.27). NOT sourced, to ask the owner for a recording instead of guessing: pull of the gravity ball (`PULL` .012), silver balls (speed 6 to 12 px/s, pull 20 in `pullOf`, gone at the 4th hit in a row; the owner says they bounce until they disappear and that 12 px/s was too fast, the wiki says 12 px/s and stop at the first pixel), random deviation on bounces (`nudge`), pace of a whole game (the bot needs 4 to 6.5 h for world 1; the player in the owner's recordings took about 6 h from the first upgrade to 9,996,000 pixels, by his achievement times). `setTune` lets the bot try other mixes (`TUNE`).
- Font: Jersey 10 (OFL), embedded.
- Next: worlds 3 vaults (30M), 4 wind (30M), 5 portals (40M; two-way pairs orange and blue, one-way green), 6 one big black hole (50M; three anchors to break, it throws all balls back evenly in every direction), then endless mode. Open idea: a rotating ring with a few openings.
- Test: `test/gold.js`.

### Screen height on iOS 26
Installed apps get a viewport short by the status bar (62 pt on the owner's iPhone, 440x956) and nothing is drawn below it while the page is shorter than the screen (WebKit 301108). `html` therefore has a `min-height` of the full screen in the installed app, and every layout measures `VH()` (a fixed probe), never `innerHeight`, which can lie. `test/layout.js` scrolls every page to its end with a lying `innerHeight`. A flex child of a scrolling `.screen` must be `flex:none`, or it shrinks and the end of the page is lost.
