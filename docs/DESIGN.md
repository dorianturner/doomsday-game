# Design

## The promise

You are rewarded for the world ending, right up until it costs you someone you like.

## The pit

**Eight stalls.** The picture is always true. Three open on day one and the ring is full on day six.

| Stall           | What it does                                                                                 | What you watch                                                                                  |
| --------------- | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| **Harbour**     | The tide rises and falls in turn.                                                            | When the gulls land, look at the eyes. Buy for up, Short for down.                              |
| **Candles**     | Climbs, fastest at the end, until it burns down. Then it slides until somebody finds a match | Leaning is only a draught. Sinking, red and smoking, means it's going out                       |
| **Lemonade**    | Pip holds something up, and then does it. One thing, one jump, two chips each way            | A paintbrush is up. A lawyer is up, and whoever he's pointing at goes down. A FREE sign is down |
| **Miracles**    | One performance, paid once                                                                   | Compare the doves with the number Barry promised. More is good, fewer is bad.                   |
| **Lifeboats**   | Climbs as it fills. Sails if it's exactly full, sinks if it's too many                       | Count the crowd against the seats. Overloaded boats pitch violently and splash down             |
| **Railway**     | Incoming trains raise the price; outgoing trains lower it                                    | Both tracks show the whole train order; nearest its signal goes first                           |
| **The Machine** | Copies one other stall, settling when that one does                                          | Its window shows who. Whatever wins there wins here                                             |
| **Auctions**    | The last bid sets the price                                                                  | Read the paddle when the hammer rises.                                                          |

1. **Whole chips, and nothing else.** There are no pounds, pence or percentages in the pit. You buy in for five chips every morning, and they turn back into money at the count.
2. **One pot.** Buy or Short sets the position for free. Press the other to reverse or Out to leave. The same button twice changes nothing. A quiet order expires when a new performance starts. A finished move leaves that stall Out. The last tick pays before any positions close. Pick a side again for the next tide, train, boarding or act. A candle stays yours through a draught and closes at extinction. The slide and relight each get a separate trade. An outside shock pays or costs chips and leaves the target's own trade or waiting order in place. A whole chip lands or leaves at once. The little dial at the stall keeps the unfinished part, even across exits and reversals.
3. **One look from the middle.** The stalls stand in a ring round your clock and chips. When one wants a decision its whole window lights up, and you hear it from its own side. Harbour waits until the tide moves. Quiet ones go dark. So you find out _where_ without looking, and _what_ by looking. The picture is the price. The Machine marks the stall it copies and shows the direction on the print.
4. **Three waves, two rests.** Every warning lasts at least two and a half seconds. Day one teaches a single tide, then puts a candle beside it. By the last days as many as five different stalls can want attention at once. The score in `story/score.ts` sets the times. `npm run pace` measures what actually happens.
5. **Choose how much to watch.** Every stall on today's board opens at the bell. A held position marked × counts while a move is signalled or under way, including a lawyer's target and Barry's reveal. The same multiplier applies to wins and losses. One to eight such positions pay ×1, ×2, ×3, ×5, ×6, ×7, ×8 and ×10. A resting tide earns nothing and adds nothing.
6. **Everything you need is drawn.** No clue text, no odds, no bars. If a stall knows something you should know, it's in the picture: which way the flame goes, which way up the print is, what came out of Barry’s hat. `tell()` still says it in words, for robots, tests and screen readers.
7. **Every clue is at its own stall, but one.** Keith, with the red umbrella, hurries to a stall just before it moves. He's always wrong.
8. **The middle window is yours.** Your chips, the multiplier, the clock, a face for each promise with how far through it you are, and whoever wants something this second. Only ever one person at a time. Contracts, or C, has everything in full, and the pit waits while you read.
9. **A new stall stops the pit and gives you its card.** What it is, what to look for and what it means, all of it true. Mags demonstrates each stall. Her notebook, first on the bar, replays every example you've seen.
10. **You're never out of it.** Run out before the bell and Mags finds five more, once a day. Even at zero you can still trade. Can't afford the buy-in and she covers it. She never asks for it back.

**Lulls are part of it.** Twice a day the score thins to one active stall. No new visitor interrupts these passages. A fresh tide may begin on the very tick the previous one pays.

### What a move pays

These are base chips for a Buy. A Short reverses the sign. For a gradual move you earn only the part you hold. For a jump it's where you are when it lands.

