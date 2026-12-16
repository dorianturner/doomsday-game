# Deploying

**The live game is https://shorting-doomsday.vercel.app**, hosted on Vercel.

**Anything that lands on `main` is meant to go live**, so `main` must always be playable. Work on a branch, open a pull request, and merge when the checks are green. Merging is the owner's call.

## Before any release

```bash
git switch main && git pull
npm ci
npm run check
npm run bots
npm run campaign
npm run shots     # then look at the pictures
npm run build
npm run story     # clicks through all ten days in the real build
npm run preview   # play one story day and one wild day in the real build
```

Also check by hand:

- [ ] A save from the last release still loads
- [ ] The opening can be skipped, by button and by Escape
- [ ] Sound can be turned off
- [ ] `docs/ROADMAP.md` is still true

Then raise the version with `npm version patch` (fixes) or `npm version minor` (new content). This makes a commit and a tag. Push both with `git push --follow-tags`.

## Where it can go

### Vercel, the live playtest

**Connect it once.** Until this is done, pushing does not update the live game.
1. In the Vercel dashboard, open the project `shorting-doomsday`, then Settings, then Git.
2. Choose GitHub, install the Vercel app when asked, and give it access to `dorianturner/game`.
3. Connect that repository. Keep `main` as the production branch.

**After that:**
- A push to `main` builds and replaces the live game.
- A push to any other branch gets its own preview address. Only people on the Vercel team can open previews.
- The settings are in `vercel.json`. No keys or environment settings are needed.
- If a release is bad, use Instant Rollback in the Vercel dashboard, then fix it on a branch.

To put out only what the owner has approved, set `VITE_APPROVED_ONLY=1` in the project's environment settings.

### One file, to send to someone
`npm run build:single` puts the whole game in one file, `dist-single/index.html`. Send that file, or host it anywhere.

### itch.io, for public playtests
```bash
npm run build
cd dist && zip -r ../shorting-doomsday.zip . && cd ..
```
Upload the zip as an HTML project and tick "This file will be played in the browser". `index.html` must be at the top of the zip, which is why you zip from inside `dist`. Set it to 1280 × 720 with the fullscreen button on.

### Any static website host
- Build command: `npm run build`
- Folder to publish: `dist`
- No server, database, keys or environment settings are needed.

Paths are relative, so it also works from a sub-folder.

### Steam, later
Not set up. It needs:
1. A desktop wrapper (Electron is the plan) that opens `dist/index.html`.
2. `src/app/save.ts` writing to files, so Steam Cloud can copy them.
3. A quit button, fullscreen, window sizes and controller support decided.
4. Windows first. Test Steam Deck separately.

Allow plenty of time: Valve charges a fee per game, makes you wait after paying it, needs the store page public for a while before launch, and reviews both the page and the build. AI-made content that players see has to be declared. Check the current rules in Steamworks before planning dates.

## If a release is bad

1. Put the last good version back: `git switch --detach v0.1.0`, build, and upload that.
2. Fix the problem on a branch with a test that would have caught it.
3. Never undo a `SAVE_VERSION` increase. Players may already have new saves. Ship a conversion instead.

## Keys

None are needed today. If that changes, they go in the host's or GitHub's secret settings, never in the repo. `.env` files are already ignored by git.
