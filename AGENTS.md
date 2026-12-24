# Shorting Doomsday

A dark comedy trading game in TypeScript and canvas, with no game engine. You get rich from the end of the world, then buy a way out for your three-person office.

This file is for every coding agent. `CLAUDE.md` only points here, so change this one.

## Read first

| Before you…                                       | Read                                        |
| ------------------------------------------------- | ------------------------------------------- |
| Move code or add a file                           | `docs/ARCHITECTURE.md`                      |
| Change how anything plays, looks, sounds or reads | `docs/DESIGN.md`                            |
| Build a new feature or day                        | `docs/DIRECTION.md`, then `docs/ROADMAP.md` |
| Review a change, yours included                   | `REVIEW.md`                                 |
| Release or publish anything                       | `DEPLOY.md`                                 |

`docs/DIRECTION.md` marks each idea as **Built**, **Agreed** or **Proposed**. Don't build something Proposed unless the owner asks for it.

## Commands

| Command            | When                                                                                                        |
| ------------------ | ----------------------------------------------------------------------------------------------------------- |
| `npm run dev`      | Play it at http://localhost:5173                                                                            |
| `npm run check`    | Types and tests. Before every commit.                                                                       |
| `npm run bots`     | After changing any rule or number. Put the table in the pull request.                                       |
| `npm run pace`     | After changing how stalls warn you, or how many do at once.                                                 |
| `npm run campaign` | After changing story prices or the money between days.                                                      |
| `npm run story`    | After changing the story or any screen. Run `npm run build` first. It clicks through all seven days.        |
| `npm run shots`    | After changing anything visible. Then open the pictures. First time: `npx playwright install chromium`.     |
| `npm run reel`     | To watch every scene without playing it. Films them, then open `reel/index.html`. `-- night` films one set. |
| `npm run perf`     | After changing what's drawn every frame. Run `npm run build` first. `-- pit --why` says where the time goes. |
| `npm run content`  | After changing any words. It rewrites `docs/CONTENT.md`.                                                    |
| `npm run format`   | Before committing.                                                                                          |

## Rules that are not up for debate

- `src/sim` and `src/story` are pure: no DOM, no timers, no `Math.random`, no `Date`. Use `rnd(day)` for chance.
- Players change a day only through `apply()`. Screens learn what happened only from `day.events`.
- Timed moments use `after()` from `ui/clock.ts`, never `setTimeout`.
- New content is data: `sim/content.ts`, `story/clients.ts`, `story/money.ts`, `story/powers.ts`, `story/days.ts`, `story/paper.ts`, `story/tutorial.ts`, `story/opening.ts`, `story/finale.ts`. If content needs an `if` about one day or one stand inside the rules, add an option to `DaySetup` or `StandDef` instead. How one stall behaves lives in `sim/stalls.ts`, what people want from you while you trade in `sim/missions.ts`, and what a deal does is a line in `DEALS` plus the code in `sim/day.ts` that makes that line true.
- **Never add an id to `story/approved.ts`.** Only the owner approves content. If you change the words of something approved, take it off the list and say so.
- Anything the picture tells you about a stall is true, and comes from its own state in `sim/stalls.ts`. There are no pounds, pence or percentages in the pit. **Nothing at a stall changes without about two and a half seconds of warning** (`TUNING.warn`), and a test watches every stall to make sure.
- **Getting in and out always works, at once.** One press buys, shorts or cashes out. Nothing may block it, delay it or hide it. A mission can fail because you did it, and that's all.
- A deal's line in `DEALS` is true, and it only changes what your chips do: never how a stall behaves, what it shows, or anybody's luck.
- If the shape of `Campaign` changes, raise `SAVE_VERSION` and convert old saves.
- Never loosen a test to make it pass. Say what broke.

## How to work

1. Say in a sentence or two what you will change and how you will know it worked.
2. Make the smallest version that can be played. One idea per pull request.
3. Run the commands above that apply.
4. Review your own change against `REVIEW.md`.
5. Report what changed, what you checked, what you could not check, and **what the owner should try by hand**.

Work on a branch and open a pull request. **`main` is the live game**, so anything merged is released. Don't push to `main`, merge, deploy, tag a release or add a dependency unless the owner asks.

## What the owner decides

Stop and ask about these. Offer two or three options and say which you would pick.

- How something feels: timing, shake, sound, silence.
- Important lines. Minor headlines are yours to draft.
- A new system, screen, character or colour.
- Anything that makes the game kinder or crueller.

## Taste

- Writing is dry, short and British. Don't explain jokes.
- The picture is ink, bone and one red, with colour only for effects, one meaning each (`docs/DESIGN.md`). No gradients for shading. Moods are drawn faces, not emoji from a font.
- If it can be a picture, it isn't a sentence. Cut before you add.

What the owner has said they want from the game, in play after play. Anything new should fit all of it.

**Trading**

- **In and out, instantly.** One press buys, shorts or cashes out, with no delay, no lock and no "are you sure". Nobody can ever block it, whoever's angry with you.
- **The picture always tells the truth.** You can always see exactly what's happening at a stall. Nothing covers it, hides it, fakes it or turns the lights off.
- **No surprises.** If something changes, you saw it coming. If it's against you, you had time to get out.
- **Whole chips.** You can see one filling, and it's yours when it's full.
- **Every choice matters.** If the right move is always the same, it isn't a choice.

**People**

- **Everybody has a gimmick, and it's only theirs.** Every client, every power and every stall is one idea you could say in a sentence. If two feel alike, one of them changes.
- **One gimmick, for good.** A mission on day seven is the one you learned the first time. It doesn't grow a twist, and it doesn't get faster. Nothing piles up until it's overwhelming.
- **Make it obvious.** Say what's wanted, show where, and give enough time to do it. Let people miss one.
- **Missions are extra, and they're for showing off.** Saying no is free. Taking several pays more. They stack, and no two people ever want opposite things.
- **How you treat people lasts.** Friends and enemies change the pit for the rest of the story, and you can see it happening.
- **Everybody sounds like themselves.** You should know who's talking with your eyes shut.

**Deals**

- **A strong upside and a weakish catch.** It's a real trade, it's in character, and it isn't annoying to live with. No luck, and no deal that's right everywhere.
- **You know what you're signing.** What it does, how long for, and what they'll ring up about in the morning are all on the page.
- **If you can't say no, it can't hurt you.** The job they ring about pays chips and favour, and missing it costs nothing.

**Pace and feel**

- **Harder means more to juggle.** More stalls and more contracts if you want them. Never less time, worse luck or hidden information.
- **Start gently.** The first days are for learning, and they end no faster than they begin. A new stall gets a card the first time it's seen, and the card can be read again from any screen.
- **Less text.** Short bubbles, one click each, drawn moods, icons for stalls and powers.
- **It should feel good to press.** Chips that stack and land, sounds that climb, quiet after a loss.
- **A sound you'll hear ten times a day has to be pleasant the tenth time.**
