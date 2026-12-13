# Lanternfall: The Ashen Banner

[![make.fun bounty](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/kai0x3/lanternfall-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/kai0x3/lanternfall-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

A complete, original turn-based tactics game that plays offline in a desktop
browser from its own files — entered in the make.fun bounty
[Make the best turn-based tactics game](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600).

Five lantern-bearers hold the last lit road against the Ashen Host across
three chapters: the ford at dusk, a gloamwood ambush, and the Dread Keeper
himself. Grid tactics where terrain is the plan — gloamwood hides (+2 DEF,
+15 avoid), watch hills reach further (+1 range, +10 hit), lantern forts
mend 6 HP a turn, and the black river decides where a battle can happen at
all. Every move previews its path and strike zone; every attack shows a
forecast with damage, hit, crit, and the counter coming back — and the
numbers never lie. A danger-zone overlay (G) shows everywhere the Ashen
could strike next phase.

## The squad

- **Serah, Lantern Knight** — armoured anchor, holds a bridge alone.
- **Bram, Ember Rider** — charge damage grows with tiles ridden.
- **Wren, Shoal Archer** — range 2–3, +50% against flyers, helpless up close.
- **Odile, Cinder Mage** — ember fire halves defence; Nova burns a cross.
- **Miren, Tide Cleric** — mends 12 HP; her light still stings the Ashen.

Against them: Ashen Thralls, Husk Archers, Cinder Cultists, river-crossing
Gloam Wraiths, and the Dread Keeper. The Ashen take kills when offered,
hunt the mender, and end their turns on covered ground. Survivors level up
between chapters; the fallen stay fallen. Three difficulties, a battle log
that explains every miss, synthesised sound, keyboard + mouse.

## Play

Serve `game/` with any static server (or `node serve.ts`) and open it in
desktop Chrome. No network requests, no build step, no libraries.

## Layout

- `game/` — the playable game (index.html + ES modules under `game/src/`,
  one job per file: units, maps, path, combat, ai, art, audio, render,
  input, main)
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to the
  output and writes `dossier.json` with `vendor/makefun-game.ts`
- `screenshots/` — four real renders of the game's own code

MIT licensed. Original idea, art, sounds and names.
