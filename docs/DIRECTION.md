# Direction

**Built** is in the game. **Agreed** is decided by the owner and can be built. **Proposed** is waiting for the owner.

---

## The idea (Agreed)

> **You promise everyone everything. Then you have to make it all true.**

**What limits you is your promises, not a clock.** Only the pit has a timer.

## The day (Built)

| Time                 | What happens                                                                                                                                  | What it changes                                                   |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| **The paper**        | The biggest thing you did yesterday leads. The world's news, the rest of yours and the next ticket go underneath                              | What you've caused, and how much you still need                   |
| **The waiting room** | Your colleagues first, then two leaders ringing at once and you pick one up, then faces and names. You see everybody, and then there's a bell | What else you'll be doing while you trade, and who's on your side |
| **The bell**         | Pounds go in, five chips come out                                                                                                             | What a chip is worth today                                        |
| **The pit**          | Three stalls on day one, eight from day six. Buy, Short or Out. More live positions multiply wins and losses                                  | Chips and promises                                                |
| **The count**        | Where every chip came from, one stall at a time                                                                                               | Who gets a seat on the ship                                       |
| **The office**       | One small scene between the three of them, then talk to anybody. Walk to the ship from night three                                                 | Who gets out                                                      |

**Story mode** plays the seven days in order. **Day select** plays any one of them, set up as somebody steady might reach it, and never touches your story.

### The clients

Nobody is named before you've met them, and nobody rings you about a stall you haven't seen. A test checks both.

Two on the first day, three on every day after. Each one insists on a job and names the fee and invoice up front. Once the closing bell rings, any unpaid balance expires.

| Who                                | Wants                                     | So you have to                                                  |
| ---------------------------------- | ----------------------------------------- | --------------------------------------------------------------- |
| **Mrs Pellow**, guesthouse         | Her cats minded                           | Hold a position wherever they sit                               |
| **Mr Hoshino**, worn-out salaryman | A quiet office for his manager to look at | Stay still once, with one retry                                 |
| **Arthur Pip**, nine, lemonade     | Staff                                     | Catch the lemonade he slides you                                |
| **Father Crumb**                   | A little something for himself            | Skim the growing collection plate twice before the Bishop turns |
| **Colonel Thrupp**                 | An enemy. Failing that, a drill           | Get Out everywhere at the whistle                               |
| **Sterling Vane**, your rival      | To see you lose                           | Win at the stall where he bets you can’t                        |

Keep two promises and they're a friend for the rest of the story. Break two and they're an enemy. Saying no is free. What each of those does is in `docs/DESIGN.md`.

### The powers

| Who                 | Speaks for                         | Starts with                  |
| ------------------- | ---------------------------------- | ---------------------------- |
| **Councillor Dray** | The Council                        | Harbour, Lifeboats, Auctions |
| **The Bishop**      | The Church                         | Candles, Miracles            |
| **The Machine**     | Itself. PENNY is its little sister | The Machine                  |
| **Mr Hoshino**      | The thing in the bay               | Grimble Rail                 |

Pip has Lemonade, and nobody to answer to.

### The endings

**Built.** Bell to menu in about two and a half minutes, at your own speed.

1. **The last count.** The sea comes up the desk while the chips land. It ends on one number: what the week made.
2. **Locking up.** Eight things, and you can carry three. Somebody has a word about each. No clock.
3. **Boarding.** Last chance to pay for a seat. Whoever has one walks up and their porthole lights. Whoever hasn't has the bags.
4. **The thing in the bay.** It leans down, makes a very long noise, and Mr Hoshino translates. It would like to know if it was something it did. If you stay behind, it comes to the wall instead.
5. **The wall.** Everybody who stayed, in a row, looking at the bay. Each turns round and says one thing, by how you left them. PENNY is always last. It waves, and they wave back.
6. **The last front page.** The headline, the money, who sailed, what became of your three things, who runs the town (whichever leader you picked up the phone to most), and how each client is doing.
7. **We are open.** The office is under water. The phone rings. PENNY answers it.
8. **The menu remembers.** The ship has gone, whoever stayed is still on the wall, and your best week is written down.

It stays funny. Nobody is mourned. There's no last trade, no scene about being a seat short, and no credits yet.

### The opening

You play it. The lights have been cut off. There's a ship out at five million pounds a seat, and you've got forty pence and a candle. The sea stands up, everybody wants a candle, and you put it all on. It climbs, it smokes, and it waits for you to get out at exactly the money you start with. The lights slam back on. Then the title.

### Outside the window

It's worse every day, and never better: the thing rises, the town floods, the ship docks on day three, Oswin moves in on day four, there are two of them on day five, a wedding on day six, and boxes on day seven. The days are in `story/world.ts`.

## Waiting for the owner's hands

