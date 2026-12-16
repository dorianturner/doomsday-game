# Shorting Doomsday

A dark comedy trading game in TypeScript and canvas, with no game engine. You get rich from the end of the world, then buy a way out for your three-person office.

This file is for every coding agent. `CLAUDE.md` only points here, so change this one.

## Read first

| Before you… | Read |
|---|---|
| Move code or add a file | `docs/ARCHITECTURE.md` |
| Change how anything plays, looks, sounds or reads | `docs/DESIGN.md` |
| Build a new feature or day | `docs/DIRECTION.md`, then `docs/ROADMAP.md` |
| Review a change, yours included | `REVIEW.md` |
| Release or publish anything | `DEPLOY.md` |

`docs/DIRECTION.md` marks each idea as **Built**, **Agreed** or **Proposed**. Don't build something Proposed unless the owner asks for it.

## Commands

| Command | When |
|---|---|
| `npm run dev` | Play it at http://localhost:5173 |
| `npm run check` | Types and tests. Before every commit. |
| `npm run bots` | After changing any rule or number. Put the table in the pull request. |
| `npm run pace` | After changing how stalls warn you, or how many do at once. |
| `npm run campaign` | After changing story prices or the money between days. |
| `npm run story` | After changing the story or any screen. Run `npm run build` first. It clicks through all ten days. |
| `npm run shots` | After changing anything visible. Then open the pictures. First time: `npx playwright install chromium`. |
| `npm run content` | After changing any words. It rewrites `docs/CONTENT.md`. |
| `npm run format` | Before committing. |

## Rules that are not up for debate

- `src/sim` and `src/story` are pure: no DOM, no timers, no `Math.random`, no `Date`. Use `rnd(day)` for chance.
- Players change a day only through `apply()`. Screens learn what happened only from `day.events`.
- Timed moments use `after()` from `ui/clock.ts`, never `setTimeout`.
- New content is data: `sim/content.ts`, `story/clients.ts`, `story/money.ts`, `story/powers.ts`, `story/days.ts`, `story/paper.ts`, `story/tutorial.ts`, `story/opening.ts`. If content needs an `if` about one day or one stand inside the rules, add an option to `DaySetup` or `StandDef` instead. How one stall behaves lives in `sim/stalls.ts`, and what a law does to it is a line in `RULES` plus the code that makes that line true.
- **Never add an id to `story/approved.ts`.** Only the owner approves content. If you change the words of something approved, take it off the list and say so.
- Anything the picture tells you about a stall is true, and comes from its own state in `sim/stalls.ts`. There are no pounds, pence or percentages in the pit. A law's line in `RULES` is true as well, and never says which way a price will go.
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