| Stall        | Movement                                                                                            |
| ------------ | --------------------------------------------------------------------------------------------------- |
| Harbour      | ±2 over 3.6 seconds after a 2.6 second look.                                                        |
| Candles      | Burn +3, draught clears +1, extinction −4, slide −1, match +2                                       |
| Lemonade     | Brush +2, lawyer +2 and target −2, FREE −2                                                          |
| Miracles     | Two seconds for the promise, 2.6 to compare, then ±3                                                |
| Auctions     | Two seconds of bidding, 2.6 to read the final paddle, then ±3                                       |
| Lifeboats    | Safe group +1, exact fill +2, sinking −4                                                            |
| Grimble Rail | Four trains 3.8 seconds apart, ±2 each                                                              |
| Machine      | ±2 on the first native move of the marked stall. A lawsuit on the original does not fire the copier |

### What people want

Every morning client brings one demand. You shake on it by doing the job once at the desk, by hand and for nothing: stroke the cat, keep still for the eye, press what Pip holds up, take the plate, get out of three trades, let Vane land and then switch. It takes about three seconds, uses the same press as the pit, and can only be started again. A line says how to agree, and the button that does it is lit.

They turn up in person too. While their job is on, each client stands in front of a stall: Mrs Pellow by the cat, Pip and Vane at whatever they are after. They cheer, wince, and leave when it is settled. They stand below the picture and never over it.

Each client always asks for the same thing. The page shows the fee and the invoice before the bell. Two missions never want opposite things.

| Days | Paid on success | Billed on failure |
| ---- | --------------: | ----------------: |
| 1    |              25 |                 5 |
| 2    |              40 |                10 |
| 3–4  |              60 |                20 |
| 5–7  |              80 |                25 |
| 8–10 |             100 |                35 |

An invoice takes available chips immediately. Any balance comes out of subsequent net winnings until the closing bell. Mags’s emergency float is exempt from collection. Nothing carries into tomorrow. The count lists what the client actually took.

| Who                | The mission                                                | Kept two: a friend                          | Broken two: an enemy                            |
| ------------------ | ---------------------------------------------------------- | ------------------------------------------- | ----------------------------------------------- |
| **Mrs Pellow**     | Hold a position by the cat, 20 seconds in all              | The cat sits by whichever stall starts next | Leave the marked position or lose one chip      |
| **Mr Hoshino**     | No trades for three seconds. One retry after a miss        | The eye looks at whatever can't wait        | Opening or reversing costs one while it watches |
| **Pip**            | Catch two lemonades out of three at the end of the counter | Two extra chips at the bell                 | Free lemonade drops the marked stalls           |
| **Father Crumb**   | Skim two plates out of three before the Bishop turns       | Your first lost chip each day comes back    | Lightning, at two stalls you're told about      |
| **Colonel Thrupp** | All Out within 5 seconds. One retry on a miss              | Covers the first disaster loss              | A shell drops the marked stall                  |
| **Sterling Vane**  | Win once where he’s standing, three times out of five      | Matches the best move up to five chips      | Copies a position, then moves against it        |

The visitor takes the place of the eye. Read the terms before the bell or open Contracts to check them. During trading the prop, gesture and mark on the stall show what to do. A summons counts down at the affected stall. Only the golden eye asks for stillness. PAUSE applies to the trader. The floor and clock keep going. A red eye charges for entry and switching, and Out is free. Crumb’s plate grows from three chips to forty in six seconds. Take it before the Bishop turns. Pip’s lemonade slides for 2.6 seconds, then crosses a mat at the end of the counter for 1.2. Catch it while the mat is green. Too early knocks it over and too late drops it. Vane stands at a stall that has just lit up and bets you can’t win there. One whole chip won there, either way, beats him. He stays ten seconds.

Thrupp blows his trench whistle, flags every held position and calls RETREAT. The rest of the floor goes quieter for the blast. Automatic exits count towards getting clear. Only manual exits from positions exposed when he blew earn extra chips, once per stall.

| Client  | Instalments                                                                                 |
| ------- | ------------------------------------------------------------------------------------------- |
| Pellow  | One per five seconds of company                                                             |
| Hoshino | Three more for every profitable whole chip during each completed watch                      |
| Pip     | One per glass caught                                                                        |
| Crumb   | Take 3, 6, 10, 16, 26 or 40                                                                 |
| Thrupp  | One per manual exit from a position exposed at the whistle, paid on getting all the way Out |
| Vane    | Ten every time you beat him                                                                 |

A fixed instalment pays three chips per group of three stalls, rounded up. Doing what somebody asks always beats the trade you left to do it. Hoshino counts trading wins before desk bonuses. He excludes gifts, previous instalments and the opening tick. The last tick counts. A job never offered during an active day's trading pays no fee and doesn't count against you.

