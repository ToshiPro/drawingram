# Golden Pixel (Bedrock)

How the game works today, and why. What was measured on the original game, version by version, is in [golden-pixel-measures.md](golden-pixel-measures.md). A code comment that says "README 0.47" means the entry 0.47 of that file.

"The original" means 10 Million Pixels, which inspired the game, or our version that follows it (`makeGR(0)`). Name, maps and drawings are ours. Never copy that game's drawings, never trace its icons.

## Which version is played

- Since 0.57 (30 Dec 2026) the game is **Bedrock** (`GR.deep`), the owner's own variant. Our version of the original is hidden: `BOTH` in `src/gold/rules.js` is false unless `window.GOLD_BOTH = 1` is set before the page starts. Its rules, maps and saves are all still there.
- Every request is about Bedrock until the owner clearly says the opposite. A change may break the original: leave that for the day it comes back, no work and no tests for it now. (From 0.43 to 0.56 every branch of the original had to stay the same to the bit, checked by comparing the grid after 6,000 steps with an older `engine.wasm`. Do that again if it comes back.)
- Why Bedrock exists (0.43, "optimized for my fun"): the owner likes the slow digging, the bounces and a ball chosen for the place. Once piercing passes the health of the ground, that is over: in his own game of the original, piercing 5 to 7 was bought at 57 to 63 min and the pace went from 33,000 to 200,000 pixels a minute. He enjoys the grind, hours per map are fine.
- A save of Golden Pixel need not survive a change he asked for (he has started world 1 more than 10 times). Tell him "you'll need to reset", in the message and in the changelog.

## Files

| File | What it is |
|---|---|
| `src/gold/engine.c` | all the physics and the ground, one byte per pixel (codes below) |
| `src/gold/make.sh` | `engine.c` -> `gold/engine.wasm`, with clang. **`build.js` does not do it: run it after any change of `engine.c`** |
| `src/gold/rules.js` | worlds, balls, trees, prices, bonuses, enclosures, migrations. Shared by the page and `sim.js`. `makeGR(1)` is Bedrock, `makeGR(0)` the original (`setDeep` in the engine) |
| `src/gold/main.js` | play screen, input, dialogs, saves, worlds page |
| `src/gold/render.js` | WebGL2. The map is a texture; changed pixels are drawn into it as points, so nothing is uploaded again |
| `src/gold/sound.js` | synthesised sound, no files |
| `src/gold/page.html` | markup and styles; `build.js` puts everything together into `gold.html` |
| `src/gold/maps.js` | sizes, locks, currents, portals, hole. Written by `pack.py`, never by hand; it wins over the `R` and `S` in `rules.js` |
| `src/gold/draw.py`, `art1.py` to `art6.py`, `pack.py` | drawing of the maps, see "Maps" |
| `src/gold/icons.py` -> `icons.js` | icons on 21 x 21 pixels in tiles of 42 x 45. Same style as the original's (solid, one large sign, a small badge), our own drawings |
| `src/gold/font/` | Jersey 10 (OFL) and `digits.py` -> `digits.woff2`, our own digits |
| `src/gold/sim.js` | a bot that plays whole games, see "Pace" |
| `src/goldcard.js` | the card on the games page. The game is a page of its own because of its size |

`GR` = rules, `G` = the game in progress, `M` = progress over all worlds, `E` = engine, `V` = view, `W` = world. Engine numbers and arrays are read by index: `num(k)` and `ptr(k)` at the end of `engine.c`.

Codes of a cell: 0 empty, 1 to 100 health, 101 to 200 the same poisoned, 227 light bronze, 228 bronze, 229 a sleeping portal, 230 purple, 231 light blue, 232 silver, 233 golden, 234 to 253 a lock (253 whole), 254 inside of a closed drawing (empty, never counted), 255 wall.

## The four families of special pixels

The code keeps the old names; `say()` in `main.js` translates every text on screen (owner, 0.47).

