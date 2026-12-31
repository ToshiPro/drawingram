# Drawingram

A small collection of games for iPad and iPhone, as one web app that also works offline.

**Play: https://toshipro.github.io/drawingram/**

| Game | |
|---|---|
| Drawingram | colour nonograms: logic grids, paintings and large frescoes. The first game of the collection |
| Color Sort | sort coloured units into tubes, with padlocks and tubes of different heights |
| Sudoku | classic and 13 variants, from Easy to Expert |
| Minesweeper | five sizes, up to 40 × 60. Every board can be solved without guessing |
| Merge | merge items, fill orders, build a street. No energy, no timers, no payments |
| Ludo | petits chevaux and international Ludo, in French. Shown for one profile only |
| Golden Pixel | shoot balls through millions of pixels, with an engine in C (WebAssembly) and WebGL. Inspired by 10 Million Pixels, with maps and drawings of its own |

No account, no ads, and no data leaves the device. Each device keeps its own saves; Settings has a text backup (without the maps in progress of Golden Pixel).

## Install on an iPad or iPhone

Open the link in Safari, tap Share, then "Add to Home Screen". After the first launch it works without a connection. Removing the app can erase its saves: copy a backup first.

## Build

Needs Node, no packages.

```
cd src && node build.js
```

This checks the levels and writes `index.html`, `gold.html`, `sw.js` and `version.json` into the root, which GitHub Pages serves. To try it, serve the root over http (`python3 -m http.server 8123`).

Golden Pixel's engine is compiled apart with clang: `src/gold/make.sh`.

## Documentation

- [CLAUDE.md](CLAUDE.md): layout of the repo, rules, state of the work
- [docs/drawingram.md](docs/drawingram.md), [docs/other-games.md](docs/other-games.md), [docs/golden-pixel.md](docs/golden-pixel.md): how each game works and why
- [docs/golden-pixel-measures.md](docs/golden-pixel-measures.md): measurements of the original game
- [docs/testing.md](docs/testing.md): tests and releases

Fonts: Nunito, Oswald and Jersey 10, under the SIL Open Font License (licences in `src/fonts` and `src/gold/font`).
