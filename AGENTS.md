# Broken Meridian

`docs/0.7.md` tells how version 0.7.0 (classes, two alien races, the jungle, strikes, other players) was put together, with the names of events and the balance numbers.

A solo sci-fi looter shooter in the browser (phone, desktop, controller). three.js and vite, no other engine. Everything you see is real 3D; everything you read is plain English.

## Run and check
- `npm install`, `npm run dev`, `npm run build`, `npm test` (fight rules, lands, crystal, gear, saves, events, missions, home, heavy guns, bench, goals).
- `node scripts/shots.mjs OUT "js;;js" W H keys|touch|deck [url]` opens the real page like a player and takes a picture after each step. In the page: `go(seconds, input)` plays on with made-up input, `bot(seconds)` lets the computer player play, `bm` is the running game, `arms.roll(dice(7), { power: 12, base: 'echo' })` makes a find.
- `node scripts/climb.mjs SEED SKILL LEVELS normal|easy|hard` plays danger level after danger level and wears what it finds. `node scripts/runs.mjs` plays single runs. Look at both after any change to numbers in `src/sim`.
- `bench.html` with `scripts/bench.js` is a stage for looking at single things; `node scripts/look.mjs` takes its pictures. It is not part of the build.

## Where things are
- `src/sim/`: the fight, without a screen. `world.js` (you, shots, powers, waves, finds), `foes.js` (minds of the hunters and the boss), `land.js` (the piece of the ring: ground, ruins, what blocks), `arms.js` (guns, rolls, rarities), `pose.js` (how bodies move), `bot.js` (computer player). It tells the rest what happened through `world.said`; every event is `{ t: 'name', ... }`, so never use `t` for anything else in one.
- `src/gfx/`: the picture. `view.js` ties it together, `stage.js` draws hunters and effects, `glass.js` the glass, `fp.js` your hands and guns, `land.js` the world, `light.js`, `sky.js`, `post.js`, `shelf.js` (finds as pictures, and the big model on the gear page).
- `src/hud.js` (what you see while playing), `src/ui.js` (pages), `src/ui.css`, `src/gear.js` (what you own), `src/save.js`, `src/input.js`, `src/binds.js`, `src/pad.js`, `src/thumbs.js`, `src/sound.js`, `src/pace.js` (frame limit), `src/update.js` (update notice), `src/main.js` (starts everything).
- Lands: `src/sim/maps/` (crown, tide, station: shape of the ground, what stands on it, light, start) and `MAPS` in `src/game.js`. `src/gfx/moods.js` holds the light of each. What only one land draws is in `EXTRA` in `src/gfx/land.js` (`tide.js` the frozen wave, `station.js` the people, the ring map and the lanterns). Lamps in a map's `lamps` really light what is near.
- Open harbour and story: `src/sim/zone.js` (patrols, events, crates, held moments), `src/sim/jobs.js` (steps: go, talk, fight, hold, break, hunt, manifold, chest), `src/sim/story.js` (missions, every spoken line, who says what when), `src/gfx/events.js` draws them, `src/talk.js` decides who speaks. Home is `src/sim/station.js`.
- Heavy guns (`heavy: 1` in `GUNS`) have a third slot `h`, few rounds (`p.ammo.h` in the gun, `p.spare` in your pockets, both counted in rounds) and never count towards the power number. `earn()` in `world.js` decides when a brick of rounds drops. `BLAST` in `arms.js` lists the perks that fit a gun whose rounds burst.
- Bo's bench is `make()` in `src/gear.js` and `bench()` in `src/ui.js`. The three goals a day are `src/goals.js`; what they earn waits as crates in `src/sim/station.js`.
- The Long Fall: `src/sim/fall.js` (a run: depth, tethers, ways, strength), `src/sim/hours.js` (the borrowed powers), `src/sim/maps/fall.js` (builds a piece from a number, five looks), `src/gfx/gates.js` (hourglass, tears, crate). `public/art/fall.webp` is its card.
- The raid: `RAID` in `src/sim/story.js`, its land in `src/sim/maps/bell.js`, its steps `bells`, `lead` and `toller` in `src/sim/jobs.js`. The Toller: body in `src/glass/bodies.js`, pose `rise()` in `src/sim/pose.js`, mind in `src/sim/foes.js`; marked circles are `world.omens`. Shut it cannot be hurt; `f.gape` is its door, `f.mode` is shut, open or end. `tests/raid.test.js` checks that its hand lands in its circle.
- The squad: `src/sim/mate.js` (Juno and Harrow: where they stand, whom they shoot, going down and getting up), `src/gfx/mates.js` (draws them), `tools/mate.py` (makes their bodies). Off unless asked for, never at the station. They must do less than about a third of the damage: `tests/squad.test.js`.
- Classes: `src/sim/classes.js` (names, words, which power goes where), `src/sim/world.js` (what they do), `src/gfx/powers.js` and `src/gfx/arcs.js` (how they look), `tools/powers_sound.py`. `p.cls` is the class, `p.on` a number: how long the super still lasts.
- Aliens: `KIND` in `src/sim/foes.js` says which people a kind belongs to; their minds are in `src/sim/reef.js` and `src/sim/stone.js`, their bodies in `src/gfx/races.js`. The jungle is `src/sim/maps/jungle.js` and `src/gfx/jungle.js`. Strikes are `src/sim/strikes.js`, the quick job `src/sim/quick.js`.
- Other players are made up: `src/sim/others.js` (names, manners, chat), drawn by `src/gfx/mates.js`. `crowd` says how many. Nobody real is ever connected.
- Drop and resume: `src/sim/keep.js` writes the whole living world down as text and wakes it again. So nothing that lives in a `World` may hold a function or a closure. When the shape of a world changes, raise `FORMAT` there: an old fight is then dropped gently instead of waking up broken. A good copy is kept beside the newest one.
- Finds: `src/equip.js` (hold to wear, take back), `src/book.js` (gun book and the hunt of about 30 runs), `src/kept.js`, `src/pages.js` (class, book and bounty pages).
- Voices: `python3 tools/voices.py WORKFOLDER [ID...]` records the lines of `story.js` with Kokoro into `public/audio/voices.*`. A test fails when a line has no recording.
- `bash scripts/cards.sh` takes the pictures for the "Where to?" page from the game itself.
- `tools/`: makes the models (Blender as a Python module), surfaces and sounds in `public/`. `python3 tools/guns_sound.py RECORDINGS public/audio/guns`, `tools/sounds.py`, `tools/music.py` (run them inside `tools/`).