| In the code | On screen | Pixel type | What it does |
|---|---|---|---|
| purple | gold | 0 | any ball breaks it: 1 upgrade point |
| light blue | rainbow without rays | 1 | holds a silver ball |
| silver | rainbow with rays | 2 | hidden; only a silver ball breaks it: 1 silver point, 1 golden ball |
| golden | diamond | 3 | the last pixel; only a golden ball breaks it. An ordinary ball bounces off and earns a golden ball |
| bronze | dark matter with rays | 4 | hidden; only a bronze ball breaks it: 1 bronze point |
| light bronze | dark matter without rays | 5 | holds a bronze ball |

- Seen from 30 px on each axis: purple, light blue, light bronze. Silver, bronze and golden only once inside the three visible layers.
- Number in a world: as many purple ones as the tree costs (271 points in world 1, 324, 377, 430, 483, 536 after). 30 silver and 45 light blue, 24 bronze and 36 light bronze: one and a half holders per pixel that needs one (`NSILVER`, `NBLUE`, `NBRONZE`, `NTAN`; 0.53). Before that he had 33 silver balls unused at 3.6 million pixels: he clears the map, he does not hunt. The number of silver and bronze pixels is right as it is.
- Light bronze starts at 8 % of the area, bronze lies between about 10 and 70 % of it. Purple ones are mostly in hard rock. Silver and bronze ones sleep in a shell: soft inside, hard around (`geode`).
- `spare` gives a silver or bronze ball when none is left anywhere and a pixel still needs one. `thin`, `catchUp`, `topUp`, `fixRings` bring maps begun before 0.45 or 0.53 up to date, once each (`G.thin`, `G.brz`, `G.up2`, `G.one`).
- Golden pixel (owner, 0.42): while a world has never been finished (`M.w[n].clear`), in the 10 % of pixels furthest from the start and against a drawn shape, best on its tip (`goldEdge`); afterwards anywhere.

### Special balls

- One per shot, whatever the cannon says (0.38). They start at 10 px/s, 24 at most, pull 18 px/s2 at the pixel (`SEEK_TOP`, `SEEK_PULL`): softer than the original on purpose ("way too fast"). Silver and bronze balls find their pixel within 1,000 px, golden ones within 3,000.
- They bounce off white pixels and end at the first ordinary pixel, or at the 3rd white one in a row (`HITS`), until upgraded to go through some.
- With no pixel of its kind left a ball pops after 6 s, after 22 s with none within its reach, and after 90 s in any case.
- A special ball stops dead at its pixel, and both stay until the white of the scene (seen 6 times of 6 in recordings; `show.ball`, engine event 23, `ghosts` when there is no scene).
- The map darkens only while a special ball flies within the view (0.53).

## The ground (`rock`, `veins`, `meanAt`)

- Mean health 3.6 at the start, up to `red` at the rim: 56, 60, 64, 68, 72, 76 for worlds 1 to 6; 100 at most. Around the start it is the ground of the original.
- Soft veins at about 30 % of the mean, wide ones and narrow ones; lumps about 35 % harder than the rock.
- `RAMP` has 100 colours, cool for soft ground at a given depth, warm for hard. Health colours stay as they are (owner).
- `goodSeed` tries seeds until the start is mixed: 30 to 52 % of 1s around the opening, no solid block of them wider than 4. **Always check the maximum and the spread over seeds, never only averages.**
- White pixels around the start: 8.5 % up to 10 px, 2.5, 1, .8 % up to 40, 2.9 % at 40 to 50, 1.1 % up to 70, .2 % up to 100, .04 % up to 150. Any new world must stay near that inside 150 px (0.40: more of them took 55 % of the hits and a third of the pace).

## The balls

100 % speed is 10 px/s (`UNIT`). Values with every node of world 1:

| Ball | Price, step | Speed | Its job in Bedrock |
|---|---|---|---|
| piercing | 2, own curve | 40 to 200 % | damage 1 to 14. Piercing 0 to 18 is a budget of health between two bounces |
| directional | 20, +5 | 90 to 450 % | damage 1 to 12. Drills: each hit in a row on the same pixel adds 40 to 140 % |
| poison | 20, +10 | 80 to 400 % | 4 to 17 % of the health per tick, 5 ticks, 1 to 3 ticks a second, 1 to 16 jumps |
| lightning | 100, +90 | 70 % | 1 to 7.5 strikes a second, damage 1 to 9, 8 px far, also behind white pixels |
| smash | 120, +80 | 120 to 600 % | damage 1 to 10, and 1 to 5 on 1 to 8 neighbours; more with what stands around the ball |
| speed | 100, +50 | 400 to 7,800 % | damage 1 to 8. Breaks at once what has 2 to 20 health |
| gravity | 70, +40 | 100 to 492 % | damage 1 to 13. Pulled towards the direction of the shot |

- Prices x (1 + (balls bought / 800)^2). One pixel broken is always one pixel earned. The number of balls is never capped by a rule, only by prices (the engine has room for 65,536).
- **A ball never changes speed in flight.** 0.43 sped balls up in the open; the owner saw it as a bug (removed in 0.44).
- Speed stops at about five times the start, except the speed ball (0.44, 0.45: fast again as in the original).
- **Drilling** (owner, 28 Dec 2026): the count belongs to one ball on one pixel (`dq`, `dk`, one per end of its line). Other balls do plain damage there and do not reset it; a second directional ball counts from its own first hit. A bonus lying on the pixel was tried and refused.
- **Poison** of a pixel killed at once goes to its hardest visible neighbour with half the spread (0.54, `meetDeep`). 200 merged poison balls in ten minutes: 1.3 to 1.7 times as many pixels, 2.2 with speed; the full spread gave 3.
- **Bank shots** (0.47, `bk`): +25 % per bounce off a white pixel since the last ordinary one, 3 x at most, shown as a glow (the fraction in `head`).
- **Gravity** (0.55, `wh`, `FREE` = 5): after five white pixels in a row the pull rests until the next real pixel, and then points where the ball was flying. Pull = .504 x speed.
- Corners (0.47): a ball is a circle of radius .08 px (`RB`, `reach`), though its dot is drawn .33 px wide. The aim (`trace`) uses the same `reach`; the page draws only the way out, no bounce.
- Only the directional ball flies perfectly straight: others are turned at least half a degree off the axes at launch (`skew`), and never afterwards. Directional balls start in the middle of their row (`launch`, preview `lane`) and clear one row, never two.
- **Recall**: takes the ball that has gone longest without taking health from a pixel or a lock, 2 s in flight at least (`cl`). The owner's rule: white walls do not count.

## Upgrades

- **Gold tree** (`NODES(w)`): a grid around the directional ball, each node bought next to one you own of the same ball; the directional ball comes first and opens the others, a new ball opens next to any node you own. Places and costs are the original's; Bedrock changes amounts and adds lines (drill, soft, lightning damage). `G.tn` = nodes bought, `G.up` = sums of their amounts, counted again from the nodes at each load (`migrate`), so amounts may change between versions. Worlds 2 to 6 add nodes on the nearest free places.
- **Stuck balls** (node `stuck`, 2 points, `E.stuck`, `#stuck`, key T; 0.53): takes back directional balls with hard white at both ends of the lane and nothing breakable in between (lightning: within its reach), no portal, wind or hole on the way. The node is added after all others so that no node of a running map moves.
- **Silver tree** (`SNODES`, `STREE`), 30 points: merges of the first ball 2, 4, 6; second ball 4, 6; cannon 1; balls per second 8, 15, 30, 60 for 1, 1, 2; silver and bronze balls go through 0, 30, 100 px for 1, 1; golden 0, 60 px for 1. The prices are high because the owner could merge long before the balls to merge were there.
- **Merges**: the first ball keeps its place, price, colour and upgrades and gains abilities; the added ball stays available. `G.merge` = [ball, up to three], `G.merge2` = [ball, up to two], no type twice over both (`taken`). The point can be spent and the choice left for later (`toMerge`). Balls already flying gain the ability too (`remold`).
- A merged ball flies at the fastest of its speeds, twice its own at most. With the speed ability: 3 times, 4 once the speed ball is fully upgraded (owner, 0.53). It does the best damage of its parts.
- **Bronze tree** (`BNODES`), 24 points: three enclosures (`CLOSE` = 3, 6, 8) at 10, 26 and 50 % of the disc and, after each, one take-back (`BACK` = 2, 2, 3).
  - An enclosure closes off the middle once nothing is left inside: `inside` counts what is left and finds the nearest pixel, `closeRing` refuses while there is one, writes the wall (255, two cells) and moves balls out of it. Shape per world (`w.shape`), moved away from portals (`ringR`). The wall is ordinary 255 in the grid: a save needs only `G.ringR`.
  - Only the last wall stands (`openRing`). `cutOff` refuses a wall that would shut off ground outside with no open cell, or a sleeping portal inside. Special balls inside go back to the bag; portals do not lead into what is closed off (`port`). No shot starts inside.
  - Take-back (nodes `r0` to `r2`, `buyBack`, `sweep`): every ball caught inside goes back to its button. `G.back[t]` are free shots, shown on the button, whatever the recall switch says.
  - Before 0.53 there were five steps (2, 3, 4, 5, 6 points for 10, 17, 26, 37, 50 %), and all walls stayed.
