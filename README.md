[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/aww17/tumbleforge-01/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/aww17/tumbleforge-01/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

# Tumbleforge

A 2D physics sandbox about forging towers, vehicles and forts out of beams, planks, wheels, ropes and weights, then setting them loose and watching them stand or tumble.

Entered in the [make.fun bounty](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300).

## Play

`node serve.ts` serves `game/` on http://localhost:8080 — no build step, Node 22 standard library only.

## Tools

- Toolbar: beam, plank, wheel, rope, ball, box, bomb, eraser.
- Weld joints with stress colour — overstressed joints glow before they snap.
- Three goals: build a sky tower, drive a vehicle across the gap, demolish the fort with the wrecking ball.
- Wind, pause and slow motion, synthesized WebAudio sound, dust, debris and screen shake.

## Build

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the output directory and writes the dossier the judge reads:

    mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

Two runs write byte-identical files.
