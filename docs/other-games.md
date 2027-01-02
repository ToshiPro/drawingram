# The collection: shared parts, Color Sort, Sudoku, Merge, Ludo

Drawingram has [its own document](drawingram.md), Golden Pixel [too](golden-pixel.md).

## Shared parts (since 0.18)

The app opens on a game selection page (`#hub`). `GM` is the game on screen (`null` = selection, `'draw'` = the nonograms of `game3.tpl.html`). The newer games register in `GAMES` (`suite.js`) and share themes (`THEMES`, light to dark, per profile), the profile chip, the started-level card, the win card, the clock and the backup.

- Asked by the owner: plain, familiar game names; one distinctive logo per game; a way back to the selection on each game's home; back button at the lower right.
- Every profile has its own saves. All games are open to every profile except Ludo (`only`, `hereGames()`).
- Files: `suite.html` / `suite.js` (shared), `sort.js`, `sudoku.js`, `merge.html` / `merge.js`, `ludo.html` / `ludo.js`, `goldcard.js` (only a card: Golden Pixel is a page of its own). `build.js` puts them in `index.html` in a fixed order. Their engines are in `tubes/`, `merge/`, `ludo/`.
- Theme variables exist only while a themed game is open, because the nonogram pages use some of the same names.
- Dark sheets (0.21.3): the owner finds pure white digits and a blue-gray board tiring. Digits stay off-white (`dig`), lines dim, and each coloured dark theme has its own `board` colour.
- Saves: `S.sort`, `S.sud`, `S.merge`, `S.ludo` beside `S.done` / `S.cur`, never mixed with the grid ids. **Level ids are positions: only append to `tubes.json` and `sudoku.json`** (the pick scripts refuse to overwrite).
- Each device has its own saves. 0.39 to 0.55 could share them through a service (`sync/`, `gold/cloud.js`, `test/sync.js`, last in commit 9c79259). Removed in 0.56: the owner never used it and wants the saves apart. The service itself was deleted on 30 Dec 2026. `suite.js` clears what it left on a device (`gamesync.*`, database `gamesync`).
- Backup (Settings): one text with every `drawingram.*` entry of localStorage, so all profiles, all games, progress and bonuses of Golden Pixel, but not its maps.
- Games page: two columns when the screen is wide and low (`min-width:1000px` and `max-height:1100px`), so every game is on the page without scrolling.
- Icon: `icon.py` (dark grey controller with four coloured buttons, chosen by the owner among eight; no light icon, no mosaic of small icons). After a change raise `?v=` in `build.js`, `gold/page.html` and the manifest. iOS keeps the old icon until the app is added again, and removing an app can erase its storage: hence the backup in Settings.
- Fonts: Nunito (variable, 200 to 1000) and Oswald 600, latin, OFL, in `fonts/`; `build.js` puts them in the page as `@font-face` (`/*FONTS*/`). No request to a font server: the first launch and a launch offline look the same.

### Service worker (`sw.tpl.js`)

- Caches `index.html` and `gold.html` at install (the install fails without them), then Golden Pixel's engine and maps one by one. Before, a new version emptied the cache and the page only came back at the next launch online: in between the app did not open offline.
- Pages are network first, with the copy after 4 s of silence; everything else is cache first; `version.json` is never cached. The cache name is set per build.
- `V` in the worker is the app version, the `?v=` under which `gold.html` asks for its files.

### Screens of the installed app

