# Roadmap

## What is there now

| Part | State |
|---|---|
| Trading, contracts, sabotage, lever | Working and tested by bots. Not yet played by strangers. |
| Menu | Works: continue, new story, one wild day. No settings or credits. |
| Opening | Works and can be skipped. Five cards over the existing window. Needs its own pictures. |
| Tutorial day | Works: teaches the twitch, shorting, holding, letting go, the circle, the lever. |
| Ten days | All playable, each with a paper, lines and new rules. **The text is a first draft.** Days 5 to 10 have almost no events of their own. |
| Between days | Money, seat prices, memory and saving all work. |
| Endings | Every mix of who gets on the ship. Not yet changed by what you did. |

## Build next, in this order

1. **Watch five people play the tutorial and day 2.** Say nothing. Note where they stop, and whether they react out loud to the lever. Fix that before adding anything.
2. **Make days 2 to 4 excellent.** One surprise each that only happens that day.
3. **Give the story a spine.** Oswin's mum, PENNY's favours and Vane each need a beginning, a turn and an end. Use `remember()` and `only`.
4. **Days that break the rules.** Fog over the whole board. A day the bell rings early. A day the Machine trades against you. Most of these should be new options in `DaySetup`.
5. **Draw the opening.** A picture for each card.
6. **Settings.** Volume, less shaking, slower market.
7. **Desktop build and Steam page.**

## Open questions
- Is one lever pull a day too many over ten days? It might hit harder if it were rare.
- Should losing at the lever reach into the bank?
- Are four things to trade readable for a new player on day 3?
