# Golden Pixel: measured on the original, version by version

Reference and history. How the game works now is in [golden-pixel.md](golden-pixel.md). A code comment "README 0.36" means the entry 0.36 here.

Two warnings:

- Most of this is about the original (10 Million Pixels) and our version of it, hidden since 0.57. In Bedrock the ground beyond the start, the amounts of the upgrades, the special pixels and the jobs of the balls are different. The physics, the look and the interface are shared.
- Early entries were corrected by later ones. Where that is known it is written behind the fact. **The later number wins.**

Sources: store trailers, tenmillionpixels.wikitactics.com, recordings by the owner of his own games, and recordings by three other players (an older build: blue ball +40 % per level instead of +50 %, 100 % speed = 8 px/s instead of 10).

How to read a recording (0.38): they are HEVC tagged bt709, full range. Read them with ffmpeg (it follows the tag) or convert explicitly. cv2 and PIL-based readers apply BT.601 and shift every saturated colour (green 0FD805 instead of 00B800, red C40008 instead of D40007, purple pixel EA00F5 instead of FE00FE; greys are untouched, which hides it). Check on the purple pixel: it must read FE00FE. For speeds: median background, streaks, head to head between frames; trackers that keep still pixels find false peaks at multiples of 30 px/s.

## The numbers of the original that count most

| What | Value | Entry |
|---|---|---|
| speed at 100 % | 10 px/s | 0.41 |
| income | 1 per pixel broken, always | 0.41 |
| tree of world 1 | 151 nodes, 269 points | 0.41 |
| start | 9 open pixels, 9 to spend, 12 rows of pixels in view | 0.26 |
| lightning | 1 strike a second, 4 px | 0.28 |
| gravity | 5.04 px/s2 at 100 %, proportional to the speed | 0.40 |
| ball | circle of .08 px radius, drawn .33 px wide | 0.38, 0.47 |
| light blue, silver, golden pixels | 150, 15, 1 | 0.45 |
| the owner's game | 10 million pixels in 1:22:14 | 0.41 |

## 0.24 to 0.27 (23 Dec 2026)

