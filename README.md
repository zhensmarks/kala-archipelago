# Kala Archipelago — The Lantern Isles

[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/zhensmarks/kala-archipelago/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/zhensmarks/kala-archipelago/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

Entered in the [make.fun](https://make.fun) bounty
[Make the best open world game](https://make.fun/bounty/best-open-world-game-20261224-0000).

An original, complete, offline open-world island adventure for the make.fun
bounty **"Make the best open world game"** ($175 pool, 50 paid places,
winner $35, no entry fee; deadline Sunday 27 Dec 2026 07:00 WIB; blind
rounds 25 Dec 19:00 and 26 Dec 13:00 WIB).

> A storm snuffed out the six beacons of the Lantern Isles. Walk the shores,
> sail the straits, and relight them — island by island, lantern by lantern.

## How to play

Open `game/index.html` in a desktop browser (works from `file://`, no
network, no dependencies, no external assets — everything is drawn in code).

| Control | Action |
|---|---|
| WASD / Arrow keys / click | Walk and sail |
| E | Talk, board the Skiff, step ashore, relight beacons, load/deliver cargo |
| Shift | Sprint (watch stamina) |
| M | Chart of the Lantern Isles (full map, fog lifts as you explore) |
| F | Ride a lit beacon's light to the next lit beacon (fast travel) |
| J | Captain's journal: achievements + upgrades |
| H | Help · Esc/P pause · 0 mute |

Quest chain **Relight the Lantern Isles** (8 steps): meet Mara the ferryman
in Lanternwick → relight the Lanternwick lantern → sail to Gullspire Rock →
wake the Drowned Gate on Tideglass Atoll → cross Cinderpeak's lava to the
Ashen Beacon → light the Mother Mangrove on Verdant Crown → wake the First
Lantern on Nocturne Isle → return to Mara. Beacons can also be lit out of
order; the quest catches up. After the ending, free-roam continues.

Features (v3): seven named islands with distinct palettes/landmarks
(village + market with bunting, laundry and lantern posts, striped
lighthouse with rotating beam, coral atoll + stone arch, volcano with lava
pools and a smoke plume, giant mangrove, indigo star-pool isle, windmill
terraces); textured terrain (grass tufts, flower meadows, cliff-shadow
shores, animated foam, sun glitter on the water, cloud shadows); two
traversal modes (foot + Skiff moored at every dock, wake foam, pennant and
sail emblem); compass ribbon with objective marker; quest tracker with
large objective text, golden dotted route in-world, minimap with route,
full chart overlay with named islands, lit/dark beacon markers and
discovery fog that lifts as you land; 8 named NPCs who stroll their posts
and talk; sea turtles, butterflies, birds, jellyfish that slow your hull;
day–night cycle with golden hour, stars, fireflies and lantern glow;
clouds and rain squalls (squall wind speeds your sail); health/stamina;
24 glow shells that unlock permanent upgrades — Swift Sails (6), Bright
Lantern with shell magnet (12), Sure Boots (18); six named strait currents
(chevron ribbons on the water and the chart) that really carry the Skiff —
riding one is faster, fighting one slower; harbour cargo at every dock
(load a crate of the island's goods with E, sail it to the named isle,
deliver for a harbour meal that restores health/stamina; destinations
rotate); a camera that eases out at sea to frame both shores; elevation
terraces with cliff/rim shading, sun-following shadows and sail
reflections; fast travel between lit beacons (F); captain's journal with
8 achievements (J); beacon light
pillars and celebration fanfare; title/pause/help/win screens; autosave
in `localStorage`; synthesized SFX with mute.

## Repository layout

```
main.ts            Build entry (Node 22, stdlib only): copies game/ +
                   screenshots/ to $MAKEFUN_OUTPUT_DIR (default /output)
                   and writes dossier.json. Deterministic output.
package.json       ESM marker so Node runs main.ts directly.
LICENSE            MIT (OSI) license at root.
game/
  index.html       Entry page (674 bytes; limit 1 MiB).
  style.css        Fullscreen canvas styling.
  logic.js         Pure world logic: islands, beacons, quest chain, routes,
                   collision, day-night, upgrades, fast travel,
                   achievements, strait currents, harbour cargo, save format.
                   No DOM; also require()-able from Node tests.
  game.js          Rendering (baked terrain + dynamic world), input,
                   interaction, HUD, map overlay, staging, self-test.
screenshots/       Exactly 4 real in-game captures, 1280×720 JPEG, each
                   well under 256 KiB (see table below).
tests/
  logic.test.cjs    Node tests for the pure logic.
```

Total game source ≈ 99.6 KB (under the 160 KiB dossier cap); `game/` is
4 files, far under the 993-file / 48 MiB limits. No script, image, sound or
font is loaded from outside `game/` (verified by grep: no `http(s)://`,
CDN or `url(` references).

## Screenshots (contact-sheet order)

| File | Scene | Size |
|---|---|---|
| `screenshots/01-cover.jpg` | Golden-hour Lanternwick dock: character at the cargo crates, moored Skiff, lit village lantern + market, open water, compass, route + minimap + objective, cargo prompt | 1280×720, 136,029 B |
| `screenshots/02-boat.jpg` | Riding the Mangrove Current between Tideglass Atoll and Verdant Crown: cargo crate on deck, delivery crates + route dots at the dock, chevron current, cargo tracker row | 1280×720, 139,507 B |
| `screenshots/03-map.jpg` | Full chart: 7 named islands, discovery fog, gold/grey beacons, dashed route via docks, current chevrons, cargo marker, objective star, legend | 1280×720, 88,560 B |
| `screenshots/04-beacon.jpg` | Night on Nocturne Isle: First Lantern relit (6 of 6 banner), Keeper dialog, lantern glow, stars | 1280×720, 114,137 B |

Captured headlessly from the real game via staging parameters that set up
camera/state without affecting normal play:
`game/index.html?scene=cover|boat|map|beacon` (also `scene=title`).

## Tests (all run, all passing)

- `node tests/logic.test.cjs` — 15 tests: beacons on land, docks sailable,
  islands disjoint, quest chain order/completion, route waypoints via
  docks, stamina, day-night, seeded RNG, save round-trip, shell sampling,
  shell upgrades at 6/12/18, fast-travel hops, journal achievements,
  visited-island save round-trip.
- In-browser self-test `game/index.html?test=1` — 12 PASS: dialog with
  Mara, quest advance, all six beacons lit via interact, board/step
  ashore, walking collision stays on land, win screen, fast travel,
  upgrades active, discovery tracking, save persistence.
  Verified headless from `file://`; no console errors.
- Build determinism: `MAKEFUN_OUTPUT_DIR=/tmp/out1 node main.ts` and again
  to `/tmp/out2` → `diff -r` clean (byte-identical), `dossier.json` parses.

## Submission status — what is NOT done yet

Nothing has been submitted, no login was used, and no credentials or backup
files were touched. Remaining before a v1 submission:

1. **Kit not yet vendored.** Downloading the public kit
   (`https://make.fun/c/best-open-world-game-20261224-0000/kit`) failed from
   the build environment, so `vendor/makefun-game.ts` is **absent** and was
   not fabricated. `main.ts` therefore generates `dossier.json` locally
   (deterministic, valid JSON) and prints a warning. Once the kit is
   available: copy `vendor/makefun-game.ts` in **unmodified**, read
   `RULES.txt`, and adjust the single marked `KIT-CALL` site in `main.ts`
   to the kit's exact `buildDossier` signature (also check whether the kit
   wants `serve.ts` / `shots.json` from the starter, and whether its
   `package.json` should replace the one here).
2. **Repo vs source bundle — decision pending (Dex + abeng).** This folder
   is ready to become either. Note for the source-bundle path: the kit's
   init/anchor step is supposed to run in a fresh repo *before* game code
   is written; this code was written first, so confirm with the kit rules
   whether the anchor can be applied now or whether the public GitHub repo
   path (created after the bounty opened on 24 Dec) is the safer route.
   No GitHub repo has been created.
3. **Agent-session transcript** must accompany the submission (handled by
   Dex/abeng; this build session started after the bounty opened).
4. Final entry approval by abeng before submitting. A first submission
   before the 25 Dec 19:00 WIB blind round is the target; improvements can
   follow in later submissions (max 10/day UTC, 20 total, last one counts).

## Credits

Game design, code and art: original, written for this bounty.
Island/quest/dialog package adapted from Ultima's help notes
(Mara/Sella/Pip/Nia, six distinct island palettes, screenshot checklist).