## How a shot feels
- `HOLD` in `src/gfx/fp.js`: how far each gun jumps (centimetres back, degrees up), its flash, how fast it settles. `BLOW` in `src/gfx/view.js`: shake, nod, lean and push of the camera; the Screen shake setting turns all of it down. `kick` in `src/sim/arms.js`: the climb you have to hold down; shots always land where the sight points.
- `SHOVE` and `HURL` in `src/sim/world.js`: what a shot does to the body it hits. `BREAK` in `src/gfx/stage.js`: a kill is the shot, a blink in which the glass stands white and cracked, then the break. `world.halt()` holds only the hunters, never you.
- After any change film a gun picture by picture with a hunter behind the sight, aimed and from the hip, also at 780x360. A gun once blocked its own sight and nobody noticed.
- Guns go through a gentle limiter in `src/sound.js`. More echo or a lower threshold flattens the shots into a hum.

## Rules that must stay true
- No flat pictures moving around: finds, guns, hunters and effects are real models.
- Menus stand still and are easy to read. Things move when they arrive or when you press them.
- No loud, high or ringing sounds. `ear.py` reports how bright each sound is and how long a clear high note lasts.
- Sound must not wait for a tap or a key: the browser has no event for controller buttons, so `poll()` sends `padpress`, and the Deck file starts its sound at once.
- Sprinting while crouched stands you up and runs. The fire button on the phone aims first, then shoots.
- Never puzzles. A boss has a pattern to dodge or a weak spot to shoot, nothing to work out.
- Whoever moves `gait` on must use `stride` from `src/sim/pose.js`, or feet slide (`tests/feet.test.js`).
- After any change to a model (guns, kit, plants, houses, people, enemy bodies) run `node tools/far.mjs`: it makes the simple shapes for far away, and `tests/far.test.js` fails without it. A far shape has to ask the dice as often as the near one, or everything after it lands somewhere else.
- Pictures of finds (`src/gfx/shelf.js`) come back from the graphics chip a moment later (`readRenderTargetPixelsAsync`). Never read them at once: that held the game still at every find.
- `node scripts/speed.mjs` measures every place on a real graphics chip; look at its slowest pictures, not at the average.
- Big files carry a print of their contents in their built name (`named()` in `src/files.js`), so an update never mixes old models with new code.
- About 1.1 to 1.7 million triangles and 110 to 220 draws per picture (the most with several hunters close by). Keep it there: the phone has to stay smooth.

