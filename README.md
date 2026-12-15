# TURNSTONE: Weaponize Enemy Intent — 9 Regions, 4 Gear Tools, 4 Enemies, 3 Quests

[![make.fun](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![entry](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/GeMseN-Test/mountain-calls-roguelike.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/GeMseN-Test/mountain-calls-roguelike/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/GeMseN-Test/mountain-calls-roguelike/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

An original ASCII roguelike for **When the Mountain Calls**. One adventurer
`@` crosses a seeded mountain pass of nine connected regions, one keyboard
turn at a time. Each seed sets exactly one quest — recover a relic, break a
curse, or drive out a beast — and a true clue points the way.

## The one decision

Every beast declares its intent: the exact tile, the exact damage, next
turn. The red tile is a promise. Your game is deciding where that promise
lands. Step off it, brace behind your pick, kick the wolf toward the drop —
or ring the Pilgrim Bell and bend its pounce onto rock, ice or open air, so
the mountain attacks for you.

The forecast panel runs the real simulator on a clone of the state, so every
line is exact: `0 damage · mountain crash · bell 1/2`. No guesses, ever.

## Gear is the choice

You carry two tools: the bell always, plus one you swap at caches.

- **Pilgrim Bell** (B) — bend the nearest declared intent onto rock, ice or
  the drop. 2 charges; springs refill it. Beside the summit shrine it breaks
  a curse.
- **Crampons** (K, region 2) — never slide on ice; kick an adjacent enemy.
- **Climbing Rope** (R, region 3) — drag an enemy up to two tiles toward you;
  anchored, you cross open gaps.
- **Ice Pick** (P, region 5) — break cracked rock, or brace for 0 intent
  damage; bump attacks hit for 3.

Four enemies, each a different promise: pouncing wolf, charging ram,
cursing wraith, sweeping bear. Terrain decides fights: ice slides, rock
stops charges hard, bridges cross drops, and the drop takes anyone.

## The way home is changed

Finish the quest and an avalanche answers: the Frozen Teeth bridge and the
Long Bridge middle are gone, wolves den in the quiet regions where none survived, and you cross
the changed pass home — ice ledge, rope, or the long exposed route. Death
ends the run and reports its outcome; so does walking out alive.

## Play

Serve the folder with any static server and open `game/index.html`:

```sh
python3 -m http.server 8080
# then open http://localhost:8080/game/
```

Arrows/WASD move or strike, B bell, K/R/P tool, E cache or spring, `.` wait,
Enter same seed, N new seed. Add `?seed=4817` for a fixed mountain.

## Structure

One job per file: `rng.js` seeded pass and quest, `regions.js` nine region
builders, `gear.js` four tools, `enemies.js` four intents, `sim.js` the turn
itself, `forecast.js` exact previews from the same simulator, `render.js`
the ASCII pass and decision panel, `input.js` keyboard turns, `shots.js`
staged screenshot moments, `main.js` wiring. `test/bot.mjs` proves 300-seed
connectivity, forecast honesty, bell crash, ice slide, avalanche return,
death and victory.

Original ASCII art and code; no external assets, nothing to credit but the
mountain. MIT licensed.
