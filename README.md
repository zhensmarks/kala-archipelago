# Kala Archipelago — The Lantern Isles

[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/zhensmarks/kala-archipelago/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/zhensmarks/kala-archipelago/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

This is not a delivery game: it is about relighting a darkened
archipelago. A storm snuffed out the six beacons of the Lantern Isles —
walk the shores, sail the straits, and restore the isles island by
island, lantern by lantern, until the whole chart burns gold again.

Entered in the [make.fun](https://make.fun) bounty
[Make the best open world game](https://make.fun/bounty/best-open-world-game-20261224-0000).

An original, complete, offline open-world island adventure for the make.fun
bounty **"Make the best open world game"** ($175 pool, 50 paid places,
winner $35, no entry fee; deadline Sunday 27 Dec 2026 07:00 WIB; blind
rounds 25 Dec 19:00 and 26 Dec 13:00 WIB).

What sets this archipelago apart is the sea itself: six named **strait
currents** (teal chevron ribbons on the water and the chart) really carry
your Skiff, and a **veering wind** (visible ribbons, green compass arrow)
fills or fights your sail, so every crossing is a routing decision. Above
it all circles the **sky-whale** — a lantern-strung giant whose shadow
crosses the straits; call it from a charted lookout on a relit isle and
**ride it** over the whole archipelago, landing on any isle you choose:
three traversal modes (foot, sail, sky). Ashore, a **field guide** of 8
signature creatures, a **lookout post** and a framed **photo spot** on
every one of the 7 isles reward exploring on foot; glow shells are a real
economy — hold them for upgrades or spend them **restoring** each isle's
old lanterns for good; and three **neighbour errands** tie cargo, field
guide and restoration together, with islanders who notice what you have
mended. 7 isles, 6 beacons, 8 creatures, 7 photo views, 14 achievements.

## How to play

Open `game/index.html` in a desktop browser (works from `file://`, no
network, no dependencies, no external assets — everything is drawn in code).

| Control | Action |
|---|---|
| WASD / Arrow keys / click | Walk and sail |
| E | Talk, board the Skiff, step ashore, relight beacons, load/deliver cargo, mend old lanterns, take photos, call/land the sky-whale |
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

Features: seven named islands with distinct palettes/landmarks
(village + market with bunting, laundry and lantern posts, striped
lighthouse with rotating beam, coral atoll + stone arch, volcano with lava
pools and a smoke plume, giant mangrove, indigo star-pool isle, windmill
terraces); textured terrain (grass tufts, flower meadows, cliff-shadow
shores, animated foam, sun glitter on the water, cloud shadows); three
traversal modes (foot + Skiff moored at every dock, wake foam, pennant and
sail emblem + the rideable sky-whale: it circles the archipelago casting a
vast shadow on the sea, answers a call (E) from a charted lookout on a
relit isle — or beacon-less Mistral Steps — flies free with WASD/click
over sea and isles at zoomed-out camera, and lands you on any isle with E);
compass ribbon with objective marker; quest tracker with
large objective text, golden dotted route in-world, minimap with route,
full chart overlay with named islands, lit/dark beacon markers and
discovery fog that lifts as you land; 8 named NPCs who stroll their posts
and talk; sea turtles, butterflies, birds, jellyfish that slow your hull;
day–night cycle with golden hour, stars, fireflies and lantern glow;
clouds and rain squalls (squall wind speeds your sail); health/stamina;
24 glow shells on the shores (plus 3 gifted by neighbour errands, 27
obtainable in all); shells in hand unlock upgrades — Swift Sails (6 held),
Bright Lantern with shell magnet (12), Sure Boots (18) — or spend 2 held
shells to permanently mend each isle's old lantern post (glowing lantern
string + flower ring, journal count, Isle Mender achievement at 3), so
mending trades against upgrades; six named strait currents
(chevron ribbons on the water and the chart) that really carry the Skiff —
riding one is faster, fighting one slower; harbour cargo at every dock
(load a crate of the island's goods with E, sail it to the named isle,
deliver for a harbour meal that restores health/stamina; destinations
rotate); a camera that eases out at sea to frame both shores; elevation
terraces with cliff/rim shading, sun-following shadows and sail
reflections; a veering wind that fills or fights the sail (read it from
drifting leaves and the green compass arrow); dark beacons smoulder a
smoke column readable across the strait; a field guide of 8 signature
creatures, one per habitat — walk or sail up close and observe with E to
stamp the journal; a lookout post on every island (telescope + wind
pennant) that charts the island and stamps the journal; a photo spot on
every isle (tripod camera, gold ring, named view — E for flash + photo
card, 7 views in tracker/journal/minimap, Seven Views achievement);
fast travel
between lit beacons (F); three neighbour errands that ride those systems
— Sella's ember-stone cargo from Cinderpeak, Pip's dusk-moth field-guide
news, Ivo's mended Gullspire dock lanterns — tracked in the HUD and
journal, each gifting a glow shell and a hearty meal (Good Neighbour
achievement for all three), while islanders remark on their own mended
lanterns and relit beacon when you talk; captain's journal with 14
achievements, field
guide checklist and lookout stamps (J); beacon light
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
  index.html       Entry page (1,122 bytes; limit 1 MiB). Loads the
                   classic scripts below in order; no bundler, works
                   offline from file://.
  style.css        Fullscreen canvas styling.
  logic.js         Pure world logic: islands, beacons, quest chain, routes,
                   collision, day-night, upgrades, fast travel,
                   achievements, strait currents, harbour cargo, save format.
                   No DOM; also require()-able from Node tests.
  state.js         Shared namespace, game state, world population.
  audio.js         Synthesised sound effects.
  save.js          Save / load / new game.
  quest.js         Interaction, beacons, cargo, NPC dialog.
  input.js         Keyboard and mouse listeners, movement vector.
  update.js        Per-frame simulation and camera.
  render-terrain.js Island palettes, baked terrain canvas, scenery shapes.
  render-actors.js Boats, people, beacons in the world.
  render-details.js Labels, route, currents, cargo crates, critters.
  render-world.js  The dynamic world scene and sky tint.
  render-hud.js    Quest tracker, compass, minimap, dialog box.
  render-screens.js Title, chart overlay, panels, frame composition.
  main-loop.js     Screenshot staging, self-test, boot, frame loop.
screenshots/       Exactly 4 real in-game captures, 1280×720 JPEG, each
                   well under 256 KiB (see table below).
tests/
  logic.test.cjs    Node tests for the pure logic.
```

Total game source = 162,254 bytes (under the 163,840-byte / 160 KiB dossier cap); `game/` is
16 files, far under the 993-file / 48 MiB limits. No script, image, sound or
font is loaded from outside `game/` (verified by grep: no `http(s)://`,
CDN or `url(` references).

## Screenshots (contact-sheet order)

| File | Scene | Size |
|---|---|---|
| `screenshots/01-cover.jpg` | Transformation frame: storm-dark sea, relit Gullspire lighthouse beaming gold at left, the lantern-strung sky-whale crossing the strait, dark Cinderpeak above, chapter card "RELIGHT THE BEACONS — 2 of 6", minimap gold vs grey isles, tracker Photos 2/7 | 1280×720, 162,493 B |
| `screenshots/02-boat.jpg` | "SAIL THE CURRENTS" chapter card: riding the Mangrove Current with a north-east wind toward Verdant Crown, cargo crate on deck, Tideglass photo spot ashore | 1280×720, 194,311 B |
| `screenshots/03-guide.jpg` | "FIELD GUIDE 5/8" chapter card: Ember Kid on Cinderpeak, photo-spot camera + "Cinderpeak Crater — 3 of 7 views" photo card, lava pools, Ashen Beacon | 1280×720, 192,314 B |
| `screenshots/04-beacon.jpg` | "RESTORE THE ISLES 3/7" chapter card: restoration at night on Nocturne Isle, First Lantern relit, mended star lanterns, photo spot, Keeper dialog | 1280×720, 156,122 B |

Captured headlessly from the real game via staging parameters that set up
camera/state without affecting normal play:
`game/index.html?scene=cover|boat|map|beacon` (also `scene=title`).

## Tests (all run, all passing)

- `node tests/logic.test.cjs` — 33 tests: beacons on land, docks sailable,
  islands disjoint, quest chain order/completion, route waypoints via
  docks, stamina, day-night, seeded RNG, save round-trip, shell sampling,
  shell upgrades at 6/12/18, fast-travel hops, journal achievements,
  visited-island save round-trip, strait currents, cargo rotation,
  field-guide habitats, lookouts on land, wind boost, sightings/lookout
  save round-trip, restoration sites on land, mending paid from shells
  held (trading against upgrades), mended/spent save round-trip,
  photo spots on land one per isle, sky-whale orbit + call rules,
  photo/whale achievements and save round-trip.
- In-browser self-test `game/index.html?test=1` — 33 PASS: dialog with
  Mara, quest advance, all six beacons lit via interact, board/step
  ashore, walking collision stays on land, win screen, fast travel,
  cargo load/deliver, current drift, upgrades active, discovery
  tracking, creature observation, lookout charting, lantern restoration
  spending held shells (and stopping when they run out), photo spot
  stamping, sky-whale call/arrive/mount/free-flight/land, wind boost, save
  persistence including mended lanterns, photos and whale rides.
  Verified headless from `file://`; no console errors.
- Build determinism: `MAKEFUN_OUTPUT_DIR=/tmp/out1 node main.ts` and again
  to `/tmp/out2` → `diff -r` clean (byte-identical), `dossier.json` parses.

## Submission status

Submitted to the bounty from this repo (public, created after the bounty
opened; `.makefun/owner.json` names the entrant wallet; kit vendored
unmodified in `vendor/`). Design references (human-made games only) and
the lessons taken from them are recorded in `REFERENCES.md` — mechanics
and composition lessons only; no names, art, text or code copied.

## Credits

Game design, code and art: original, written for this bounty.
Island/quest/dialog package adapted from Ultima's help notes
(Mara/Sella/Pip/Nia, six distinct island palettes, screenshot checklist).
