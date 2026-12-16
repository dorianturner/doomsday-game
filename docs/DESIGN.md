# Design

## The promise
You are rewarded for the world ending, right up until it costs you someone you like.

## The pit
**Seven stalls, each with its own way of going wrong, and its own way of giving itself away.** Reading them pays. Nothing is a sure thing.

| Stall | What it does | What you watch |
|---|---|---|
| **Harbour** | The thing in the bay is the tide. It stands up, the water drops, and the price climbs. It sits down, and everything floods | The thing. When it stops, gulls land on it. Seven times in ten it's turning, and at the last moment its eyes say which |
| **Candles** | Climbs, fastest at the end. The flame ducks, and either gets up again or goes out. Then it slides in the dark until somebody finds a match | How low it ducks. The lower, the worse |
| **Lemonade** | Pip holds something up, and then does it | What he's holding |
| **Miracles** | Barry manages it, or it was a parable | Which miracle he's thinking of, and what's backstage: a trapdoor, or the instructions |
| **Lifeboats** | Climbs as it fills. Sails if it's exactly full, sinks if it's too heavy | Seats left, and the luggage that's next |
| **Dry Land** | Drops with each bite. Springs back if it disagrees with him | The shadow, and his stomach |
| **The Machine** | Draws a picture with its own price | The first few lines. Name the picture. The shakier the pencil, the nearer it is to scribbling it out |

1. **Whole chips, and nothing else.** There are no pounds, pence or percentages in the pit. You buy in for five chips every morning, and they turn back into money at the count.
2. **One press, one chip. Three to a stall.** Cash out takes the whole pile. Everything is instant. A pile is worth two and a half times whatever the price has done, rounded to a whole chip, and never less than nothing.
3. **The pit gets as busy as you can handle.** Three stalls are open at the bell. More open at 8, 10, 12 and 15 chips, and stay open. With three to a stall, a bigger pile means watching more stalls, so the skill is choosing which few to follow.
4. **Everything you need is drawn.** No clue text, no odds, no bars. If a stall knows something you should know, it's in the picture: how low the flame ducks, how much the pencil shakes, what Barry's thinking about. `tell()` still says it in words, for robots, tests and screen readers.
5. **Every clue is at its own stall, but one.** Keith, with the red umbrella, hurries to a stall just before it moves and is wrong seven times in ten.
6. **Your promises are pinned to the stall they're about.** Contracts, or C, shows them in full with today's laws, and the pit waits while you read.
7. **You're never out of it.** Lose every chip and Mags finds five more, once a day. Can't afford the buy-in and she covers it. She never asks for it back.

**Lulls are part of it.** Twice a day nothing new starts. Don't fill the gaps.

### Somebody you let down
There are no random disasters. Everything that goes wrong in the pit is a person you refused or broke a promise to, and you are told who and when before the bell.

| Who | What they do | What you decide |
|---|---|---|
| **Thrupp** | Shells your biggest pile | Move it, or swap it for a small one |
| **Pip** | Gives lemonade away, and every mob leaves | Cash out first, or be standing at Lemonade |
| **Vane** | Copies your biggest pile, then dumps it | Let him copy nothing, and he pays you |
| **Pellow** | Sends the man from room six to sit on it | Wait, or give him a chip |
| **Crumb** | Takes his candles back. Ten seconds of dark | Play by shape, or get out |
| **Hoshino** | His manager looks in. Every run turns round | Act natural, on the other side |

Never more than two in a day, and never in a lull.

## The count
One press empties the bag. Every chip lands a note higher than the last and turns into money, under a line marked with the price of a ticket. A second press skips it. The ship's horn is kept for the moment you cross the line, and is never used for being close.

## The money
A chip is worth more every day, and you always buy in for five, so every chip hurts more and none of them ever stops mattering. Tickets cost £3m, £12m and £32m, and never change. All of it is in `story/money.ts`, and `npm run campaign` plays it as five kinds of player. The aim: somebody who never improves gets one ticket or two, somebody steady gets two or three, and somebody good gets all three, late.

## Talking to people
Everybody works the same way, morning and night. Click on them, they talk in a speech bubble, you get two buttons, and they say one more thing. Two short sentences at the most. The contract is four boxes: Task, Pays, Failure and Info. Never a menu of replies. If a conversation needs a third choice, it's two conversations.

## The evening
Four powers each want to change one stall. Say yes to one, and it's **true in the morning**. You see the front page before you answer, and the faces show who it pleases and who it upsets. How long it lasts depends on how they feel about you: a day if they're Cross, for good if they're Fine, and for good with a parade if they're Fond. Whoever you took the stall from usually answers while you sleep.

## Rules to protect
- **Quiet, quiet, dread, then everything at once.** The horn at the count is the loudest moment. Nothing else may compete with it.
- **A loss is silence.** No explosion, no jingle.
- **Numbers on screen are true.** No fake near misses, no hidden thumb on the scale.
- **Seven stalls at most, four on a phone, and you have to earn the last four.**
- **If it can be a picture, it isn't a sentence.** Jokes live in headlines and in what people say. Nowhere else.
- **Every stand and promise changes how you play.** If it is only a new name, cut it.
- **No sure things.** Betting blind makes next to nothing on every stall under every law. Reading pays, and still loses a fifth to a third of the time. `npm run bots` and the tests check both.
- **One mood scale for everybody.** Furious, Cross, Fine, Fond. Clients and powers use the same four faces.
- **A law changes how a stall works, never which way it goes.** If a law tells you what to bet, it's wrong.
- **The cast remembers exact things.** "You shorted her street three times" beats "You monster".

## The humour

**Agreed with the owner:** dark but light. Absurd, in the spirit of *Day of the Tentacle*. You make enormous profits at enormous cost to everyone else, and it stays cheerful.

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
