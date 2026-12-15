# Thirty Days Left

A dark comedy trading game in TypeScript. Read `docs/ARCHITECTURE.md` before moving code and `docs/DESIGN.md` before changing how anything plays, looks or sounds.

## Rules
- `src/sim` and `src/story` are pure: no DOM, no timers, no `Math.random`, no `Date`. Use `rnd(day)` for chance.
- Players change a day only through `apply()`. Screens learn what happened only from `day.events`.
- Timed moments use `after()` from `ui/clock.ts`, never `setTimeout`.
- New content is data: `sim/content.ts`, `story/days.ts`, `story/tutorial.ts`, `story/opening.ts`. If new content needs an `if` about one day or one tradeable in the rules, add an option to `DaySetup` or `Tradeable` instead.
- Any odds shown on screen must come from `sim/odds.ts` and be true.
- Raise `SAVE_VERSION` if the shape of `Campaign` changes, and convert old saves.

## Before saying something is done
1. `npm run check`
2. Changed a rule or number: `npm run bots`, and report the table. Holding must still beat selling early, and random play must stay close to the starting money.
3. Changed story prices or money: `npm run campaign`.
4. Changed anything visible: `npm run shots`, then **open the pictures** for desktop and phone and look at them.

Don't loosen a test to make it pass. Say what broke.

## Taste
- Writing is dry, short and British. Don't explain jokes. Offer a few options for important lines and let the owner pick.
- The picture is ink, bone and one red. No gradients for shading, no new colours, no emoji.
- Don't add a system, screen or dependency nobody asked for.
- How it feels is the owner's call. After changing feel, say what to try, and ask.