An enemy always tells you what's coming, where and when, with time to get out. None of them ever hides anything or stops you cashing out. A bond is one number, up one for each promise kept and down one for each broken, and it lasts until you change it.

### Deals

Nobody offers these any more. Saves that already have some keep them until sailing, on these terms.

A signature lasts until sailing. There is no limit on signatures. A repeat stacks its benefit and catch. Progress resets each morning. Every movement counts once, on its first whole payment. Fractional ticks and deal bonuses cannot start another chain. The full terms are printed in [Content](CONTENT.md).

To light the desk each morning, win one Buy and one Short entered on a lit signal. The order of the two wins does not matter. Subsequent trades entered on the light score the signed terms. Ordinary chips, client jobs and older signatures pay from the start. Neither a position nor the number held is ever locked.

- Council terms reward collecting stalls, building streets, following a route and managing insurance.
- Church terms turn losses and small wins into large receipts and reward reversals.
- Machine terms reward switches, patterns, fast trades and jobs. Carbon Paper copies the first positive non-Bay bonus before Divine Intervention and The Seventh Day resolve.
- Bay terms fill a separate pot. Take or Double on the next move. Only bonus chips are at stake. Above 128 only Take is available. Unresolved stakes and bonuses cash out at the bell.

There are six offers per faction. The first four choices are fixed. The remaining five from each faction rotate in seeded order. Each deal appears once before it repeats. Names on the cards flag combinations with earlier signatures. The pit shows the qualifying sides, active terms and running payout. The count replays the best chain without paying it again. Press Best chain to watch it after Skip. Older deals keep their original terms.

### The phone, and who comes up

From day two, two of the four ring at once before anybody's let in, and you can only pick one up. They’re downstairs, so then they’re in front of you: who they are over the first two visits, how they’ve been after that, and what they’ve come for. That chooses which small job turns up in the pit, for two chips and their favour. Every pair of them rings once. Missing the job costs nothing, they'll ask twice, and you can let both ring. Whoever you've picked up to most runs Grimble at the end. A tie is nobody, and never answering leaves it to Pip.

Dray has a form that wants stamping three times. The Bishop passes the plate: one in, three back. The Machine wants to know if you're human. The eye turns into a chip with a slot in it. The plate and the eye need a chip in your hand. Before they go, you do it once in the very same window, with the same seven seconds, and that's how you say yes. Get it wrong and they only ask again.

## The first multiplier

For about fifteen seconds of market time Mags teaches Buy, Short, switching and Out, with a tide and a candle trading together. Each stall card loops through every example in a miniature market at twice normal speed. Skip, replay or jump to a sign without advancing the real day.

### The last day

It has three acts, and Mags or Oswin says each one is coming.

- **Everybody leaves.** All six clients run past your window with a suitcase. A friend throws you two chips.
- **The sea comes in.** It rises behind the stalls, never in front of a picture, and the stalls bob. The buttons don't move. Stalls start going in twos.
- **The horn.** One quiet breath, then all eight go at once for the last twenty seconds and every win pays double. Losses don't.

The times are `acts` in `story/days.ts`.

## The count

The count starts with five and separates ordinary trading, changes from each faction, promises, gifts and fees. Chips fall from the top centre. Tap or sweep across the desk to scatter chips. Hold to lift a stack and let go to throw it. Restack gathers the pile again. The drawing never changes the bank. Losses come first when the pot can cover them. Big wins land in batches. Losses slide away without a sound. Each chip that lands is a note higher than the last. Every chip on the desk is the same size. On a rich night each one stands for 2, 5, 10 or more, and the desk says how many. Then it all turns into money, under a line marked with the price of a seat. A second press skips it. The ship's horn is kept for seats, and is never used for being close.

## Back at the office

Straight from the count. Talk to Mags, Oswin and PENNY before ending the night. From night three you can walk down to the ship. Hold the button and your chips pour on to the purser's crate while the price counts down; let go and they come back. Once it's paid, write a name. Nothing is spent until you do. The horn goes, somebody's porthole lights up, whoever was stood next to them says something polite, and the light is on in every view of the ship for the rest of the week. If you can afford another seat, the office warns you before you leave. On the last night go straight from the count to the office. You can still change names before sailing.

## The money

A chip is worth £20k, £26k, £32k, £37k, £41k, £44k and £47k over seven days. The buy-in stays at five. The three tickets cost £5m, £25m and £60m, a total of £90m. `npm run campaign` compares whole stories, including missions, deals, blind trading and deliberately going broke. The aim is one seat for a beginner, two with practice and all three for somebody who can read several stalls at once.

## Talking to people

