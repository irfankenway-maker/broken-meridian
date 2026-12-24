# Broken Meridian

A solo sci-fi looter shooter in the browser (phone, desktop, controller). three.js and vite, no other engine. Everything you see is real 3D; everything you read is plain English.

## Run and check
- `npm install`, `npm run dev`, `npm run build`, `npm test` (fight rules, land, crystal, gear, saves).
- `node scripts/shots.mjs OUT "js;;js" W H keys|touch|deck [url]` opens the real page like a player and takes a picture after each step. In the page: `go(seconds, input)` plays on with made-up input, `bot(seconds)` lets the computer player play, `bm` is the running game, `arms.roll(dice(7), { power: 12, base: 'echo' })` makes a find.
- `node scripts/climb.mjs SEED SKILL LEVELS normal|easy|hard` plays danger level after danger level and wears what it finds. `node scripts/runs.mjs` plays single runs. Look at both after any change to numbers in `src/sim`.
- `bench.html` with `scripts/bench.js` is a stage for looking at single things; `node scripts/look.mjs` takes its pictures. It is not part of the build.

## Where things are
- `src/sim/`: the fight, without a screen. `world.js` (you, shots, powers, waves, finds), `foes.js` (minds of the hunters and the boss), `land.js` (the piece of the ring: ground, ruins, what blocks), `arms.js` (guns, rolls, rarities), `pose.js` (how bodies move), `bot.js` (computer player). It tells the rest what happened through `world.said`; every event is `{ t: 'name', ... }`, so never use `t` for anything else in one.
- `src/gfx/`: the picture. `view.js` ties it together, `stage.js` draws hunters and effects, `glass.js` the glass, `fp.js` your hands and guns, `land.js` the world, `light.js`, `sky.js`, `post.js`, `shelf.js` (finds as pictures, and the big model on the gear page).
- `src/hud.js` (what you see while playing), `src/ui.js` (pages), `src/ui.css`, `src/gear.js` (what you own), `src/save.js`, `src/input.js`, `src/binds.js`, `src/pad.js`, `src/thumbs.js`, `src/sound.js`, `src/pace.js` (frame limit), `src/update.js` (update notice), `src/main.js` (starts everything).
- `tools/`: makes the models (Blender as a Python module), surfaces and sounds in `public/`. `python3 tools/guns_sound.py RECORDINGS public/audio/guns`, `tools/sounds.py`, `tools/music.py` (run them inside `tools/`).

## Rules that must stay true
- No flat pictures moving around: finds, guns, hunters and effects are real models.
- Menus stand still and are easy to read. Things move when they arrive or when you press them.
- No loud, high or ringing sounds. `ear.py` reports how bright each sound is and how long a clear high note lasts.
- Sprinting while crouched stands you up and runs. The fire button on the phone aims first, then shoots.
- Big files carry a print of their contents in their built name (`named()` in `src/files.js`), so an update never mixes old models with new code.
- About 1.1 to 1.7 million triangles and 160 draws per picture. Keep it there: the phone has to stay smooth.

## Releasing
Raise `version` in `package.json` and `package-lock.json`, or running games will not notice the update. Before going live, a picky critic plays the build and what it finds gets fixed. Pushing to `main` puts it online.

## Credits
Gun recordings: Free Firearm Sound Library (CC0) by Ben Jaszczak, Brian Nelson, Kevin Heras and Matthew Nanney. Ground surfaces: see `tools/tex.py`. Fonts: Saira (OFL). Everything else is made by the code in `tools/`.
