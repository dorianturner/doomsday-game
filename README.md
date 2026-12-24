# Shorting Doomsday

**Play it: https://shorting-doomsday.vercel.app**

Get rich from the end of the world, then buy a way out for your three-person office.

A dark comedy trading game. The old gods are rising, the Machine is taking over, and the market is open as normal.

![The pit: the stalls in a ring round the stopwatch, your chips and the thing in the bay. The ones that want you are lit](docs/pictures/pit.png)

## Run it

1. Install Node 22 or newer, the LTS version from https://nodejs.org.
2. Download or clone this project, open a terminal in its folder, and run:

```bash
npm run dev        # then open http://localhost:5173
```

The first run installs what the game needs. If your Node is too old, it says so and stops.

| Command                | What it does                                                                                                                        |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `npm run check`        | Types and tests. Run before every commit.                                                                                           |
| `npm run bots`         | Robots play hundreds of days each way, at every stall with every deal, and report the money. Run after changing any number or rule. |
| `npm run pace`         | How often the pit wants a decision from you, day by day.                                                                            |
| `npm run campaign`     | Robots play the whole week. Run after changing prices in the story.                                                                 |
| `npm run shots`        | Plays every screen, saves pictures to `shots/`, fails on errors. First time: `npx playwright install chromium`.                     |
| `npm run reel`         | Films every scene, for watching without playing. Then open `reel/index.html`. No sound.                                             |
| `npm run perf`         | Times every screen in the build, frame by frame. `-- pit --why` says where the time goes. |
| `npm run content`      | Writes every line in the game to `docs/CONTENT.md`, with what the owner has approved.                                               |
| `npm run build`        | Website build in `dist/`.                                                                                                           |
| `npm run build:single` | The whole game as one HTML file in `dist-single/`.                                                                                  |

## Music

“Clash” by Caravan Palace, “Liverpool Street in the Rain” by Mall Grab, “Get a Move On” by Mr Scruff, “Nightswim” by Deeb, “Summer Madness” by Kool & The Gang, and “Xtal” by Aphex Twin.

## Find your way around

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how it fits together, and where each kind of change goes
- [docs/DESIGN.md](docs/DESIGN.md): what makes it good, and what to protect
- [docs/ROADMAP.md](docs/ROADMAP.md): what is real, what is a placeholder, what to build next
- [docs/DIRECTION.md](docs/DIRECTION.md): what each part of the game is for, and what it should become
- [AGENTS.md](AGENTS.md): the rules for coding agents
- [REVIEW.md](REVIEW.md): how to review a change
- [DEPLOY.md](DEPLOY.md): how to release it