- Top of every page: `padding-top: var(--clear)`, never the bare safe-area inset. iPadOS blurs the top of an installed app down to about 72 pt (measured on the owner's screenshot); nothing readable or tappable may sit there.
- iOS 26: installed apps get a viewport short by the status bar (62 pt on the owner's iPhone, 440x956) and nothing is drawn below it while the page is shorter than the screen (WebKit 301108). `html` therefore has a `min-height` of the full screen in the installed app, and every layout measures `VH()` (a fixed probe), never `innerHeight`, which can lie. `test/layout.js` scrolls every page to its end with a lying `innerHeight`.
- A flex child of a scrolling `.screen` must be `flex:none`, or it shrinks and the end of the page is lost.

## Color Sort (`tubes/`)

120 levels in 5 packs of 24: Classic, Padlocks, Tall and short, Both, Expert.

- `gen.c` makes levels and finds the exact shortest solution (A*), the losing pours along it and how often a short-sighted player gets through; `pick.js` chose the first 60 levels; `check.js` replays each stored solution with the app's engine (run by `build.js`). `gen.c` compiles with `cc -O2 gen.c -o gen -lm`; its header names a `make.js` that is not in the repo.
- Classic levels with equal tubes and two spares are forgiving; padlocks and mixed heights make the traps. No hidden units.
- Later levels are added with `tubes/grow.js <folder of candidates> 12 --write`, which only appends (60 more in 0.38). The app shows a pack by difficulty (`TVIEW`, `TRANK` in `sort.js`), so a level's number on screen is its rank, not its id.

## Sudoku (`sudoku/`)

1,117 puzzles in 14 sections: Classic 116, 77 in each of the 13 others.

- `gen.c`: full grid that respects the rules → clues read off it → givens removed while a human-style solver (priced techniques, no trial) still finishes. Difficulty `d` = summed price; `o` = solving order with the hardest technique before each cell. `o` stays in `sudoku.json` but is no longer shipped.
- `pick.js` chose 500 in 13 sections, sorted by `d`. `check.js` tests rules (the build runs `--quick`); `count.js | count` (`count.c`) is an independent search: every puzzle must come out with exactly one solution.
- 0.22: `grow.js` appended 617 puzzles (Medium to Expert) and the Queen section (only the 9s are queens; all nine digits as queens is impossible on 9×9). File order is no longer display order: the app sorts by `gr` (grade 0 to 3), then `d` (`SVIEW` / `SRANK`). `sSees(i, v)` gives the cells that cannot repeat digit v of cell i.
- Puzzles are generated, not copied from setters: the repository is public.

Play rules asked by the owner:

- 0.20.2: a tap on a selected cell unselects it, also inside a group; with no cell selected a number key highlights that digit; with several cells the seen-cells highlight is the intersection; with several cells selected a digit is always written as a note (last type picked, centre at first), never big; mistakes are never shown (red digits are a setting, off).
- 0.21: no Check, no Hint, no rule text or switches on the play screen (they are in the settings behind the gear), number keys as large as the room allows with only the digit on them, and only the colours in Color mode.

## Minesweeper (`mines/`), since 0.60

The classic game. He asked for several sizes and no luck at all: "always solvable".

- `mines/engine.js`, global `MS`. The board is made at the first tap (at most some tens of ms, so no packs and no worker): the 3×3 around the tap is free of mines, so it always opens a patch.
- `make` starts from a random board, solves it, and when the solver is stuck moves mines at the stuck edge, keeping what leaves fewer cells unsolved. The spread of the numbers stays that of a random board.
- `solve` uses only certain conclusions: a number alone, two numbers compared, all arrangements of a stretch of the edge, the count of mines left. The last one is why the counter of mines must stay on screen.
- `mines/check.js [n]` makes n boards per size and checks each conclusion of the solver on random boards too. Once it caught a wrong one in the "mines left" step, on large boards only: keep the random boards in the check.
- `mines.js`: tap opens, long press (330 ms) flags, the Flag button swaps the two, the Unsure button puts a `?` (0.61, his request: "idk yet but probably a bomb"). A `?` stops a tap like a flag, is not counted as a mine, and opens with its surroundings; a long press makes it a flag. A tap on a number with all its flags opens the rest. The board is turned on a wide screen (`MV.turned`); a cell's index never changes. Cells smaller than 28 px are not used at the start: the board is then larger than the screen, drag and pinch.
- After a mine: the same board again (its best time does not count then, `re`), or a new one. New board is offered only at the end and in the pause (`fresh`), not in the bottom bar. No hints and no warning about a wrong flag.
- Save: `S.mine = { cur: { size: { m, s, t, over, hit, first, re } }, st: { size: { won, lost, best } } }`.

## Merge (`merge/`)

`engine.js` holds rules, families, recipes, buildings and prices; `sim.js` plays whole games with a bot.

- No energy, timers or payments, at the owner's request: pressure comes from room on the board (cells open slowly) and the order bonus, which shrinks per tap.
- A source only gives its own family: 0.20 mixed in 25 % of items from other families, and the owner read it as broken buttons (removed in 0.20.1, do not bring back).
- The bot needs about 28,000 actions for the 24 buildings. After any change of numbers, run `node sim.js`.

## Ludo (`ludo/`), since 0.23

Only on the profile named Aurore (`ludoOnly`; without one, the profile `b`). `engine.js`: rules, AI, die; `sim.js` checks the die (chi-square on 6 million throws), every move, the strength of the levels and the length of games: run it after any change.

- **The die (owner's rule, never change it)**: `LD.roll` takes no argument, reads the cryptographic generator, rejects bytes 252 to 255, and is the same call for people and robots. Nothing may ever weight it, not even to help a losing player. Levels only change `LD.choose`, which runs after the throw. Measured over 8 million throws in whole games, split by level, by seat and by first or last place: every face 16.5 to 16.8 %. No balancing of any kind.
- A throw and a move are saved before they are shown, so reloading cannot replay a throw.
- `F` petits chevaux: 56 squares, no passing over any horse, exact stop at the foot of the staircase (surplus = moves back), steps 1 to 6 with their exact number, then a 6. Published rules differ on details (blocked horse stays or moves back, last 6); this set follows the most common ones. Colours clockwise red, green, blue, yellow.
- `L` international Ludo: 52 squares, two pawns = block, third 6 in a row lost. Colours clockwise red, green, yellow, blue.
- Safe squares: `S.safe` 0 / 1 / 2 (none, the starts, the starts and four stars), `LD.kept`.
- 0.23.1: the whole game is in French (`tx`, `trLudo` and `FRW` in `suite.js` for the shared dialogs). **Every new text of this game must be French.**
- Setup page, 0.33 then 0.34: less management app, more game, but CALM: no animation, no hints under the board, no rules, no durations. A dimmed still board (`lMini`) previews every choice. One zone per colour with five options (other profile, Easy, Medium, Hard, empty). Tapping the board's corners was tried and refused. The whole page fits on an iPad without scrolling: the board takes the height that the rest leaves.
- `set.cor` = who sits in each corner of the screen (`'me'` always bottom left, `'p2'`, AI level 0 to 2, `null`), `set.c1` = my colour, which turns the board (`lRot`, `lSeatAt`). The first player's corner is the bottom left. Older setups (`set.lvs`) are converted in `lSet`. `lWith` lends the game's drawing code a state for previews.
