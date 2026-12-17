# Design

## The promise

You are rewarded for the world ending, right up until it costs you someone you like.

## The pit

**Seven stalls, each with its own way of going wrong, and its own way of giving itself away.** **The picture is always true, and nothing happens without showing you first.** What makes it hard is that there are seven.

| Stall           | What it does                                                                                                                                                                  | What you watch                                                                                                                            |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| **Harbour**     | The thing in the bay is the tide. It stands up, the water drops, and the price climbs. It sits down, and everything floods. It takes three or four seconds, and then it waits | When it stops, gulls land on it and it looks where it's going next. Two buoys ring, up or down. Now and then there's a wave on its way in |
| **Candles**     | Climbs, fastest at the end, until it burns down. Then it slides until somebody finds a match                                                                                  | Leaning is only a draught. Sinking, red and smoking, means it's going out                                                                 |
| **Lemonade**    | Pip holds something up, and then does it. One thing, one jump, always worth a chip on three                                                                                   | A paintbrush is up. A lawyer is up, and whoever he's pointing at goes down. A FREE sign is down                                           |
| **Miracles**    | Barry manages it, or it was a parable                                                                                                                                         | Which miracle he's thinking of says how far. What's backstage says which way                                                              |
| **Lifeboats**   | Climbs as it fills. Sails if it's exactly full, sinks if it's too many                                                                                                        | Empty seats, and the number on the tag. Anybody standing up                                                                               |
| **Dry Land**    | Drops with each bite. Springs back if it disagrees with him                                                                                                                   | His tongue, or his stomach                                                                                                                |
| **The Machine** | Draws a picture with its own price                                                                                                                                            | Where the pencil is waiting. Name the picture and you know the rest. If its hand shakes, it's about to scribble it out                    |

1. **Whole chips, and nothing else.** There are no pounds, pence or percentages in the pit. You buy in for five chips every morning, and they turn back into money at the count.
2. **One press, one chip. Three to a stall.** Cash out takes the whole pile. Everything is instant, and nothing can ever stop you cashing out. Under your stall there's a row of chips, and the last one is never quite finished: winning fills it like a clock face, and when it's full it's yours. Losing drains one the same way. A chip you haven't filled can't be cashed, and a chip that hasn't drained can't be taken.
3. **One look from the middle.** The stalls stand in a ring round your clock and chips. When one wants a decision its whole window lights up, and it makes a noise of its own from its own side. Quiet ones go dark. So you find out _where_ without looking, and _what_ by looking. There are no charts: the picture is the price. Only the Machine draws a line, because that's what it does.
4. **It starts slowly.** Every warning lasts two and a half seconds or more. On days one to three nothing asks while something else is asking, on four to six two things can, and after that three. No day ends much busier than it began. `npm run pace` measures it, and the tests hold it there.
5. **The pit gets as busy as you can handle.** Three stalls are open at the bell. More open at 8, 10, 12 and 15 chips, and stay open. With three to a stall, a bigger pile means watching more stalls, so the skill is choosing which few to follow.
6. **Everything you need is drawn.** No clue text, no odds, no bars. If a stall knows something you should know, it's in the picture: which way the flame goes, where the pencil's waiting, what Barry's thinking about. `tell()` still says it in words, for robots, tests and screen readers.
7. **Every clue is at its own stall, but one.** Keith, with the red umbrella, hurries to a stall just before it moves. He's always wrong.
8. **The middle window is yours.** Your chips, the clock, a face for each promise with how far through it you are, and whoever wants something this second. Only ever one person at a time. Contracts, or C, has everything in full, and the pit waits while you read.
9. **A new stall stops the pit and gives you its card.** What it is, what to look for and what it means, all of it true. Rules, first on the bar on every screen, has every card you've had so far.
10. **You're never out of it.** Lose every chip and Mags finds five more, once a day. Can't afford the buy-in and she covers it. She never asks for it back.

**Lulls are part of it.** Twice a day nothing new starts. Don't fill the gaps.

### What people want

Each client has one sort of mission, and it's exactly the same every time they come. You can take them all. Each one you take makes the next worth a chip more, and saying no costs nothing. Two missions never want opposite things.