- Tree buttons glow only for a node that became buyable since that tree was last closed (`bells`, `G.bell`).
- Three trees, one view each: `treeAt` = x, y, zoom; `treeSet` applies and limits it. The card is outside the zoomed grid and keeps its size; a drag over 8 px is never a tap. The card closes when its node is bought (`quiet`).

## Owner's rules

- He wants challenge, not help. A variant must be a challenge, never a help. No hints about locked features, no words for what can be seen (the find of a special pixel has none since 0.53). No button is shown before its feature is unlocked: cannon, recall, silver and bronze trees, special balls (0.46).
- Two switches at the bottom right that know nothing of each other (0.42): cannon (`G.gun`, a held aim shoots balls in a row; needs its silver node) and recall (`G.rec`, a shot takes a ball in play instead of buying one, and never falls back to buying). No 15 s wait, no recall by a tap on the ball. The cannon spreads directional balls only along their lane (`isDir`).
- No auto-shooters, no "all balls faster" upgrade, no income upgrade. Little carries over between worlds (a bonus per cleared world, `PERKS`). Worlds 1 and 2 have no special rule. Large empty areas are wanted: distance is the difficulty. The seven balls stay, recall included.
- The highlight of the last pixels (under 3,000 left) comes only after a full clear of world 1, with a switch.
- The scene of the golden pixel lasts 3 s, with none of the original's story symbols.
- The pixel count has no background. The node that opens a ball always has its colour. "Pixels left" appears when the golden pixel is found.
- Enclosures and looks chosen on pages of options (0.47 to 0.50), see "Looks".
- Refused: crystal veins, two paths per ball, hollows, giant ball, shells, vows, a bonus lying on the pixel, balls that speed up. "Maybe": rock that heals.

## Controls

- Touch: press a cleared spot, pull back, let go; two fingers or one finger on dark ground move the view. A long aim streams after .35 s when the cannon is on. A finger on the closed-off middle moves the view.
- Keys: 1 to 7 balls, 8 golden, 9 silver, 0 bronze, C cannon, R recall, T stuck balls, U trees, F whole map, Space start, + and - zoom, Escape. Nothing behind a dialog but Escape.
- Controller: left stick view, right stick aim, right trigger fire, bumpers ball, D-pad zoom, A cannon, B recall, X special balls, Y trees. It works on the worlds page too (`padHome`).
- Scenes, cards and the bonus of a cleared world wait for each other (`calm`). The bonus is owed until chosen (`paid`). A world reopens at the place and zoom it was left (`G.view`).

## Looks (owner's choices, 29 Dec 2026)

Only in Bedrock: shader chunk `LK` in `render.js`, `lk` = 1.

