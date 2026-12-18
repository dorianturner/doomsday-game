# Design

## The promise

You are rewarded for the world ending, right up until it costs you someone you like.

## The pit

**Seven stalls, each with its own way of going wrong, and its own way of giving itself away.** **The picture is always true, and nothing happens without showing you first.** What makes it hard is that there are seven.

| Stall           | What it does                                                                                                                                                                  | What you watch                                                                                                                            |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| **Harbour**     | The thing in the bay is the tide. It stands up, the water drops, and the price climbs. It sits down, and everything floods. It takes three or four seconds, and then it waits | When it stops, gulls land on it and it looks where it's going next. A whole tide earns or costs two chips |
| **Candles**     | Climbs, fastest at the end, until it burns down. Then it slides until somebody finds a match                                                                                  | Leaning is only a draught. Sinking, red and smoking, means it's going out                                                                 |
| **Lemonade**    | Pip holds something up, and then does it. One thing, one jump, two chips each way                                                                                   | A paintbrush is up. A lawyer is up, and whoever he's pointing at goes down. A FREE sign is down                                           |
| **Miracles** | The congregation goes first. A separate trade opens at the curtain. | Raised hands or folded arms, then wings and a halo or horns and hellfire |
| **Lifeboats**   | Climbs as it fills. Sails if it's exactly full, sinks if it's too many                                                                                                        | Count the crowd against the seats. Overloaded boats pitch violently and splash down                                                                               |
| **Railway** | Incoming trains raise the price; outgoing trains lower it | Both tracks show the whole train order; nearest its signal goes first |
| **The Machine** | Copies one move, settling when the original finishes | The lens marks the original. An upright print copies it, an inverted one reverses it. The final arrow is always the trade. |

1. **Whole chips, and nothing else.** There are no pounds, pence or percentages in the pit. You buy in for five chips every morning, and they turn back into money at the count.
2. **One pot.** Buy or Short sets the position for free. Press the other to reverse or Out to leave. The same button twice changes nothing. A finished move leaves that stall Out. The last tick pays before any positions close. Pick a side again for the next tide, train, boarding or act. A candle stays yours through a draught and closes at extinction. The slide and relight each get a separate trade. An outside shock pays or costs chips and leaves the target's own trade or waiting order in place. A whole chip lands or leaves at once. The little dial at the stall keeps the unfinished part, even across exits and reversals.
3. **One look from the middle.** The stalls stand in a ring round your clock and chips. When one wants a decision its whole window lights up, and it makes a noise of its own from its own side. Quiet ones go dark. So you find out _where_ without looking, and _what_ by looking. The picture is the price. The Machine marks the stall it copies and shows the direction on the print.
4. **Three waves, two rests.** Every warning lasts at least two and a half seconds. Day one teaches a single tide, then puts a candle beside it. By day ten as many as five different stalls can want attention at once. The score in `story/score.ts` sets the times. `npm run pace` measures what actually happens.
5. **Choose how much to watch.** Every stall on today's board opens at the bell. A held position marked × counts while a move is signalled or under way, including a lawyer's target and Barry's pause. The same multiplier applies to wins and losses. One to seven such positions pay ×1, ×2, ×3, ×5, ×6, ×7 and ×8. A resting tide earns nothing and adds nothing.
6. **Everything you need is drawn.** No clue text, no odds, no bars. If a stall knows something you should know, it's in the picture: which way the flame goes, which way up the print is, what Barry's wearing. `tell()` still says it in words, for robots, tests and screen readers.
7. **Every clue is at its own stall, but one.** Keith, with the red umbrella, hurries to a stall just before it moves. He's always wrong.
8. **The middle window is yours.** Your chips, the multiplier, the clock, a face for each promise with how far through it you are, and whoever wants something this second. Only ever one person at a time. Contracts, or C, has everything in full, and the pit waits while you read.
9. **A new stall stops the pit and gives you its card.** What it is, what to look for and what it means, all of it true. Mags demonstrates each stall. Her notebook, first on the bar, replays every example you've seen.
10. **You're never out of it.** Run out before the bell and Mags finds five more, once a day. Even at zero you can still trade. Can't afford the buy-in and she covers it. She never asks for it back.

**Lulls are part of it.** Twice a day the score thins to one active stall. No new visitor interrupts these passages. A fresh tide may begin on the very tick the previous one pays.

