# Architecture

One idea runs through it: **the rules don't know there is a screen, and the story is data.**

That is what lets robots play thousands of days to test the balance, and lets you write day seven without touching the market.

```mermaid
flowchart TD
  scenes["scenes/<br>menu, opening, night, paper,<br>room, pit, count, office, pack, pier,<br>ending, edition"]
  app["app/<br>which scene, which day, saving"]
  ui["ui/<br>drawing, sound, speech, clock"]
  story["story/<br>seven days, clients, powers, paper,<br>tutorial, money between days"]
  sim["sim/<br>the rules of one day"]
  bots["tools/<br>bots, campaign, pictures"]
  scenes --> app & ui & story & sim
  app --> ui & story & sim
  ui --> app & sim
  story --> sim
  bots --> story & sim
```

| Folder       | Job                                                                                            | May use              |
| ------------ | ---------------------------------------------------------------------------------------------- | -------------------- |
| `src/sim`    | Rules of one trading day. Plain JSON state. Same seed and same moves always give the same day. | nothing              |
| `src/story`  | The seven days, the tutorial, the opening, the cast's lines, money between days.               | `sim`                |
| `src/ui`     | Canvas drawing, sound, speech bubbles, the shared clock.                                       | `sim`, `app`         |
| `src/app`    | Which scene is showing, the current day, saving.                                               | `sim`, `story`, `ui` |
| `src/scenes` | One file per screen. Joins the rest together.                                                  | everything           |

`tests/architecture.test.ts` enforces this table. If it fails, move the code.

## How a day runs

```
click → apply(day, command) ─┐
clock → step(day)            ├→ day.events → show(event)      pictures and sound
                             │             → director.feed()  speech, tutorial freezes
                             └→ day (JSON) → positions, chips, pictures
```

- **Commands in, events out.** The player can only change a day through `apply()`. The screen only learns what happened by reading events.
- **Fixed steps.** The market moves in steps of 0.1 seconds, however fast the screen draws.
- **One pot.** `step()` snapshots exposure before advancing the clock. The stalls and interventions record signed movements. `post()` in `sim/shared.ts` uses that same multiplier for all of them. Stable move keys break ties, including Blessing. Current gains can cover simultaneous losses. Only the chips actually paid enter the ledger.
- **Payouts.** The first whole payment for a move reaches `combine()`. Client completions reach `demand()`. Both can emit a score receipt. `ui/payout.ts` reads it in the pit and at the count. The best receipt lives only in the day.
- **One remainder per stall.** A positive or negative fraction carries until a whole chip posts or the day ends. A move keeps its own record of fixed bonuses, deductions and cover across exits. Each stall marks finished moves. After the whole batch posts, the desk closes only positions whose own move ended. Outside shocks post to the same pot and leave the target's order alone. Automatic closures emit `closed` and never masquerade as manual commands. The copier runs last and waits for its source’s native finish.
- **Deal receipts.** `sim/desk.ts` records the first whole payout of each move and runs the permanent contracts on that receipt. Each copy sees the original payout. The Bay bonus and stake stay separate until taken or settled. Version ten’s fixed terms still use `reckon()` and a separate ordinary remainder. The count subtracts `adjusted` from each stall and adds `effects` once by faction.
- **Mags’s demonstrations.** Each notebook example advances its own seeded day while the story clock waits. The pictures use the trading floor’s own drawing functions.
- **Still pictures.** Anything in the office that doesn’t move goes through `still()` in `ui/ink.ts`, which draws it once and keeps it. Its key has to name everything the picture depends on. Faces and props use `stamp()`, which does the same for something small, and its box has to have room for all of it. Anything drawn twelve times a second takes turns, so no one frame has all of it to do. `ui/pace.ts` drops the resolution if a machine can’t keep up, and puts it back if that didn’t help.
- **One clock.** Staged moments use `after(seconds, …)` from `ui/clock.ts`, never `setTimeout`, so tests and filming can step through them.

## Where does it go?

