# Sunpatch Acres

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/naikkarier/makefun-gardening-game/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/naikkarier/makefun-gardening-game/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

A 2D gardening game for the make.fun bounty "Make the best gardening game". Tend twelve beds through Spring, Summer and Autumn: plant six crops that pay off on different schedules, keep soil moisture up with a watering can that holds six pours, and harvest ripe crops for coins. Water and soil quality carry between days, rain sometimes helps overnight, and crops in their favourite season grow faster and sell for more. Earn 400 coins by the end of Day 30 to win.

## Play

Open `game/index.html` in a desktop browser, or run `node serve.ts` and open http://localhost:8080.

- WASD or arrow keys: move the gardener
- Mouse: click a bed to select it, click again (or press E / Space) to plant, water or harvest
- Keys 1-6: choose a seed. B: buy a seed. Clicking a shop row also buys
- F: refill the watering can at the well
- N: sleep and end the day. A day summary shows what grew and ripened
- Tab: cycle beds. M: mute the synth sound effects

Crops: radish (2 days), carrot (3), kale (4), tomato (5), sunflower (6) and pumpkin (8). Growth stages (seed, sprout, growing, ripe) are labelled on every bed, with a soil moisture readout underneath.

## How it is built

Vanilla JavaScript on canvas, no libraries, no network requests, no audio files. All sound effects are small WebAudio synths. The source is split into files with one job each under `game/src/`: `crops.js` (crop catalogue and seasons), `garden.js` (beds, moisture, overnight growth), `gardener.js` (movement, watering can, inventory), `render.js` (beds, crop stages, HUD, season calendar), `audio.js` (synth effects), `input.js` (keyboard and mouse), `game.js` (loop, actions, day cycle, screenshot staging), `main.js` (boot).

## Hand in

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with `buildDossier` from `vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT. See LICENSE.
