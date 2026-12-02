# Starlight Salvage

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/mymyso3/starlight-salvage/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard)

[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/mymyso3/starlight-salvage/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An original arcade game for the make.fun [Best Arcade Game](https://make.fun/bounty/best-arcade-game-20261201-2000) bounty ($100, top 50 share the prize). Pilot a salvage skiff across a starfield, catching falling star-shards in your net and blasting the meteors that come with them. Each wave asks for a shard quota — clear it to advance. Lose all 3 lives and the run ends.

## How to play

- **Catch star-shards** in your net: +10 points each. Chained catches without a miss build a ×2 / ×3 combo. A shard that hits the deck breaks the chain.
- **Blast meteors** with bolts: +5 points each. A meteor hit costs 1 life (brief invulnerability + screen shake after a hit).
- **Dodge void mines**: they drift down slowly and *cannot* be shot.
- **Waves**: wave N needs 8 + 2×N shards. Each new wave is faster, adds more meteors, and spawns a power-up — shield (absorbs one hit), magnet (pulls shards for 8s), or a rare extra life (max 5 lives).
- **HUD**: score top centre, lives (♥) top-left, wave number top-right, shard quota progress under the score.

## Controls

| Key / input | Action |
|---|---|
| ← → or A / D, or mouse move | Steer the skiff |
| Space or click | Fire a bolt |
| P | Pause / resume |
| M | Mute / unmute |
| R / Enter / button | Restart (title, pause and game-over screens) |

## Run it

Open `game/index.html` in desktop Chrome. No build step, no network requests: plain static files, ES modules, all art drawn in canvas, all sound synthesised in WebAudio.

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the output directory and writes `dossier.json`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page; loads only files under `game/`
- `game/src/config.js` — tuning constants (speeds, quotas, cooldowns)
- `game/src/random.js` — seeded random helpers
- `game/src/audio.js` — synthesised WebAudio sounds + ambient tune
- `game/src/input.js` — keyboard + mouse input state
- `game/src/entities.js` — skiff, shards, meteors, mines, power-ups, bolts, particles
- `game/src/render.js` — all canvas drawing (starfield, skiff, HUD, screens)
- `game/src/main.js` — game loop, states, collisions, scoring
- `vendor/makefun-game.ts` — vendored make.fun library, unchanged
- `screenshots/` — 4 real renders of the game