| I want to…                                     | Open                                                                                                               | Notes                                                                                                                                                                                                        |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Write or reorder the story                     | `story/days.ts`                                                                                                    | Each day is a headline, the board in display order, a setup and beats                                                                                                                                        |
| Make someone speak at a certain moment         | `beats` in that day                                                                                                | `when` it happens, `only` if a condition holds, optionally freeze `until` a trade                                                                                                                            |
| React to something from days ago               | `only` in a beat                                                                                                   | It's given the whole `Campaign`                                                                                                                                                                              |
| Change the tutorial                            | `story/tutorial.ts`                                                                                                | It is just a day with scripted news and freezing beats                                                                                                                                                       |
| Change the opening                             | `story/opening.ts`                                                                                                 | A list of beats. The one with `buy` waits for you. Skipping already works                                                                                                                                    |
| Change what happens overnight                  | `story/nights.ts` for words and sounds, `ui/overnight.ts` for the pictures                                         | One film a night, and one window                                                                                                                                                                             |
| Make something big happen in a day             | `acts` in `story/days.ts`                                                                                          | `stage()` in `sim/day.ts` runs them                                                                                                                                                                          |
| Change what's outside the window               | `story/world.ts`                                                                                                   | One line a day. `ui/scene.ts` draws it                                                                                                                                                                       |
| Change the ending                              | `story/finale.ts` for the words, `story/endings.ts` for how each client ended up                                   | Locking up is `scenes/pack.ts`, the thing and the wall are `scenes/ending.ts` and `ui/farewell.ts`, the front page and PENNY are `scenes/edition.ts`. A new client needs a line for the wall and three fates |
| Add something to save                          | `KEEPSAKES` in `story/finale.ts`, and a drawing in `ui/keepsakes.ts`                                               | Give it an `ashore` line if it wouldn't be true for somebody who stayed                                                                                                                                      |
| Change what leads the paper                    | `size` where the news is made in `story/campaign.ts`                                                               | The biggest leads. `story/paper.ts` sorts them                                                                                                                                                               |
| Add a menu item                                | `scenes/menu.ts`                                                                                                   | Add a button, and a scene for it to open                                                                                                                                                                     |
| Add a client, or a visit                       | `story/clients.ts`                                                                                                 | A visit names its day, and it's always the same mission. A new client also needs an id in `sim/types.ts`, a mission in `MISSIONS`, a face in `ui/faces.ts` and a voice in `ui/voices.ts`                     |
| Change what anything costs                     | `story/money.ts`                                                                                                   | Then run `npm run campaign`                                                                                                                                                                                  |
| Change what somebody says in the evening       | `POWERS` in `story/powers.ts` and `afterWork` in `story/lines.ts`                                                  | Each leader has an introduction, eight return visits and six calls. Each colleague has seven evenings.                                                                                                       |
| Change what your colleagues say                | `MORNINGS`, `EVENINGS` and `LAST` in `story/lines.ts`                                                              | One set for each morning, one scene a night, and four last nights                                                                                                                                            |
| Change how busy it is                          | `story/score.ts` for starts, `story/days.ts` and `story/tutorial.ts` for rests                                     | Run `npm run pace` for the averages or `npm run pace -- trace 7 12` for day seven with seed 12                                                                                                               |
| Change or add a deal                           | `OFFERS` in `sim/content.ts` for the words, `sim/press.ts` for scoring, `sim/desk.ts` for banking and legacy terms | Keep `tests/press.test.ts` and `tests/desk.test.ts` in step. Run `npm run bots` and `npm run campaign`. `DEALS` is for older saves.                                                                          |
| Change a mission, a perk or a grudge           | `MISSIONS`, `FEES` and `instalment` in `sim/content.ts` for the numbers, `sim/missions.ts` for how it works        | The words are in `story/terms.ts`, and the picture is `ui/visitors.ts`, `ui/pit-scene.ts` and `scenes/moment.ts`                                                                                             |
| Change how somebody sounds                     | `ui/voices.ts`                                                                                                     | One line each                                                                                                                                                                                                |
| Change how loud a sound is                     | `MIX` in `ui/audio.ts`, `loud` in `ui/voices.ts`                                                                   | Both were set by measuring. The ship's horn stays the loudest.                                                                                                                                               |
| Change how a client's job is tried at the desk | `sim/handshake.ts` for the rules, `ui/handshake-art.ts` for the picture                                            | It can be started again, never lost.                                                                                                                                                                         |
| Change what a stall's card says                | `how` and `signs` in `STANDS`                                                                                      | It's shown the first time and kept in Rules                                                                                                                                                                  |
| Add a small picture or icon                    | `ui/drawings.ts`                                                                                                   | Anything that stands for a word carries that word for screen readers                                                                                                                                         |
| Change how a stall behaves                     | `sim/stalls.ts`                                                                                                    | Each has `begin`, `live` and `tell`. `tell` is what a careful player can see, in words. Whatever it says must also be in the picture                                                                         |
| Add a stall                                    | `STANDS` in `sim/content.ts`, then `sim/stalls.ts`                                                                 | Then its picture in `PROPS` in `ui/pit-scene.ts`, a face in `ui/faces.ts`, four headlines in `story/powers.ts`, and the days that use it                                                                     |
| Add a kind of promise                          | `JobKind` in `sim/types.ts`, then `sim/missions.ts`                                                                | And how it reads in `story/terms.ts`                                                                                                                                                                         |
| Change any number                              | `TUNING` in `sim/content.ts`                                                                                       | Then run `npm run bots`                                                                                                                                                                                      |
| Change how something feels                     | `show()` in `scenes/pit.ts`                                                                                        | Every event's shake, sound and reaction is in one place                                                                                                                                                      |
| Add or remove music                            | `src/assets/music/`                                                                                                | The file's name is what the player shows. `app/soundtrack.ts` says which song goes where and how muffled it is. `ui/music.ts` plays it, and `ui/player.ts` is the buttons                                       |
| Change where things are in the pit             | `cell()` in `scenes/pit.ts` and `#cells` in `style.css`                                                            | The page lays out the windows, and the canvas draws the stalls behind them                                                                                                                                   |
| Change the drawing                             | `ui/scene.ts` (the office), `ui/pit-scene.ts` (the pit), `ui/count-scene.ts` (the count)                           | It reads `view` and knows no rules                                                                                                                                                                           |
| Add a new screen                               | new file in `scenes/`, then `go(it)`                                                                               | Clean up in `exit()`                                                                                                                                                                                         |