- Purple = satin gold, nearly smooth, warm, no edge, no light on it at all (`nugget`, 0.49 and 0.50). Cut facets (0.47) and brushed gold with a polished edge (0.48) were rejected. The grain must stay long and fine or it reads as wood. No glints on it.
- Silver = rainbow of the six ball colours without grey. Ball: a turning pie. Pixels: flowing slanted bands. The pixel that holds a ball looks the same, only without rays.
- Bronze = dark matter: black, white stars all moving one way. No purple.
- Golden = diamond: brilliant cut, white glints around it.
- Special balls keep the size of the others.
- Enclosure = ordinary white pixels. The closed-off area is at 90 % brightness, balls included (the `shut` program).
- Recall: the ball itself flies to its button in 0.1 s, its trail behind it 0.1 s more, no flash (`fly`, measured on recordings).
- The rest of the look follows the original and was measured: ball, trail, bloom, flashes, colours, interface grid. See the measures file, 0.30 and 0.38.

## Worlds and maps

| World | Pixels | R / S | Rule |
|---|---|---|---|
| 1 Abyss | 10 million | 1907 / 3832 | none |
| 2 Clockwork | 20 million | 2645 / 5304 | none |
| 3 Vaults | 30 million | 3192 / 6400 | 82 locks |
| 4 Wind | 30 million | 3272 / 6560 | 16 currents |
| 5 Portals | 40 million | 3815 / 7648 | 64 portal ends |
| 6 Black hole | 50 million | 4097 / 8216 | the hole and 3 anchors |

