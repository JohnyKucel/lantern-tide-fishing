# Lantern Tide

[![make.fun competition](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/JohnyKucel/lantern-tide-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/JohnyKucel/lantern-tide-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

One golden day of fishing on a lantern-lit lagoon. You have three minutes of
sunset light: cast far into the glittering water, set the hook the instant
the **!** pops, then fight each fish in — hold to reel, ease off when the
tension needle enters the red, and counter every run with **A/D**. Eight
species swim the lagoon, from the humble Sun Perch to the glowing Lantern
Angler, and every catch lands in the log book with its weight and coin value.
Spend coins in the tackle shop (Bright Lure, Silk Line, Swift Reel), swap
bait with **Q/E** to tempt different species, and chain catches for combo
bonuses before dusk ends the day.

Everything is drawn and sounded in code: layered sunset sky, sun-glitter
water, a bending rod, splashes, bubbles, fireflies, and synthesized
WebAudio splashes, plips, reel clicks and catch chimes. No external assets,
no network, no build step.

## Controls

- **Mouse** — aim the cast
- **Hold + release Click / Space** — charge and throw the cast
- **Click / Space on the !** — set the hook
- **Hold Click / Space** — reel in; release when tension is red
- **A / D** (or arrow keys) — counter the fish's run
- **Q / E** — change bait · **1 / 2 / 3** — buy upgrades
- **L** — catch log & shop · **P** — pause · **M** — mute · **R** — new day

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or serve the `game/` folder with any static HTTP server and open
`game/index.html` in a desktop browser. Screenshot scenes are staged
deterministically with `?shot=cover|reel|log|dusk&seed=1`.

Entered in the make.fun bounty
[best-fishing-game-20261213-1200](https://make.fun/bounty/best-fishing-game-20261213-1200).