- 0.24: first targets of the bot, 1.5 to 2 h for world 1 and 2.5 h for world 2. Obsolete: see 0.31 and the pace of Bedrock.
- Merging: at 15 silver pixels, then 8, then at the first one (the owner's choice of 23 Dec 2026). It was a constant `NMERGE`; since 0.37 it is a node of the silver tree.
- 0.25, after the owner's first try: the core look and feel must stay as in 10 Million Pixels (checked on its store trailers); only maps, merging and added content are ours. So:
  - a 3 x 3 opening that is not counted;
  - visibility by steps from an opening (side to side): 1 full, 2 about 60 %, 3 about 20 %, then black (`picture()` in the engine for a whole map, `pvis` points for each broken pixel, second channel of the map texture);
  - one flat colour per value of health (`RAMP`);
  - purple and light blue always visible, silver and gold only when close (0.26: purple and light blue from 30 px);
  - small dots as balls, radius .15 px;
  - about 22 pixels across the screen at the start (since 0.26: 12 on the short side, which is about 21 across on a wide screen);
  - the tree is a grid (`NODES`) with bought, next and hidden nodes.
- 0.26, measured on the owner's recording of the original's first minute and on the wiki: the numbers in `rules.js` for world 1 ARE the original's (ball speeds, damage, costs, 269 points, prices, 9 pixels at the start). Don't retune them. (Then: pace with the merged ball's price, the silver tree, `red`, `slope`. Now a merged ball has no price of its own and `slope` is 0 in every world.)
  - The owner refused an "all balls faster" upgrade.
  - Orange ball: piercing damage starts at 0, 7 nodes of 4 points each; it goes through a pixel only if its health is within both damage and piercing damage.
  - Lightning: 1 of 8 directions, 4 px. Poison: a chain that jumps between visible neighbours. Smash: 1 to 8 neighbours (first only uncovered ones; 0.28: covered or not).
  - Health (`gen`): noise bands, mostly 1, 2 to 7 in contours, plus regions further out.
  - Purple and light blue pixels are hidden until an open pixel is within 30 px on each axis.
  - Only the directional ball flies straight (`skew`).
  - Aim: pull back like a slingshot (option), a 1.7 px dotted line, no bounce shown.
  - A hit pixel swells to 1.38 in its new colour and settles in .16 s; a broken one swells, shrinks and fades.
  - Balls at 6.3 px/s or less leave no trail.
  - The counter and the upgrade button come with the first purple pixel.
- 0.27, upgrade tree as in the original near its end (owner's second recording): one compact grid around the directional ball, each upgrade a node of its own at the wiki's coordinates (`BALLS[].lines[].nodes`), bought next to one you own of the same ball.
  - Choosing a node shows a tilted card above it (mouse: hover, then click; touch: tap, tap again). The silver tree is a view of its own (`SNODES`).
  - The recordings of others come from a build older than the release (blue ball +40 % per level instead of +50 %): the wiki's numbers win.
  - Map near the start, on his first recording: about 9 % of the pixels next to the opening are white walls (corrected in 0.30 and 0.40), about a third to a half are health 1, bands 2 to 4 px wide. `art1` and `art2` hold patterns of single white pixels around the start; `pack.py` leaves cracks alone there.
  - Recall and golden balls follow their wiki pages.
- Font: Jersey 10 (OFL), embedded.

## 0.28 (23 Dec): seven recordings, frame by frame

- Tiers (the fit was replaced in 0.30, 0.36 and 0.40): about 1,300 pixels on the walls of tunnels dug by blue balls (an unbiased sample), from 1,500 to 106,000 pixels mined. Within 100 px of the start 45 13 10 2 3 4 21 % of tiers 1 to 7; a pixel shares the tier of its neighbour 52 % of the time; runs of 3.4 px for 1s and 1.9 for 7s. Further out 26 7 4 4 19 8 14 2 3 9 3 1. `tune` gave 47 11 9 3 3 4 24, 55 %, 3.6, 2.1. Colours of tiers 1 to 11 sampled (again in 0.38).
- Poison: a clock per pixel, first tick 1 to 1.4 periods after contact, jumps at the first tick to any of 8 neighbours within the three visible layers. Flash 1.33 to 1.45 times the pixel, yellow to green in .16 s, normal colour in between.
- Lightning: exactly 1 / s, hits whenever a pixel is within 4 px in one of 8 directions, pale flash .13 s.
- Smash: one of 8 neighbours, covered or not.
- Bounces are exact: a ball shot .6 degrees off kept that angle over 14 bounces. So no random deviation anywhere, only half a degree at launch.
- Silver ball: 12 px/s, constant pull (21 px/s2 there), off white pixels without losing speed, ends at the first ordinary pixel; the map dims to about 40 %. (Ours is softer since 0.32.)
- Silver pixel: rays while in sight. The break: cyan square, black in .8 s, 17 beams over 2.5 s, white, card.
- New balls open next to any owned node, of any colour. Blue +40 and grey +20 % per speed node in two players' recordings (wiki +50; +50 used since 0.36).
- Gravity ball, tracked for 10 s: constant acceleration towards its launch direction, speed capped at its speed value, no loss when it bounces.

## 0.29 to 0.32 (23 and 24 Dec)

- 0.29: the golden ball behaves like the silver one (owner), ordinary balls bounce off the golden pixel and earn golden balls, the scene lasts 3 s (the owner finds the original's too long, and wants none of its story symbols). Gravity ball with upgrades: no footage existed (0.40 has some), the owner judges by feel.
- 0.30, tiers again. The 0.28 fit used averages along tunnel walls and missed that everything above a noise level was tier 1: solid blocks 15 wide, and a start with 10 to 82 % of 1s. Now the noise is FOLDED (`base`): 1, 2 to 6, 7 and back, so no tier can fill an area. Fitted on clusters in untouched pixels (visible layers 2 and 3) of 25 frames.
  - Chance that the pixel d away from a 1 is also a 1: 81 68 54 54 55 % at d = 1 2 3 4 6; ours 72 58 50 48 45.
  - Same as neighbour 52 / 50 %, runs of 1s 3.4 / 3.4, of 7s 1.9 / 2.1, largest solid square of 1s in 48 x 48: 7.
  - `goodSeed` retries seeds until the start is mixed. ALWAYS check maximum and spread over seeds, never only averages.
- 0.30, white pixels around the start of world 1: 4 % up to 28 px (the original's screenshot: about 4 %), was 9 %, which the owner found too full, too tight, too many spots. (Measured by distance in 0.40.)
- 0.30, interface on the original's pixel grid: `--a` is one art pixel, a button is 31 of them, frame 1, cut corners, lip 2. Digits: `font/digits.py` (own drawing). The pixel count has NO background (owner). The node that opens a ball always has its colour (owner).
- 0.30, pace: one player merged 56 min after the first upgrade at 106,000 pixels; the bot of that time, which shot at random, needed about 1.7 times longer than a player.
- 0.31, worlds 3 to 6. Bot hours to about 95 %: world 1 6, 2 7, 3 more than 11 (59 % after 11, not run to the end), 4 9, 5 8, 6 more than 10 (76 % after 10); a player is about 1.7 times faster. (Original rules, and the bot before it learnt to shoot like the owner in 0.43.)
- 0.32, silver and golden balls: `SEEK_PULL` 18, `SEEK_TOP` 24, start 10 px/s. Measured on the recording: 31, 40, 12. Deliberately softer (owner: "way too fast"; that player was zoomed out to 92 px across). Before this the golden pull was used without converting the wiki's unit: top speed at once, turns on the spot.

## 0.35 to 0.37 (24 Dec)

- 0.35: in the original a ball has a width and clears two rows when it sits on the line between them; the owner does not want that, so directional balls start in the middle of their row. Speed checked on a recording: a directional ball at 90 % flies 7.21 px/s, ours 7.2 (an older build: 9.0 since 0.41). It LOOKS faster here because the view starts at about 22 px across, that player's shows 78.
- 0.36, tiers from the owner's recording of 24 Dec (4.7k to 23.9k pixels mined): 256 frames read cell by cell and stitched into one map of the original around its start, 4,000 pixels of the second visible layer.
  - ONE pattern of 1 to 7 everywhere (40 13 13 3 2 5 24 % along blue tunnels, same as neighbour .51, runs of 1s 3.4 and of 7s 2.0), and REGIONS about 70 px wide that add one constant to all of it, with borders 3 to 8 px wide.
  - Near the start about 60 to 70 % of the ground adds 0; the rest adds 9, 4 or 5 in that map, 1 4 5 / 1 2 4 / 2 4 5 11 / 2 6 in four others. Within 55 px nothing is added.
  - Before 0.36 our ground between 70 and 100 px had a mean health of 3.0 and 1 % above 7; the original 6.3 and 28 %, now 5.7 and 25 % (same cells, 8 maps).
  - `region`, `level`, `LV` in the engine; `fair` in `rules.js` rejects maps with no or too many hard regions.
- 0.36: 16 colours were counted by hue in the second layer; the ramp before had missed tier 10 (C200CB), so everything above 9 was one step off. The third layer is too dark to tell 7 from 8: never fit tiers on it (0.28 and 0.30 did, partly).
- 0.36: speed upgrades of the directional and gravity balls +50, as the wiki says: its card reads 140 % after one node and the ball flies 10.9 px/s, 19.2 px/s after three. The +40 and +20 of two other players are an older build. In the same recording every price, step (5, 10, 40, 80, 90) and the income (1 per broken pixel) match ours.
- 0.36: recall takes the ball that has gone longest without taking health from a pixel or a lock (`cl`, saved with the balls); the owner's rule, the original counts any collision. A merged ball's button has a frame half in each colour, as in the original.
- 0.37, deep parts, from a recording at 8.4 to 9.0 million pixels mined (balls there do 8 or 9 damage, so only pixels read the moment they come into view count, 2,000 of them): next to nothing adds 0, regions of +4 and +3 lead, then +5, +7, +8, +9, and about a quarter of the regions keep 1 at 1 while the other tiers gain 2 to 9 (`KEEP`; 1 in 15 between 115 and 260 px in the recording of 24 Dec). Nothing above tier 16 anywhere. In worlds 2 to 6 the added value grows with `red` over the first 1,000 px. Bot, world 1: 1 % after 171 to 196 min, 50 % 420, 99 % 637 to 692.
- 0.37, merging as in the original (same recording): the merge is a node of the silver tree, here its first one, 1 point (`G.st.merge`), and opens the merge screen; the point can be spent and the choice left for later (`toMerge`). `G.merge` = [ball, added ability, ...]: the first ball keeps its place, price, colour and upgrades, the second stays a ball of its own. No ball type 7 any more; `migrate` converts older saves. Frame of the button: own colour on the right, added one on the left; with three merges own top right, I top left, II bottom left, III bottom right (`mgCss`).

## 0.38 (24 Dec): look and play

- Colours read again in BT.709 (see the top): `RAMP` 1 to 16, the seven ball colours (dock icons: FF7102 00DBFF 48FE00 FFE400 E51918 F116E8 B7B7B7), silver ball C4F7FF, golden FFC623, light blue pixel C5FEFF, ground 141F19, unknown 000E09, bar CD671F.
- Balls (24 Dec recording, 30 screen pixels per map pixel, a directional ball at 11.4 px/s): the dot is .33 px wide (10 of 30), with a halo of +30 of 255 one screen pixel out and nothing after 7. The trail is a flat ribbon about .23 px wide, 43 % of the ball's colour right behind it, falling in a straight line to nothing 28 screen pixels back, which is 5 frames.
  - So: `fade` takes a constant off the brightest channel (hue kept), each segment is drawn from the value of the frame before to the full one (`tail`, `al`), with MAX blending and round ends, so nothing adds up at a bounce.
  - Slow balls get no special case: 5 frames of a ball at 3.2 px/s stay under the dot.
- White pixels bloom: next to a lone white pixel the ground reads +64 of 255 at its edge, +46 at 3 screen pixels (of 30), +33 at 5, +22 at 7, +13 at 11, +7 at 17, 0 after about 35. `scene` adds .26 exp(-d/.19) + .03 (1-d) for each of the 8 neighbours that is a white pixel in the first layer (.45 of it in the second), over anything but white.
- A purple or light blue pixel taken floods a square of its colour that grows and fades (`washes`, `opt.wash`, numbers in `main.js`); there are no sparks.
- Dock: a ball you cannot pay for has frame and dot at 22 %, its price stays white (`--dim`); price digits are 5 art pixels high (`--n` 12 px on the iPad); special balls sit at 40.5 % of the height, golden first.
- "Pixels left" above the bar: seen at 4.5M and 8.4M in two recordings, not at 6.9 to 7.7M in a third one before its golden pixel, so it is shown once the golden pixel is found. Confirmed in 0.41.
- Play: special balls shoot once per release, whatever the hold setting says (now the cannon switch); the stream starts .35 s after the pull; `skew` aims a ball merged with the directional one as it flies.
- Pace, 60 maps, simple bot: 24 / 134 / 210 pixels after 1 minute (least, median, most), 271 / 958 / 1,891 after 5. The first merge multiplies the income by about 10 within 5 minutes on one map: look there first if the owner finds the middle of the game too easy.

## 0.40 (24 Dec): 25 minutes of the owner's own game

PC, 1080p, 0 to 22,000 pixels, no upgrade carried over. The recording is stitched into one map: 14,400 pixels of the second layer.

- Confirmed exactly: every price of four balls, 1 pixel earned per pixel broken, the tree node by node, gravity 100 to 150 % per node, purple pixels (33 within 220 px there, 29 here), health by distance.
- His purchases and upgrades replayed at the same second in our engine, without any white pixel, give 7,200 at 15 min and 18,300 at 23 (his: 8,042 and 18,026): the physics are right, so never slow the balls to make the game harder.
- Wrong before: white pixels of our own start took 55 % of the hits and a third of the pace. White share there: 8.5 % up to 10 px, 2.5, 1, .8 % up to 40, 2.9 % at 40 to 50, 1.1 % up to 70, .2 % up to 100, .04 % up to 150. Any new world must stay near that inside 150 px.
- Bands: one octave of gradient noise, folded; error of 34 statistics (shares, steps between neighbours, chance of the same tier 1 to 15 px away) 4.6 before, 1.7 now.
- Special pixels: as many at every distance (the count within r grows like r^.9), purple and light blue alike. Light blue: 16 within 200 px, 4 here before.
- Gravity: 5.04 px/s2 at 100 % (27 tracks), 7.66 at 150 % (31 tracks): proportional to the speed.
- The game shows the map at fixed zooms of 1080 / 16, 18, 28, 34, 40, 50, 60, 72, 88, 106, 130 screen pixels per pixel.

## 0.41 (24 Dec): the rest of the same game

59 min, 22,000 to 10,000,000 pixels; end screen 1:22:14; and a video of both trees. All 151 nodes and the values on the cards are ours. The 7 final prices give 1,415 balls (1,070 orange) for 5,360,659 pixels, plus 4,639,341 left = 10,000,000 exactly: income is 1 per pixel, always.

- SPEED: 100 % is 10 px/s, not 8. Blue 9.0 at 90 %, 39.1 at 390, 43.8 at 440; speed ball 39.8 at 400 %. 8 came from recordings of other players, an older build.
- A merged ball flies at the FASTEST of its speeds (orange + speed: 40, 60, 100 px/s when the speed ball has 400, 600, 1000 %) and does ITS OWN damage (7 per hit with 7, not 7 + 3).
- Replay of all his balls, upgrades and merges at the same second in our engine (random aim at the rim, no recall). This is the reference for any change of pace of the original:

  | Time | His game | Ours |
  |---|---|---|
  | 20 min | 13,300 | 14,900 |
  | 40 min | 153,000 | 126,000 |
  | 60 min | 820,000 | 794,000 |
  | 72 min | 3.26 million | 3.25 million |
  | 80 min | 9.88 million | 9.68 million |

- Ground: second layer read by progress, 220,000 readings. Mean health 5.6 5.3 6.8 6.9 7.5 6.9 at 20k 50k 100k 200k 350k 600k pixels mined, 9 to 10 from a million on: many regions add nothing up to about 560 px from the start, then hardly any (`zero` in `level`).
- His silver points: merge I (orange + speed) at 48,000 pixels, silver ball 30 at 206,000, merge I (blue + speed) at 1.1 M, auto recall at 2.05 M, silver ball 100 at 2.3 M, merge II (+ lightning) at 2.55 M, golden pixel at 3.2 M, merge III (+ smash) at 4.5 M. The rest was spent after 9.98 M. Replayed with the orange ball alone merged, the game takes the same time.
- Owner's rules since then: ONE ball per world gains up to three abilities (costs 1, 2, 4; Bedrock has two such balls since 0.45); no income upgrade. The original's Auto Recall, Auto Recall Rifle, unlimited golden balls and golden ball gravity are not here.

## 0.42 to 0.47 (27 to 29 Dec)

- 0.42: cannon and recall switches, golden pixel at the far edge. Merge III is free of the golden pixel since then (0.41 had tied it to it).
- 0.45: of the original's 150 light blue pixels Bedrock kept 87 and made 63 light bronze. Since 0.53: 45 and 36.
- 0.47, corners, both versions. The owner: a grazing ball slid past corners instead of being thrown off. Measured on his own game (30 fps, up to 60 screen pixels per cell; grid, cells and balls tracked, 434 clean bounces): 36 leave at an angle no flat side gives, 27 of them at a free corner, pushed exactly along the line from the corner to the ball (sideways .00, spread .02 px), at .07 px from it; flat sides .08 px. So a ball is a circle of radius .08 px (`RB`, `reach`), though its dot is drawn .33 wide. Replayed in the engine: odd bounces 95 degrees off before, 18 after; flat ones within 10 degrees 93 to 96 %. Pace unchanged (Bedrock with recall 376 to 372 min).