## Steam Deck
- `desktop/` wraps the built game in Electron as one file that updates itself from the latest GitHub release and puts its own pictures into the Steam library. `cd desktop && npm ci && npm run build` makes `desktop/out/Broken-Meridian-SteamDeck.AppImage`.
- `src/pace.js` draws only every Nth refresh, moves the game by even steps, and lowers the sharpness only when the graphics chip is the reason (`src/gfx/gauge.js`). The Deck's own limit slows the screen without telling the browser, so `desktop/screen.cjs` reads the real rate. `node scripts/rate.mjs` plays the real loop on more than forty made-up screens, limits, slow devices and busy moments and measures stutter, delay and sharpness. Run it after touching the loop.
- `node scripts/deck.mjs FILE FOLDER` opens that file on a made-up screen and plays with a made-up controller and Steam folder; with `BM_FEED` it also checks an update from start to restart.
- `node scripts/steam.mjs [name] [size]` draws the Steam pictures from the game itself (scenes in `scripts/steam.json`).
- Publishing a GitHub release with the tag `vX.Y.Z` builds the file and attaches it (`.github/workflows/steam-deck.yml`).

## Releasing
Raise `version` in `package.json`, `package-lock.json`, `desktop/package.json` and `desktop/package-lock.json`, or running games will not notice the update. Before going live, a picky critic plays the build and what it finds gets fixed. Pushing to `main` puts it online. Other branches are not uploaded (`vercel.json`): all of the owner's games share 100 uploads a day.

## Credits
Gun recordings: Free Firearm Sound Library (CC0) by Ben Jaszczak, Brian Nelson, Kevin Heras and Matthew Nanney. Ground surfaces: see `tools/tex.py`. Fonts: Saira (OFL). Everything else is made by the code in `tools/`.
- `src/gfx/crowd.js` draws everything that stands in a land (houses, stalls, stones). Every copy is judged on its own: outside the picture it is skipped, far away it uses its simple shape (`housel`, `talll`, or fewer faces for big rocks), and when it is only a few dots big it is left out. `near` and `tiny` in `LEVELS` (view.js) set how early.
- `paint(colours, { skin: 1 })` turns the steel slot into skin (used for Ilse's face).

## Notes and guide in the game
- Every release starts with a new entry at the top of `src/news.js` (a test compares it with the version in package.json). `show: 1` opens the notes by themselves once, for people who have played before. Use it for updates worth telling.
- `src/guide.js` is the guide. When a rule, a place, a gun or an enemy changes, change it there too. The same facts stand in the guide document that the player has.
- `python3 scripts/foes.py [names]` takes the portraits of the enemies again and prints where their light sits in the picture.
- A reset goes through `wipe()` in save.js and `anew()` in main.js, which makes sure that the fight you were in does not write itself back.