Everybody works the same way, morning and night. They talk one bubble at a time, you click for the next, and there's never anything to answer until the job is on the desk. Doing it once is the answer, and the client has the last word. Never a menu of replies.

- **The first time**, they tell you who they are. Three or four bubbles, and nothing to sign yet.
- **After that**, two: what came of what you did last time, and how they've been. Then what they want.
- **Every morning**, Mags, Oswin and PENNY have a line each about how the end of the world is treating them.
- Skip is always there.

## The evening

There's nothing to sign. The count goes straight to the office.

The morning paper and desk show saved cash against the next fare. The bell shows the chip target after buying in. In the pit the ticket shows progress and chips left to earn. Passage is sold in the office.

Then a short film of what happened out there while you slept: a press skips it. It ends on one client's window. A friend has a light on and is waving, an enemy has boarded it up, and if you've never settled it either way you don't go past. Each client has one night. The words are in `story/nights.ts` and the pictures in `ui/overnight.ts`.

## Rules to protect

- Harbour warns with its eyes. One rising or falling pair of notes plays as the tide moves off. No washing sound or crowd loop.
- **Quiet, quiet, dread, then everything at once.** The horn at the count is the loudest moment. Nothing else may compete with it.
- **A loss is silence.** No explosion, no jingle. The ticking stops for a moment too. A win always makes its sound, even straight after a loss or while somebody’s asking for something.
- **Everything on screen is true.** No fake near misses, no decoys, no hidden thumb on the scale, and nothing ever drawn over what a stall is doing.
- **No surprises.** If it changes, you were shown for two and a half seconds. If it's against you, there was time to get out.
- **Cashing out always works.**
- **The same board on every screen.** All eight stalls fit on a phone.
- **If it can be a picture, it isn't a sentence.** Jokes live in headlines and in what people say. Nowhere else.
- **Every stand and promise changes how you play.** If it is only a new name, cut it.
- **Looking is what pays.** Always betting one way makes next to nothing at every stall. Reading pays, and being quick pays more. `npm run bots` and the tests check both.
- **One mood scale for everybody.** Furious, Cross, Fine, Fond. Clients and powers use the same four faces.
- **A deal changes your chips, never the stall.** And it's always a trade. If it's right everywhere, it's wrong.
- **Clients insist.** Everybody gets a hearing and no two demands conflict. Missing a faction phone job still costs nothing.
- **One gimmick each, and it never grows.** Later days are harder because there's more going on, not because anybody changed the rules.
- **The cast remembers exact things.** "You shorted her street three times" beats "You monster".

## Sound

Physical clicks, cards, chips and coins use the [credited Kenney clips](../src/assets/foley/README.md). Buy sounds up, Short down. The multiplier, whole chips and deals share a scale. A big win runs up to a chord. The count is a dry, bright tick that climbs with every chip, with no sample under it. The owner asked for that one back. The whistle takes priority. Anybody talking in the waiting room dips the music.

Levels were set by measuring, not by ear. The ship's horn is loudest, the stalls all ask equally loudly, and nothing distorts. The phone goes ring-ring and stops the moment you pick it up. It is only ever the phone: clients ring the bell on the desk. A quiet stone room sits behind everything, so nothing stops dead.

## Music

Every place has its song, listed in `app/soundtrack.ts`, so you'd know where you were with your eyes shut. The pit's song comes through the wall while you read the paper and meet people, and opens up when you go in. **Once you're in the pit nobody touches the song.** It isn't turned down, muffled, looped or moved. All we choose is where it starts. Songs change as seldom as possible: morning, evening, and when you leave for good. When they do, the old one sinks behind a wall for a few seconds while the new one comes up. That's worked out so the drop lands as the last rush starts, if the song has one. The pit has two songs, a day each in turn. Day seven has its own, all day. Skipping gives that place the song you skipped to, until you close the game.

## Voices

Nobody says real words out loud. Everybody makes their own noise at their own speed (`ui/voices.ts`): Mrs Pellow warbles, the Colonel barks, Pip squeaks, Vane drawls, the Bishop drones like an organ and PENNY is a till. Every written syllable is one sound with its own vowel, so a line has the rhythm of its words. They lean on starred words, pause at commas and full stops, and go up for a question. Mouths open on each syllable, and somebody you skip stops talking. Everybody at the desk is equally loud. The eight sellers shout when somebody runs at their stall, from their own side.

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

The cover and the Argus share an engraved view of the bay. Faces and props move in distinct poses at twelve frames per second. The live trading cues and controls keep their own timing. Scenery stays behind the action. Anything a player counts, including Barry’s birds, belongs to the live stall.