Built as agreed, but only a person can say if it's right: whether the first three days are slow enough and the last three fast enough, whether three missions at once is fun or a headache, whether an enemy is frightening enough when you can always get out, and whether the prices are right for people and not only for robots.

## What trading should feel like (Agreed)

Quiet stretches, quick losses, big wins, and an interface anyone can read.

| The player thinks          | We know it works when                  |
| -------------------------- | -------------------------------------- |
| "It's coming. Hold. Hold." | They lean in when people start running |
| "I got greedy."            | They blame themselves, and can say why |
| "Oh no. The Colonel."      | They gasp at a promise they forgot     |
| "Eleven people are geese?" | They read the damage out loud          |

## Proposed, not started

- **Music that follows the pit.** One slow tune that gains drums as it gets busy and thins out for a lull.
- **Too much love is a problem too.** The Council makes you mayor and there are meetings. The Church makes you a saint and people take bits of you.
- **The office as you left it** on the menu, geese included.

## Dropped

- **Choosing a faction after hours**, and its permanent chip deals. The owner didn't see a way to make it work. The leaders still ring in the morning with their jobs.
- **Missions that grew a twist**: a second cat, Pip's hat, a second pile to pray over, a charge after the whistle. It got overwhelming, and the owner wants one gimmick each.
- **Pip pointing, and Vane copying.** Pip’s signs were his own stall again. Vane made you lose on purpose, and the best players were worse off for having him.
- **Finishing with more than Vane.** He never reacted to anything you did, so it was only trading.
- **The Assistant.** Robots made the same with it as without.
- **Half of what Pip held up**: the calculator, the bucket and the watch. Three things are enough to learn, and each is worth two chips.

- **Chip targets from clients** ("win 3 on Candles"), and their tips. They were bookkeeping, and they got in each other's way. Now everybody has a signature mission.
- **Clients who clash.** The owner didn't want to have to let somebody down by arithmetic.
- **No sure things.** Stalls used to keep a bit of luck back: odds on a flame, luggage that lied, eyes that changed their mind. The owner wanted every change shown first. The difficulty is in how much there is to watch.
- **Laws that changed how a stall behaves.** 35 of them, and nobody could keep them in their head. Four deals about your own chips instead.
- **Laws for good, parades, and Pip's brush.**
- **Anything that stops you seeing or getting out**: ten seconds of dark, the man from room six, his manager holding every price.
- **A bad mood for saying no.**

- **Charts.** Chips move in whole steps now, and the picture already is the price. The chip filling up at the bottom of each window does the rest. The owner wasn't sure: if it's missed, it can come back.
- **Ringing the powers through your staff.** You meet them yourself.
- **Pounds in the pit, fractions of a chip, and odds on screen.** The owner wanted to win by reading the room, not by reading numbers.
- **Size costing you.** Five at once shoved the price. It was true, and nobody could feel it. Three to a stall does the same job and is obvious.
- **Ruining a stall.** Cut by the owner.
- **Selling tickets back, and Pip putting them up.** Nothing to decide. The prices are fixed now, so you always know what you're after.
- **Adverts, letters, the weather, barks while you trade.** Too much to read.
- **Holding a button to count.** One press.
- **Branching conversations.** Three replies, then three kinds of deal. The owner played it and found it annoying. Now it's one exchange and one choice.
- **The lever.** The count replaced it. Doubling everything on one pull made the whole day not matter.
- **Random incidents**: geese, adverts, the boiler. Everything that goes wrong now has somebody's name on it.
- **Lying to clients**, as its own answer. Taking a job you can't keep is the same thing, and you do it yourself.
- **The Printing Press**, making headlines from word tiles. The pit was the better idea.
- **A minute's silence.** Too long.
- Limits on how many people you can see, and skipping people. You see everybody.

## The shared pot (Built)

- All of today's stalls are available immediately, including on a phone. Each held position with a visible move counts once. The multiplier rises from ×1 to ×10. A wrong position counts too.
- Grimble Rail keeps the save id `land`. Two tracks show the train order. Barry promises doves and produces too many or too few. Harbour looks up and down in turn. Each tide pays gradually. The Machine shows which stall it's copying, and whatever wins there wins here. At Auctions, read the final paddle.
- Each stall pays and closes when its own move finishes. A lawsuit leaves the target’s order in place. The quietest passages keep one trade moving. Mags teaches the rules with working demonstrations.
- Hold to lift and throw a stack. Tap or sweep to scatter falling chips. Only Restack gathers them.
- Mags teaches the first two positions in about fifteen seconds of market time. Pip wants a glass caught at the end of his counter. Thrupp wants one clean retreat, with a second whistle if you miss.
- After the count, talk to the crew in the office. Passage goes on sale there on night three.
- Seven scores set the rhythm. Seeds change the contents of the performances. The player decides how many to take on.
- See [Design](DESIGN.md) for the payouts, deals and promises. The owner's playtest will decide how the curve, sound and busiest moments feel.
