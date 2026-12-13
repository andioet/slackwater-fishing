# slackwater-fishing

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/andioet/slackwater-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/andioet/slackwater-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Slackwater** — one day of fishing, dawn (05:30) to dusk (19:30), across three spots: the Old Dock, the Reedbed and the Deep Channel. Charge and aim a cast into near, mid or far water; read nibbles against the real bite; then fight the fish on line tension — reel, ease off when it surges, never let it go slack.

- Spots and hours matter: dawn and dusk bite hard, midday naps, and each of the 10 species (Reed Minnow to the dawn-only Gilded Koi) keeps its own water, zone and hours
- The catch needs reading, not mashing: fake nibbles, a plunging bobber with a ring and a **!**, a strike window, then telegraphed surges against a tension meter — snap the line or slip the hook if you misread it
- Every fish is counted in the day's log with weight and value; sell the basket at the tackle shop and buy rod (cast distance), reel (retrieve speed), line (tension limit) and bait (bite speed and rarity) — gear that changes the next cast
- Day-end summary of what the day was worth, score, pause/restart, seeded days, WebAudio synth sound, hand-drawn species-true fish, no assets and no network

Controls: hold/release `Space` or mouse to cast and reel, mouse or `←`/`→` to aim, `1`–`3` change spot, `S` shop/log, `P` pause, `M` mute, `?` help.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Handing the entry in (copies `game/` and `screenshots/` out and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=c3aget92&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
