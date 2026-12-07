[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/rqzaxbot2-oss/makefun-tidewater-ledger-run/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/rqzaxbot2-oss/makefun-tidewater-ledger-run/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

# Tidewater Ledger

A short point-and-click mystery in a harbour office at night, entered in make.fun's
[Make the best point and click game](https://make.fun/bounty/best-point-and-click-game-20261206-2000) bounty.
Mira Quill, the night clerk, has been waiting for a ship that never rang the bell. Light the lamp, read the
harbour ledger, open the floor hatch, crack the tide safe and ring the bell to bring the Kestrel in.

Everything is drawn at run time on one canvas: no images, no library, no network request. The game is
played with the mouse, or with keys 1–4 to take an item and Esc to put it down.

## Play it

```
node serve.ts
```

then open http://localhost:8080.

## Hand it in

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output and writes `dossier.json` with the vendored
make.fun library.

## Layout

- `game/index.html` — the page, one canvas and one module script
- `game/src/config.js` — palette, room geometry, items, dialogue, capture poses
- `game/src/world.js` — state, hotspots and the one chain of causes
- `game/src/paint.js` — every pixel: the office, the cellar, Mira, the rings, the interface
- `game/src/main.js` — input, the frame loop and the `?shot=` staging
- `screenshots/` — the three poses, in play order

Licensed under the MIT license in `LICENSE`.
