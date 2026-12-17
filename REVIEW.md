# How to review a change

Passing tests mean the rules work. They say nothing about whether the game got better. Review both, in this order, and stop at the first section that fails.

## 1. Does it work?

```bash
npm ci
npm run check
npm run build
npm run bots        # if a rule or number changed
npm run campaign    # if story prices or money between days changed
npm run shots       # if anything visible changed, then open every changed picture
```

Run these yourself. Don't accept "tests pass" from the description.

## 2. Blockers

Any one of these means the change can't go in.

- A picture, time or deal on screen that isn't true.
- Anything that changes a price without showing it first, for two and a half seconds.
- Anything that stops, delays or hides cashing out, or covers what a stall is doing.
- A deal that adds luck, or that has no catch.
- Two missions that can't both be kept.
- Pounds, pence or percentages in the pit.
- A save that no longer loads.
- A day, the tutorial or the opening that can get stuck.
- `sim` or `story` using the screen, a timer or loose randomness.
- A rule changed inside a screen, instead of through `apply()`.
- A test loosened, skipped or deleted without a reason in the description.
- `npm run bots` shows that not looking pays: always buying, always shorting or clicking at random making good money.
- Text clipped or overlapping, or sideways scrolling, at 390px or 1280px wide.
- Anything added to `story/approved.ts` by anyone but the owner.
- An enemy who arrives without a warning, or who can't be got away from.
- A deal or a card whose words aren't exactly what happens.
- A secret, key or private file in the change.

## 3. The trading screen

This is the main game, so it gets the hardest look. Play one full day by hand.

- **One-second test.** Pause at a random moment. Can you tell what is about to happen, whether you are winning, and how long is left?
- **Nothing moves under the finger.** Buttons stay put. A double press can't do two different things.
- **Every loss has a visible reason.** You can point at what you missed.
- **One loud thing at a time.** If everything shakes, nothing matters.
- **It can be played with the sound off, and with less motion turned on.**
- **The busiest moment still draws smoothly** on an ordinary laptop.

## 4. Does it belong?

New words also need the owner. List every new or changed line, so they can be read without opening the code.

- Does it change what the player decides? If it only adds something to look at or remember, question it.
- Does it connect to another part of the day? Morning should change the bell, the bell should change the night, the night should change tomorrow.
- Is it the smallest version that could be tried?
- Is every line one that Mags, Oswin or PENNY would say? Read it out loud.
- Does it follow `docs/DESIGN.md`, and is it marked Built or Agreed in `docs/DIRECTION.md`?

## 5. What only a person can judge

An agent must not mark these as passed. List them for the owner as things to try, with the exact steps.

- Is the win thrilling? Does the loss hurt?
- Is it funny?
- Would you play one more day?

## Writing it up

Most serious first. Each point needs the file and line, what goes wrong, and how to make it happen.

```
BLOCKER  src/scenes/pit.ts:210  A quick second press on Buy sells straight away.
         To see it: double-click Buy. The trade opens and closes at a loss.
SHOULD   …worth fixing before merging
COULD    …a suggestion, safe to ignore
TRY      …for the owner to judge by hand
```

End with one line: **merge**, **merge after fixes**, or **rethink**. Don't list formatting (`npm run format` handles it), and don't pad a clean review with praise or guesses.