| Who                | The mission                                             | Kept two: a friend                          | Broken two: an enemy                                  |
| ------------------ | ------------------------------------------------------- | ------------------------------------------- | ----------------------------------------------------- |
| **Mrs Pellow**     | Keep a chip by the cat, 20 seconds in all               | The cat sits by whichever stall starts next | The cat comes for your biggest pile, and takes a chip |
| **Mr Hoshino**     | Press nothing while the eye is open. Twice, 3 seconds   | The eye looks at whatever can't wait        | It opens angry. Putting chips down costs one          |
| **Pip**            | Do what he points at. Two out of three, 6 seconds       | Shutters open two chips sooner              | Free lemonade, and every crowd leaves                 |
| **Father Crumb**   | Leave a pile alone till amen. Twice, 6 seconds          | Your first lost chip each day comes back    | Lightning, at two stalls you're told about            |
| **Colonel Thrupp** | Whistle: every chip home. Twice, 5 seconds              | His men rescue one pile a day               | A shell for your biggest pile                         |
| **Sterling Vane**  | Get a chip down before his hat lands. Three out of five | Matches your best win of the day            | Copies your biggest pile, then dumps it               |

If the day ends before somebody's got round to asking, that isn't held against you.

An enemy always tells you what's coming, where and when, with time to get out. None of them ever hides anything or stops you cashing out. A bond is one number, up one for each promise kept and down one for each broken, and it lasts until you change it.

### Deals

Something good, and something smaller it costs you. They never touch how a stall behaves, so what you see is as true as ever. `reckon()` in `sim/day.ts` has all of them, a line or two each.

| Who             | Deal            | Good                                                                   | The catch                                               |
| --------------- | --------------- | ---------------------------------------------------------------------- | ------------------------------------------------------- |
| **The Council** | Rounded up      | A chip that's half full pays as a whole one                            | A chip that's half drained counts as lost               |
|                 | Expenses        | Your first losing pile there each day is paid back in full             | Every losing pile after that loses 1 more               |
|                 | Matched funding | A free chip beside yours. You keep what it wins, and it's lost first   | A bill for 2 chips at the bell                          |
| **The Church**  | Forgiveness     | After a loss there, your next win there pays 3 extra                   | After a win there, your next win there pays 1 less      |
|                 | Blessing        | After a win there, your next win anywhere pays 1 extra                 | After a loss there, your next win anywhere pays 1 less  |
|                 | Penance         | Chips lost there are saved, and your next win there pays them all back | Any still saved at the bell are gone                    |
| **The Machine** | Multitasking    | 1 extra for every other stall you're on, up to 3                       | On no others, 1 less                                    |
|                 | Nothing wasted  | A part-filled chip is kept for your next pile there                    | So is a part-drained one                                |
| **The bay**     | Deep            | Holds 5 chips, not 3                                                   | Any losing pile loses 1 more                            |
|                 | Hungry          | Each win in a row pays 1 more than the last, up to 3 extra             | A loss takes back every extra from that run, and 1 more |
|                 | High tide       | Wins in the last 40 seconds pay 2 extra                                | Before that, a losing pile loses 1 more                 |

A catch never takes the only chip you've won. They last a day if they're Furious or Cross with you, two if they're Fine, and two with no catch on the first if they're Fond. Whatever's due is next to the stall's name: what your next win pays, what you stand to lose, or a jar with the bit that's left over.

### The phone

Sign something, and they ring the next morning before anybody's let in. You can't say no, so it can only do you good: two chips, and they think better of you. Signing on its own doesn't please them. Missing it costs nothing, and they'll ask twice.

Dray has a form that wants stamping three times. The Bishop passes the plate: one in, three back. The Machine wants to know if you're human. The eye turns into a chip with a slot in it. The plate and the eye need a chip in your hand. What they'll want is on the front page before you sign.

## The count

The day is counted out one stall at a time, worst first, then the people you promised, then the good ones, so it ends on your best. Losses slide away without a sound. Each chip that lands is a note higher than the last. Then it all turns into money, under a line marked with the price of a seat. A second press skips it. The ship's horn is kept for seats, and is never used for being close.

The ship comes in on night three, and nobody mentions it before then. Three round windows with a face in each: you, Mags and Oswin. Buy somebody a seat and their light goes on.

## The money

A chip is worth more every day, and you always buy in for five, so every chip hurts more and none of them ever stops mattering. Tickets cost £4m, £16m and £50m, and never change. All of it is in `story/money.ts`, and `npm run campaign` plays it as five kinds of player. The aim: somebody who never improves gets two, somebody steady gets two or three, and somebody good gets all three, late.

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

- **Quiet, quiet, dread, then everything at once.** The horn at the count is the loudest moment. Nothing else may compete with it.
- **A loss is silence.** No explosion, no jingle.
- **Everything on screen is true.** No fake near misses, no decoys, no hidden thumb on the scale, and nothing ever drawn over what a stall is doing.
- **No surprises.** If it changes, you were shown for two and a half seconds. If it's against you, there was time to get out.
- **Cashing out always works.**
- **Seven stalls at most, four on a phone, and you have to earn the last four.**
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
