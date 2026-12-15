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

## Build next

The order is at the end of [DIRECTION.md](DIRECTION.md), with a test for each idea. Before any of it, watch five people play days 1 and 2. Say nothing, and note where they stop.

After that:

- **Give the story a spine.** Oswin's mum, PENNY's favours and Vane each need a beginning, a turn and an end. Use `remember()` and `only`.
- **Days that break the rules.** Fog over the whole board, or a bell that rings early. Add these as options in `DaySetup`.
- **Desktop build and Steam page.** See [DEPLOY.md](../DEPLOY.md).

## Open questions
- Is one lever pull a day too many over ten days? It might hit harder if it were rare.
- Should losing at the lever reach into the bank?
- Are four things to trade readable for a new player on day 3?
