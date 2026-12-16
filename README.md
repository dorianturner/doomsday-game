# Shorting Doomsday

**Play it: https://shorting-doomsday.vercel.app**

Get rich from the end of the world, then buy a way out for your three-person office.

A dark comedy trading game. The old gods are rising, the Machine is taking over, and the market is open as normal.

![The pit: seven stalls, each in its own window, with the stopwatch, your chips and the thing in the bay in the corner](docs/pictures/pit.png)

## Run it

1. Install Node 22 or newer, the LTS version from https://nodejs.org.
2. Download or clone this project, open a terminal in its folder, and run:

```bash
npm run dev        # then open http://localhost:5173
```

The first run installs what the game needs. If your Node is too old, it says so and stops.

| Command | What it does |
|---|---|
| `npm run check` | Types and tests. Run before every commit. |
| `npm run bots` | Robots play hundreds of days each way, on every stall under every law, and report the money. Run after changing any number or rule. |
| `npm run campaign` | Robots play the whole ten days. Run after changing prices in the story. |
| `npm run shots` | Plays every screen, saves pictures to `shots/`, fails on errors. First time: `npx playwright install chromium`. |
| `npm run content` | Writes every line in the game to `docs/CONTENT.md`, with what the owner has approved. |
| `npm run build` | Website build in `dist/`. |
| `npm run build:single` | The whole game as one HTML file in `dist-single/`. |

## Find your way around

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how it fits together, and where each kind of change goes
- [docs/DESIGN.md](docs/DESIGN.md): what makes it good, and what to protect
- [docs/ROADMAP.md](docs/ROADMAP.md): what is real, what is a placeholder, what to build next
- [docs/DIRECTION.md](docs/DIRECTION.md): what each part of the game is for, and what it should become
- [AGENTS.md](AGENTS.md): the rules for coding agents
- [REVIEW.md](REVIEW.md): how to review a change
- [DEPLOY.md](DEPLOY.md): how to release it