### What a move pays

These are base chips for a Buy. A Short reverses the sign. For a gradual move you earn only the part you hold. For a jump it's where you are when it lands.

| Stall | Movement |
| --- | --- |
| Harbour | ±2 over 3.6 seconds |
| Candles | Burn +3, draught clears +1, extinction −4, slide −1, match +2 |
| Lemonade | Brush +2, lawyer +2 and target −2, FREE −2 |
| Miracles | Crowd ±2 over five seconds. A full 2.6 seconds to read the performance, then +3 for wings or −3 for horns |
| Lifeboats | Safe group +1, exact fill +2, sinking −4 |
| Grimble Rail | Four trains 3.8 seconds apart, ±2 each |
| Machine | ±2 on the first native move of the marked stall. A lawsuit on the original does not fire the copier |

### What people want

Each client has one sort of mission, and it's exactly the same every time they come. You can take them all. The completion fee grows with the board. On two or three stalls each earlier signature adds one chip to the fee, on four to six it adds two, and on seven it adds three. The client pays the fee on completion. Instalments already earned stay in the pot. Breaking one costs up to 2 chips, and saying no costs nothing. Two missions never want opposite things.

| Who                | The mission                                             | Kept two: a friend                          | Broken two: an enemy                                  |
| ------------------ | ------------------------------------------------------- | ------------------------------------------- | ----------------------------------------------------- |
| **Mrs Pellow**     | Hold a position by the cat, 20 seconds in all               | The cat sits by whichever stall starts next | Leave the marked position or lose one chip |
| **Mr Hoshino**     | No trades for three seconds. One retry after a miss   | The eye looks at whatever can't wait        | Opening or reversing costs one while it watches          |
| **Pip**            | Follow two of three fresh tips, 2.6 seconds each       | Two extra chips at the bell              | Free lemonade drops the marked stalls                 |
| **Father Crumb**   | Win chips at three different stalls in one 18-second service          | Your first lost chip each day comes back    | Lightning, at two stalls you're told about            |
| **Colonel Thrupp** | All Out within 5 seconds. One retry on a miss              | Covers the first disaster loss               | A shell drops the marked stall                         |
| **Sterling Vane**  | Enter or switch before his hat lands. Three of five | Matches the best move up to five chips            | Copies a position, then moves against it               |

The visitor takes the place of the eye. Read the terms before the bell or open Contracts to check them. During trading the prop, gesture and mark on the stall show what to do. Pip's striped sleeve ends at a summons for a lawsuit and a direction for an order. Only the golden eye asks for stillness. PAUSE applies to the trader. The floor and clock keep going. A red eye charges for entry and switching, and Out is free. Three stained-glass windows light for Crumb. On the third, the hands meet and the organ plays. Pip points at a fresh warning. Matching his order earns credit immediately, even if you were already there. A later automatic exit cannot undo it.

Thrupp blows two short blasts and a long one, flags every held position and calls RETREAT. The rest of the floor goes quieter for the [recorded whistle](../public/SOUNDS.txt). Automatic exits count towards getting clear. Only manual exits from positions exposed when he blew earn extra chips, once per stall.

| Client | Completion fee at 2 / 3 / 4 / 5 / 6 / 7 stalls | Instalments |
| --- | --- | --- |
| Pellow | 4 / 6 / 10 / 15 / 24 / 40 | One per five seconds of company |
| Hoshino | 5 / 8 / 13 / 19 / 26 / 35 | Match profitable whole chips during each completed watch |
| Pip | 2 / 3 / 4 / 6 / 10 / 16 | One per instruction followed |
| Crumb | 3 / 5 / 8 / 12 / 16 / 20 | One per different stall paying a whole winning chip |
| Thrupp | 4 / 6 / 10 / 15 / 20 / 25 | One per manual exit from a position exposed at the whistle, paid on getting all the way Out |
| Vane | 3 / 4 / 6 / 9 / 13 / 20 | One per race won |

A fixed instalment is worth the same as one extra signature. Hoshino and Crumb count trading wins after deals. They exclude gifts, previous instalments and the opening tick. The last tick counts. A job never offered during an active day's trading pays no fee and doesn't count against you.

An enemy always tells you what's coming, where and when, with time to get out. None of them ever hides anything or stops you cashing out. A bond is one number, up one for each promise kept and down one for each broken, and it lasts until you change it.