## What gets into the game

Words are cheap to make, so the gate is approval.

1. An agent writes a draft as data, in one of the files above.
2. `npm run content` puts every line of it on one page, `docs/CONTENT.md`.
3. The owner reads that page and adds the ids they like to `story/approved.ts`.
4. A build with `VITE_APPROVED_ONLY=1` leaves out every client and conversation not on the list. Stands and days are listed for reading but not filtered, because the game can't run without them.

## Choices worth knowing about

- **No game engine.** The game is rules, words and one drawn room. TypeScript and canvas keep all of it testable without a screen. If you later want physics or a walkable world, that is when to reconsider.
- **No ECS.** There are about ten things in play, not ten thousand. Plain objects are easier to read and to save.
- **Pounds and chips never meet.** `sim` only knows chips. `story/money.ts` knows what one is worth. They change hands twice a day, in `bankDay()`.
- **You can only lose what you bought in for.** The rest of your money stays in the bank, so one bad day is only a bad day.
- **Decide, show, then do.** Every stall decides what's next, puts it in the picture, and only then does it. `tell()` reads the same notes the picture does, so they can't disagree, and a test checks that what happened is what was shown.
- **Missions have their own dice.** `day.side` is separate from `day.rng`, so nobody's mission ever changes a price. A test checks that as well.
- **One thing in the middle at a time.** Moments wait in a queue, so two people can never ask for opposite things.
- **After trading.** The moving chips in `ui/chip-table.ts` are for play. Only the count ledger sets the balance. Version 12 moves ten-day saves into the seven-day week (`WEEK` in `story/campaign.ts`). Version 14 adds `took`, what you saved on the last night. Your best week and who was on the wall are kept apart from the story, in `app/save.ts`. After the count, `scenes/office.ts` handles conversations and passage. Every day goes straight there.
- **Saves have a version.** When the shape of `Campaign` changes, raise `SAVE_VERSION` and convert old saves in `upgrade()` in `story/campaign.ts`.

## Getting to Steam

`npm run build` makes a folder of plain files that uses relative paths, so it can be wrapped with Electron without changing the game. Replace the three functions in `app/save.ts` to write files instead of browser storage, which is what Steam Cloud needs. Leave this until the first three days are fun.
