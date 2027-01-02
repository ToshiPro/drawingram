# Notes for Claude

Read this in full at the start of a session. Details are in `docs/`; read the document of the game you work on before you change it.

A collection of games as an installed web app for iPad and iPhone: Drawingram (colour nonograms), Color Sort, Sudoku, Minesweeper, Merge, Ludo, Golden Pixel. Served by GitHub Pages from the root of `master`: https://toshipro.github.io/drawingram/

## Layout

| Path | What |
|---|---|
| `src/` | all sources |
| root `index.html`, `gold.html`, `sw.js`, `version.json` | **generated** by `cd src && node build.js`, never edit |
| `gold/` | Golden Pixel's engine (`engine.wasm`, made by `src/gold/make.sh`) and maps (`w1.bin` to `w6.bin`, made by `src/gold/pack.py`) |
| `src/game3.tpl.html`, `src/core.js` | Drawingram, and the shell of `index.html` |
| `src/suite.*`, `sort.js`, `sudoku.js`, `mines.*`, `merge.*`, `ludo.*`, `goldcard.js` | shared parts, the other games, Golden Pixel's card |
| `src/gold/` | Golden Pixel, a page of its own: `engine.c`, `rules.js`, `main.js`, `render.js`, `sim.js` (bot) |
| `src/*.json` and the scripts beside them | levels |
| `src/changelog.json` | versions, newest first; shown in the app |
| `src/test/`, `.github/workflows/tests.yml` | tests |

Documents: [drawingram](docs/drawingram.md), [other games](docs/other-games.md) (also service worker, iOS screens, saves), [Golden Pixel](docs/golden-pixel.md), [its measurements](docs/golden-pixel-measures.md), [testing](docs/testing.md).

## Release

1. Change the sources. `engine.c` changed: run `src/gold/make.sh`.
2. Entry at the top of `src/changelog.json` (new version, plain words for the player).
3. `cd src && node build.js`
4. `PLAYWRIGHT=<playwright module> node src/test/smoke.js` from the root, about 20 s.
5. Commit, push to `master`, check the run "pages build and deployment".
6. Tell the owner it is live.
7. The long tests run after the release, on GitHub Actions. One fails: fix it and release again.

He plays while the long tests run and never waits for them. Don't run them before a release, don't run them on the session's machine unless you are looking for one fault.

## Hard rules

- The repo is **public**. No codes, keys, addresses of private services, no personal details, in files, tests, commits or the changelog.
- Level ids are positions. Only append to the level files; never reorder, edit or regenerate. Never run `packs4.js` again.
- Saves of every game but Golden Pixel must survive a change. Golden Pixel's need not, when the owner asked for the change: say "you'll need to reset".
- The die of Ludo is never weighted, for anyone, for any reason. Ludo's texts are French.
- No request to another server at run time (the smoke test checks it).
- Other games' drawings, characters, logos and puzzles are never copied or traced.

### Tests (the owner's rules, 2 Jan 2027, always)

1. For a bug fix, run the new test against the old code. If it passes without the fix, it isn't testing anything.
2. Every new test has to catch a real fault you can name, and test what someone can see or do, not how the page is built.
3. Never skip, delete or loosen a test to get a pass.

How to do it: "Writing a test" in [testing](docs/testing.md).

## The owner's standing decisions

- **Golden Pixel is Bedrock** (`GR.deep`). The original is hidden (`BOTH` in `src/gold/rules.js`). All requests are about Bedrock until he clearly says otherwise. Breaking the original is not a concern now.
- He wants challenge, not help: no hints about locked features, no words for things he can see, no button before its feature is unlocked.
- Each device keeps its own saves. No sync.
- No energy, timers or payments anywhere. No auto-shooters in Golden Pixel.
- Removed on purpose, do not bring back: mystery (hidden clue) grids, duotone pack, font picker, Solver test page, grids larger than 15×20, mixed families in Merge, Check and Hint in Sudoku.
- Icon: dark grey controller with four coloured buttons. Colours, looks: he chooses from a page of options.
- What he sends while you work never means "stop". Finish what is running and take it in.

## Traps that cost time before

- `build.js` does not compile `engine.c`.
- `src/gold/sim.js` plays the original unless `DEEP=1` is set.
- Averages hid a real fault of the ground (0.30). Look at the maximum and the spread over several seeds.
- Recordings are BT.709; cv2 and PIL read them as BT.601 and shift the colours. See the measurements.
- A change of a map's `S` breaks every running game of that world.
- GitHub Pages runs Jekyll over the repo. Two opening braces in a row, or a brace and a percent sign, in a `.md` file can stop the deployment.
- `file://` loses localStorage in Chromium: tests need http.
- iPadOS: the list "Robustness" in the Golden Pixel document was found the hard way, one by one. Same for `VH()` and `--clear` in the other games. Do not simplify them away.
- Comments in the code that say "README 0.xx" mean `docs/golden-pixel-measures.md`.
- The sources are written in very long lines. Search for a name, read the part around it, not the whole file.

## Handoff

How to keep this section: update it at the end of every session, newest first, dates on everything.
Move what is settled into `docs/`, delete it here, and keep the whole file under 150 lines.

### State (2 Jan 2027)

- Live: 0.61, Minesweeper with question marks. Golden Pixel shows Bedrock only.
- The long tests moved to GitHub Actions; `gold.js` is split in parts.
- The owner is playing 0.55 and later, and will report.

### Decided, not built

- Nothing.

### Open questions

- Gravity ball: he plays with "lets go after five white pixels" (0.55) first, then decides on
  - the **orbit**: balls captured around a gravity ball for a moment, then let go. Proposed start 1 s in 6 from 15 px, upgrades to 2 s and 25 px;
  - the **magnet**: pulled by the nearest special pixel instead of gravity.
  - Both are measured, see "Ideas" in the Golden Pixel document. **Do not build them before he says so.**
- Minesweeper: he said "a classic one first", so the giant map with regions may come later. Not before he asks.
- Endless mode after world 6. Rock that heals ("maybe").

### Deliberately not repaired

- Deleting a profile leaves its Golden Pixel saves in the browser.
- The original version of Golden Pixel may break while it is hidden.

### Decision log

- 2 Jan 2027: three rules for tests, see "Hard rules".
- 2 Jan 2027: Minesweeper's third button is the question mark, not New board (0.61).
- 31 Dec 2026: Minesweeper, classic, several sizes, never a guess (0.60). The tidy-up library game is refused: moving in 3D at that pace is bad on touch and on a controller.
- 30 Dec 2026: no rules and no "How to play" on Golden Pixel's worlds page (0.59).
- 30 Dec 2026: documentation split into `docs/`, this file added.
- 30 Dec 2026: long tests go to GitHub Actions, after the release.
- 30 Dec 2026: Golden Pixel is Bedrock, the original is hidden (0.57). Its saves may break.
- 30 Dec 2026: sync between devices removed (0.56) and its service deleted. He never used it and likes separate saves.
- 30 Dec 2026: gravity lets go after five white pixels (0.55); poison of a pixel killed at once jumps on with half the spread (0.54).
- 29 Dec 2026: three enclosures instead of five, only the last wall stands; far fewer silver balls; no words for finds (0.53).
- 29 Dec 2026: looks of Bedrock: gold, rainbow, dark matter, diamond (0.47 to 0.50).
- 28 Dec 2026: Bedrock (0.43); a ball never changes speed in flight (0.44).
- 27 Dec 2026: cannon and recall are two independent switches (0.42).