### Deals

Something good, and something smaller it costs you. They never touch how a stall behaves, so what you see is as true as ever. `reckon()` in `sim/shared.ts` has the terms. A continuous move counts once, on its first whole chip. A tide is one move. Each train, group, line, intervention and phase of a miracle is a separate move. Proportional terms apply as you earn or lose. A fixed deduction waits for a second chip if necessary.

| Who             | Deal            | Good                                                                   | The catch                                               |
| --------------- | --------------- | ---------------------------------------------------------------------- | ------------------------------------------------------- |
| **The Council** | Rounded up      | Wins pay half as much again                            | Losses cost a quarter as much again               |
|                 | Expenses        | Your first losing move there each day is paid back in full             | Every losing move after that loses 1 more               |
|                 | Matched funding | Wins pay half as much again. Losses stay the same   | A bill for 2 chips at the bell                          |
| **The Church**  | Forgiveness     | After a loss there, your next win there pays 3 extra                   | After a win there, your next win there pays 1 less      |
|                 | Blessing        | After a win there, your next win anywhere pays 1 extra                 | After a loss there, your next win anywhere pays 1 less  |
|                 | Penance         | Chips lost there are saved, and your next win there pays them all back | Any still saved at the bell are gone                    |
| **The Machine** | Multitasking    | 1 extra for every other exposed stall, up to 3                       | On no others, 1 less                                    |
|                 | Nothing wasted  | Covers two chips of each loss                    | Wins pay one less                                |
| **The bay**     | Deep            | Double wins up to four extra per move                                                   | Losses cost half as much again                            |
|                 | Hungry          | Each win in a row pays 1 more than the last, up to 3 extra             | A loss takes back every extra from that run, and 1 more |
|                 | High tide       | Wins in the last 40 seconds pay 2 extra                                | Before that, a losing move loses 1 more                 |

A catch never takes the only chip you've won. They last a day if they're Furious or Cross with you, two if they're Fine, and two with no catch on the first if they're Fond. Whatever's due is next to the stall's name: what your next win pays, what you stand to lose, or the bill at the bell.

Both front pages play through an example win and catch with the actual deal rules. Each signature has a seal and a sound. The next morning the columns, windows, circuitry or water in the hall show who rang. The marks on the individual counters identify the deals in force.

### The phone

Sign something, and they ring the next morning before anybody's let in. You can't say no, so it can only do you good: two chips, and they think better of you. Signing on its own doesn't please them. Missing it costs nothing, and they'll ask twice.

Dray has a form that wants stamping three times. The Bishop passes the plate: one in, three back. The Machine wants to know if you're human. The eye turns into a chip with a slot in it. The plate and the eye need a chip in your hand. What they'll want is on the front page before you sign.

## The first multiplier

On day one Mags keeps the candle burning while you short Harbour. She shows what two live positions do to a gain and a loss. When the tide pays out, the dial drops back to ×1.

## The count

The count starts with five and separates ordinary trading, changes from each faction, promises, gifts and fees. Chips fall from the top centre. Tap or sweep across the desk to scatter nearby chips. Only Restack gathers them again. The drawing never changes the bank. A skippable shutter falls on the exchange before the four doors open. Losses come first when the pot can cover them. Big wins land in batches. Losses slide away without a sound. Each chip that lands is a note higher than the last. Then it all turns into money, under a line marked with the price of a seat. A second press skips it. The ship's horn is kept for seats, and is never used for being close.

## Back at the office

After signing or passing, talk to Mags, Oswin and PENNY before ending the night. From night three, choose the ship, pick a passenger and buy their ticket. Their window lights up. If you can afford another seat, the office warns you before you leave. On the last night go straight from the count to the office. You can still change names before sailing.

## The money

A chip is worth £18k, £21k, £24k, £27k, £30k, £32k, £35k, £38k, £40k and £43k over ten days. The buy-in stays at five. The three tickets cost £5m, £20m and £50m, a total of £75m. `npm run campaign` compares whole stories, including missions, deals, blind trading and deliberately going broke. The aim is one seat for a beginner, two with practice and all three for somebody who can read several stalls at once.

## Talking to people

Everybody works the same way, morning and night. They talk one bubble at a time, you click for the next, and there's never anything to answer until the contract is on the desk. Then it's two buttons, and they say one more thing. Never a menu of replies.

