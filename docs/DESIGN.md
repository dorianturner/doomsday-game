# Design

## The promise
You are rewarded for the world ending, right up until it costs you someone you like.

## The pit
**Seven stalls, each with its own way of going wrong, and its own way of giving itself away.** Reading them pays. Nothing is a sure thing.

| Stall | What it does | What you watch |
|---|---|---|
| **Harbour** | The thing in the bay is the tide. It stands up, the water drops, and the price climbs. It sits down, and everything floods | The thing. When it stops, gulls land on it. Seven times in ten it's turning, and at the last moment its eyes say which |
| **Candles** | Climbs, fastest at the end. The flame ducks, and either gets up again or goes out. Then it slides in the dark until somebody finds a match | How much wax is left when it ducks. The chance is on screen |
| **Lemonade** | Pip holds something up, and then does it | What he's holding |
| **Miracles** | Barry manages it, or it was a parable | Backstage: a trapdoor, or the instructions |
| **Lifeboats** | Climbs as it fills. Sails if it's exactly full, sinks if it's too heavy | Seats left, and the luggage that's next |
| **Dry Land** | Drops with each bite. Springs back if it disagrees with him | The shadow, and his stomach |
| **The Machine** | Draws a picture with its own price | The first few lines. Name the picture |

1. **Chips, not bet sizes.** One chip is a tenth of the day's desk, and is worth the same all day. ▲ buys, ▼ shorts, and there's no limit but your own. **Size costs.** Five at once shoves the price against you, ones barely touch it, and it settles in a few seconds. The price you'd really get is on every button. So one is a guess, a few is a view, five is a hurry, and everything at once loses money.
2. **Your pile is on the counter.** Bone chips stand on it if you bought. Black and red ones hang under it if you shorted. They grow and shrink as you watch.
3. **▼ stops at nothing.** One press too many never turns into a bet the other way.
4. **Every clue is at its own stall, but one.** Keith, with the red umbrella, hurries to a stall just before it moves and is wrong seven times in ten.
5. **Your contracts are always to hand.** The button in the top bar, or C, shows them word for word, and the pit waits while you read.
6. **You can always see what you'd lose.** "If it goes now" is on the button.

**Lulls are part of it.** Twice a day everybody goes for tea. Don't fill the gaps.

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
Silence, then one tower of chips under one lamp, climbing to a line marked with the price of a ticket. You hold the button. Worst first, so it ends on the good one. Losses slide away without a sound. Each chip that lands is a note higher than the last. The ship's horn is kept for the moment you cross the line, and is never used for being close.

## Talking to people
Everybody works the same way, morning and night. Click on them, they talk, you get two buttons, and they say one more thing. Never a menu of replies. If a conversation needs a third choice, it's two conversations.

## The evening
One call a night. You talk one of four powers into something, and it's **true in the morning**. Each wants one thing. You see tomorrow's front page before you answer, and what it says is exactly what will happen. How far they go depends on how they feel about you: a day if they're Cross, for good if they're Fine, and for good with a parade if they're Fond. Whoever you took the stall from usually answers while you sleep.

## Rules to protect
- **Quiet, quiet, dread, then everything at once.** The horn at the count is the loudest moment. Nothing else may compete with it.
- **A loss is silence.** No explosion, no jingle.
- **Numbers on screen are true.** No fake near misses, no hidden thumb on the scale.
- **Four stands at most.** Depth comes from how they differ, not from how many there are.
- **Every stand and promise changes how you play.** If it is only a new name, cut it.
- **No sure things.** Betting blind makes next to nothing on every stall under every law. Reading pays, and still loses a fifth to a third of the time. `npm run bots` and the tests check both.
- **One mood scale for everybody.** Furious, Cross, Fine, Fond. Clients and powers use the same four words.
- **A law changes how a stall works, never which way it goes.** If a law tells you what to bet, it's wrong.
- **The cast remembers exact things.** "You shorted her street three times" beats "You monster".

## The humour

**Agreed with the owner:** dark but light. Absurd, in the spirit of *Day of the Tentacle*. You make enormous profits at enormous cost to everyone else, and it stays cheerful.

1. **Nobody is mourned. Everybody is inconvenienced.** People are swallowed and returned, turned into geese, moved to the wrong side of the bay. Then they write in to complain about the parking.
2. **Huge cause, tiny complaint.** The sea takes the high street. The letter is about the bins.
3. **The joke is in what you do, not only in what you read.** The best laugh is seeing your own stupid plan work.
4. **Everyone is completely sincere.** No winking, no sarcasm about the joke, nobody saying "well, that was weird".
5. **Say it once and leave.** If a joke needs a second line to explain it, cut both.
6. **Profit and damage share a line.** "You made £1.4m. Persons inconvenienced: 4,012. Persons now geese: 11."

Keep away from grief, gore, real tragedies, and jokes about who someone is. If a line makes you sad and not guilty, it's the wrong line.

Writing is dry, short and British.

## The look
A woodcut: ink, bone and one red. Shadows are engraved lines, never soft gradients.

**Colour is for what's happening to you, and each one means one thing.** Green is up, red is down, yellow is about to happen. Each owner has their own: Council blue, Church violet, Machine pink, bay teal, Pip orange. The words always say it too, so nobody has to tell colours apart. The values are in `ui/ink.ts` and `style.css`. Don't add another without the owner. Headings are in Grenze Gotisch. Anything that must be read quickly is in Grenze.
