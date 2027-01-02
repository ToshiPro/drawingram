# Building, testing, releasing

## Why it works this way (owner, 30 Dec 2026)

The owner plays while the long tests run. He never waits for them. So: a quick check, the release, then the long tests, and a new release if one fails. Long tests run on GitHub, not on the machine of the session.

## Release, step by step

1. Change the sources in `src/`. If `src/gold/engine.c` changed, run `src/gold/make.sh` (clang with the wasm32 target): the build does not compile it.
2. Add an entry at the top of `src/changelog.json`. `[0].v` is the version shown in the app; the notes are what the player reads under "What's new". Every release has one.
3. `cd src && node build.js`. It checks all content first and stops on any fault.
4. `PLAYWRIGHT=<path of the playwright module> node src/test/smoke.js` from the root, about 20 s: engine tests, the games page opens, a world of Golden Pixel plays, saves and opens again, and no page calls another server.
5. Commit sources and generated files together, push to `master`. GitHub Pages serves `master` as it is.
6. Check that the workflow run "pages build and deployment" of that commit has succeeded. The site itself may not be reachable from the session's network.
7. Tell the owner it is live, and "you'll need to reset" if his Golden Pixel save does not survive.
8. The push starts the long tests. If one fails: fix it and release again.

Several changes in a row: the quick check between them, the long tests sort themselves out (a newer push cancels the older run).

A change of `.md` files only is no release: no build, no changelog entry, no tests.

## What `build.js` writes

`index.html`, `gold.html`, `sw.js`, `version.json`, all in the root. Never edit them by hand. `manifest.webmanifest`, the icons and the folder `gold/` (engine and maps) are not made by the build.

`version.json` = version, date in Montreal time, build id. The app compares the build id to offer an update.

A syntax error in a page's script, `</script` inside a source, a grid that breaks the content rules or a broken level stops the build.

## The long tests

`node src/test/run.js <test>[:<part>] ...` serves the repo root on port 8123, runs each test and fails if one prints `FAIL` or stops early. `.github/workflows/tests.yml` calls it, in jobs that run side by side; see that file for what starts it. By hand:

```
PLAYWRIGHT=<path of the playwright module> node src/test/run.js ludo gold:tree
```

| Test | What it covers |
|---|---|
| `engine` | Golden Pixel's engine on small maps, no browser, about 10 s. `node src/test/engine.js [other engine.wasm]` |
| `hint` | Drawingram's hints on a sample of grids, no browser: every hint is sound and the grid finishes. An argument = grids per pack (2) |
| `suite` | games page, profiles, backup, Color Sort |
| `e2e` | the nonograms |
| `layout` | every page scrolls to its end, on five screen sizes, also when `innerHeight` lies |
| `sudoku`, `sudoku-multi`, `sudoku-notes`, `sudoku-seen`, `sudoku-select` | Sudoku |
| `merge`, `ludo`, `mines` | Merge, Ludo, Minesweeper |
| `gold:<part>` | Golden Pixel in the browser. Parts: `play`, `controller`, `worlds`, `tree`, `recall`, `graphics`, `touch`, `controller2`, `finds`, `aim`, `bedrock`, `reset`, `stress`. Each stands alone. `PART=play,reset node src/test/gold.js` runs some of them, without `PART` all run |

- On GitHub: 13 jobs side by side on free Linux runners, about 4 minutes in all (30 Dec 2026; `gold touch` is the longest). Their Chromium draws in software and no map wider than 8,192, so world 6 is skipped there and `stress` is not in the list: run `gold:worlds,stress` by hand when the size of maps or the drawing of the ground changes.
- The run always ends green (`continue-on-error`): a red run sends the owner an email, and he does not want those. So never read the run's conclusion, read the jobs.
- Reading a result from a session: `gh api "repos/ToshiPro/drawingram/actions/runs?branch=master"`, then `.../actions/runs/<id>/jobs`, then `.../actions/jobs/<id>/logs`. A failed job keeps its pictures for 7 days on GitHub, but a session cannot download them; the log says in which state the game stopped.
- A test must not count on time passing at full speed: wait for a state or for frames, not for milliseconds.
- `SHOTS=<folder>` saves pictures (`gold`, `layout`). Other tests write to `src/test/shots/`, which is not in git.
- On the session's machine: never two browser tests at once. All of `gold.js` in one go takes about 25 minutes there (WebGL without a graphics card).
- Serve over http, never `file://`: Chromium loses localStorage between reloads there.
- The `gold` tests are for Bedrock. `window.GOLD_BOTH = 1` before the page starts brings the original back.

## Writing a test

The owner's three rules (2 Jan 2027) are in [CLAUDE.md](../CLAUDE.md), under "Hard rules". In practice:

- **Bug fix: the new test fails first.** Write the test, run it against the version before the fix, see it fail for the reason you expect, then against the fix:

  ```
  git worktree add /tmp/old <commit before the fix>
  ROOT=/tmp/old PLAYWRIGHT=<...> node src/test/run.js <test>
  ```

  `ROOT` is the folder that is served; the tests stay those of the working copy. Golden Pixel's engine has no page: `node src/test/engine.js /tmp/old/gold/engine.wasm`.
- **New feature: break it on purpose.** There is no old code to fail on, so put the named fault into a copy of the sources, build, and see the check fail. A fault that gets through is a hole in the test, or a sabotage that changes nothing for the player: find out which.
- **Name the fault** in a comment beside the check.
- **Look at the screen**: text, a button that is there, what is drawn. `mines.js` reads the cells from the pixels of the board. The hooks (`__cg`) are for finding the place to tap or for setting up a situation, not for the answer.
- **No silent skip**: `if (found) ok(...)` passes when nothing was found. Check that it was found, and fix the randomness (`mines.js` replaces `Math.random`).
- A test that fails is right until shown otherwise. Change one only when the owner changed the behaviour, and say so in the commit. Waiting longer on a slow machine is fine, accepting another result is not.

## Other checks

| Command | When |
|---|---|
| `node src/verify.js` | after a change of nonograms (the build runs it) |
| `node src/tubes/check.js [N]` | Color Sort; `N` also tries N random positions per level |
| `node src/sudoku/check.js` | Sudoku, with the search for a second solution (the build runs `--quick`) |
| `node src/mines/check.js 60` | after any change of Minesweeper's solver or generator; `build.js` runs a short one |
| `node src/merge/sim.js`, `node src/ludo/sim.js` | after any change of their rules or numbers |
| `cd src/gold && DEEP=1 node sim.js <world> <seed>` | after any change of Golden Pixel's numbers, see [golden-pixel.md](golden-pixel.md) |