- **The first time**, they tell you who they are. Three or four bubbles, and nothing to sign yet.
- **After that**, two: what came of what you did last time, and how they've been. Then what they want.
- **Every morning**, Mags, Oswin and PENNY have a line each about how the end of the world is treating them.
- Skip is always there.

## The evening

Four doors. You can see who's behind each, how they feel about you, and the two stalls they have their eye on. **Once you go in there's no going back**, and if you sign anything they'll be on the phone tomorrow. Inside, they talk, and then you get two front pages: two different deals, each at a stall of its own. Print one, or leave with nothing. What it says is exactly what will be true in the morning.

How long it lasts depends on how they feel about you. Whoever you took the stall from usually puts their own deal on another one while you sleep, for a day.

Then the lamp goes out, and the night's news lands one cutting at a time: everything you did, and in red, everything somebody did about it.

## Rules to protect

- Harbour uses one 3.6-second wave from [Dsw4’s public-domain Lake Ontario recording](https://commons.wikimedia.org/wiki/File:Waves.ogg), mixed to mono with a fade. The other effects use Web Audio.
- **Quiet, quiet, dread, then everything at once.** The horn at the count is the loudest moment. Nothing else may compete with it.
- **A loss is silence.** No explosion, no jingle.
- **Everything on screen is true.** No fake near misses, no decoys, no hidden thumb on the scale, and nothing ever drawn over what a stall is doing.
- **No surprises.** If it changes, you were shown for two and a half seconds. If it's against you, there was time to get out.
- **Cashing out always works.**
- **The same board on every screen.** All seven stalls fit on a phone.
- **If it can be a picture, it isn't a sentence.** Jokes live in headlines and in what people say. Nowhere else.
- **Every stand and promise changes how you play.** If it is only a new name, cut it.
- **Looking is what pays.** Always betting one way makes next to nothing at every stall. Reading pays, and being quick pays more. `npm run bots` and the tests check both.
- **One mood scale for everybody.** Furious, Cross, Fine, Fond. Clients and powers use the same four faces.
- **A deal changes your chips, never the stall.** And it's always a trade. If it's right everywhere, it's wrong.
- **Missions are extra.** Nobody has to take one, and no two ever want opposite things.
- **One gimmick each, and it never grows.** Later days are harder because there's more going on, not because anybody changed the rules.
- **The cast remembers exact things.** "You shorted her street three times" beats "You monster".

## Voices

Nobody says real words out loud. Everybody makes their own noise at their own speed (`ui/voices.ts`): Mrs Pellow warbles, the Colonel barks, Pip squeaks, Vane drawls, the Bishop drones like an organ and PENNY is a till. They go up for a question and stop for breath. The seven sellers shout when somebody runs at their stall, from their own side.

## The humour

**Agreed with the owner:** dark but light. Absurd, in the spirit of _Day of the Tentacle_. You make enormous profits at enormous cost to everyone else, and it stays cheerful.

1. **Nobody is mourned. Everybody is inconvenienced.** People are swallowed and returned, turned into geese, moved to the wrong side of the bay. Then they write in to complain about the parking.
2. **Huge cause, tiny complaint.** The sea takes the high street. The letter is about the bins.
3. **The joke is in what you do, not only in what you read.** The best laugh is seeing your own stupid plan work.
4. **Everyone is completely sincere.** No winking, no sarcasm about the joke, nobody saying "well, that was weird".
5. **Say it once and leave.** If a joke needs a second line to explain it, cut both.

Keep away from grief, gore, real tragedies, and jokes about who someone is. If a line makes you sad and not guilty, it's the wrong line.

Writing is dry, short and British.

## The look

A woodcut: ink, bone and one red. Shadows are engraved lines, never soft gradients.

**Colour is for what's happening to you, and each one means one thing.** Green is up, red is down, yellow is about to happen. Each owner has their own: Council blue, Church violet, Machine pink, bay teal, Pip orange. Each owner also has their own mark (a hat, a candle, a screen, a tentacle, a cup), and moods are faces, so nobody has to tell colours apart. The values are in `ui/ink.ts` and `style.css`. Don't add another without the owner. Grenze Gotisch is for titles, names and the few numbers that matter. Everything else is in plain Grenze, and large.