- The next world opens with the golden pixel of the one before. "Open all worlds" on the worlds page is for testing.
- `python3 pack.py <world> <pixels>` in `src/gold` (needs numpy, OpenCV, cairocffi) draws `art<w>.py` and writes `gold/w<w>.bin` and `maps.js`. It finds the radius, turns cracks under 3 pixels into wall (not within 66 px of the start, where single white pixels stand close together), and checks that every breakable pixel is linked to the start side to side (through locks in order, through portals) and that the count is exact. A closed shape stays empty and is never counted. A 3 x 3 opening is not counted either.
- **A change of S breaks running games.** World 2 is drawn with `Sheet(R, 7)` to keep S at 5304.
- A new world needs a dozen shapes or more in the outer 5 % of the radius, as `art1` and `art2` have along their rim, for the golden pixel.
- `prep` = engine memory, before any `scratch()`. `dress` = after `gen`, before `placeAll`. `snap` = state of locks and hole into the save.
- Locks: one health for the whole plate, `lock: [a, b]` = a + b x distance^1.5, times 4 in Bedrock (a first try of 150 + 14000 drained the player's money).
- Currents turn balls, never change their speed; a directional ball snaps a quarter turn. No closed ring of wind near the start: it traps the balls for hours.
- Portals: 64 px gates between lands (10 px were almost never hit), 12 to 28 px for pairs inside one land.
- Hole: `[x, y, radius, reach, pull]`; its anchors are locks 0 to 2. Launching into it is refused. It gives every ball back when the anchors are broken.

## Saves

- IndexedDB `goldenpixel`, store `k`. Keys `<profile>:d<world>:t0000...` (the map in squares of 256 pixels, only changed ones are rewritten) and `<profile>:d<world>:meta` (state, balls, special pixels), in one transaction. The original's keys have no `d`.
- localStorage: `drawingram.deep.<profile>` holds progress, bonuses and options; `drawingram.gold.<profile>` is the original's. `drawingram.goldmode.<profile>` is the choice between the two, read only when `BOTH`.
- The text backup in Settings covers localStorage only, not a map in progress; `mapHere` says so when a world opens without its map.
- All squares are stored, so a change of generator or art never breaks a game in progress.
- A world is open in one window at a time (`holdW`).
- `resetAll` erases every world and bonus of the version played.

## Robustness on iPadOS: do not remove

- Positions in double precision (`px_`, `py_`). A float has steps of 1/2048 px far from the corner; a slow ball moves less than that per frame at 120 Hz.
- Squares of a save are compressed in a worker. CompressionStream works on the thread that calls it: a full save blocked the game for 1.8 s in slices of 40 ms.
- The database connection is opened again when it was cut (`again`).
- Graphics context lost and restored (`lost`), or the page opened again in the same world (`gold.back`).
- Sharpness is lowered only when frames get shorter (`sharp`): Low Power Mode caps at 30 fps.
- Every pipeline is built behind the loading page (`V.warm`: call it with any new shader program).
- No point larger than 511 pixels (limit of Metal): use squares.
- Dock and tree are never rebuilt under a finger (`setH`, `tLate`): the tap was lost.

Cost, node on a slow server core (0.38): engine .18 ms per frame for 2,000 balls, 1.9 ms for 20,000; page .6 ms per frame, 7 KB allocated.

## Pace and the bot

`cd src/gold && DEEP=1 node sim.js <world> <seed>`. **Without `DEEP=1` it plays the original.** Always run it again after touching a number.

- Environment: `MAX` real seconds (280), `TRACE=60` a line per game hour, `W` JSON that overrides a world, `RC=10` cannon and recall used (so many balls a second), `PLAN` order of the upgrades, `NOCLOSE=1` no enclosures, `UNIT`, `STEEP`. The third argument is a list of bonuses (`spd,start,sil,price,pt`).
- It shoots where the owner does and buys in his order: 96 min in the original for his 82.
- It needs recall and shots at the frontier, otherwise every world seems to stall at 20 to 60 %.
- Bedrock, world 1, seed 3:
  - 0.44: 10,000 to 20,000 pixels a minute from 3 h on, 11 h to 88 %. With `RC=10` 27,000 to 48,000 and 6 to 7 h for everything.
  - 0.45, with recall: first merge at 93 min, second 179, third 281; 26 % closed at 58 % mined.
  - 0.47, with recall: 376 min before the corners, 372 after. 0.54, poison merged: 389 min.
  - 0.57, without `RC`: 1 % at 42 min, 5 % at 102, 10 % at 155, 25 % at 274; first merge at 105 min, second at 252; first enclosure at 234 min.

## Ideas of the owner for the gravity ball (30 Dec 2026)

Measured on a copy of the engine. (1) is built, (2) and (3) are not: he first plays with (1), then decides.

World 1, 200 maxed balls, 20 minutes:

1. **Let go after five white pixels** (built, 0.55). At 60 % cleared: gravity 30,000 to 46,000 pixels, with piercing 79,000 to 128,000, useless balls 43 to 14 %, directional + gravity 2.7 times. After one white pixel it is less good.
2. **Pulse**, 1 s in 6, pulls the balls within 12 px: costs half of the pixels if gravity balls forget their own direction, about nothing if they keep it. This was not what he meant.
   - What he meant is a real **orbit**, like the late golden balls of the original around the cursor: a cloud around the gravity ball for a moment, which wrecks what is near, then flies apart and so spreads the balls out again.
   - Measured with 2,000 balls, 200 of them gravity, 6 minutes. A captured ball steers (3.5 per second) to a circle of 1 to 4 px around its gravity ball at 1.2 times its speed, hits what it meets, leaves with the direction it has. Pixels at 18 % / 60 % cleared:

     | Orbit | 18 % | 60 % |
     |---|---|---|
     | none | 59,000 | 9,000 |
     | 1.5 s in 6 from 25 px | 149,000 | 21,000 |
     | 3 s from 25 px | 333,000 | 51,000 |
     | 3 s from 50 px | 520,000 | 130,000 |

   - Strong. Proposed start: 1 s in 6 from 15 px, upgrades to 2 s and 25 px, gravity balls not captured. He decides after playing 0.55.
3. **Magnet** instead of gravity, pulled by the nearest gold, rainbow or dark holder pixel, with the rule of the five whites. Without a limit or within 300 px it digs about as much as gravity alone (merged with piercing less, 89,000 to 203,000 against 124,000 to 357,000 with idea 1) and finds 3 to 5 times as many gold pixels; within 100 px too weak. With directional: straight on until level with the target, then a quarter turn: 16 gold pixels in 20 minutes at 18 % cleared instead of 0 or 1, never stuck sideways.

## Open

- Endless mode after world 6. Offers beyond 50 million pixels need a test on the iPad; the stress test (50 million pixels, up to 20,000 balls) is only on the worlds page of the original, so hidden for now.
- A rotating ring with a few openings.
- Not repaired: deleting a profile leaves its Golden Pixel saves in the browser.
