// The guide to the game: chapters made of a few kinds of blocks. The page "Guide" in pages.js draws them. No screens here, so that a test can read all of it.
// {fire} and the like turn into the button the player has for that job right now. See JOBS in binds.js. {take} is the one that takes a find off the table.
// foes may name another picture at the end; 0, 0 is for no mark.
// p: a line of text. h: a small heading. L: rows of [icon, name, text]. steps: the same, numbered. cards: [picture, small head, name, text]. foes: [id, name, text, where its light sits in the picture, in hundredths]. keys, kls: the buttons and the classes, drawn from the game itself.
// What each button does, in the chapter Controls. The name comes from JOBS.
export const DOES = { fire: 'Shoot.', aim: 'Closer and steadier.', reload: 'Also happens by itself when the magazine is empty.', swap: 'Between your two guns.', jump: 'Again in the air for a second jump.', crouch: 'While you sprint, it is a slide. Sprinting stands you up again.', run: 'Push once and keep walking.', dash: 'Dodge, wall or healing circle, whatever your class has.', field: 'Back after about 20 seconds.', rewind: 'A blade, a charge or a push.', ult: 'Your strongest power. The big mark shows when it is ready.', heavy: 'Takes it out, or puts it away.', wear: 'Hold to wear the find on the card. Press for the next card, or to take it back.', gear: 'Your guns and armour.' };
// The classes in a few words, for the chapter about them.
export const BRIEF = {
  strider: { dash: 'Nothing can hit you, and it reloads your gun.', field: 'Lightning that jumps from enemy to enemy.', rewind: 'Comes back to your hand when it kills.', ult: 'Two copies of you shoot along.', jump: 'Jump three times in a row.' },
  bulwark: { dash: 'Stops their shots and lets yours through.', field: 'Sets the ground on fire for a while.', rewind: 'Ram an enemy and set it on fire.', ult: 'Press Fire to leap and crash down.', jump: 'A strong second jump that ends in a slam.' },
  beacon: { dash: 'A circle that heals, and makes shots stronger.', field: 'Pulls everything near into one point.', rewind: 'Throws enemies back.', ult: 'A small sun that goes where you look.', jump: 'Hold jump in the air to float.' },
};
export const GUIDE = [
  { id: 'start', n: 'Start here', h: 'Your first five minutes', B: [
    { p: 'You are a salvor on a broken ring in space. You go out, win a fight or two, and come home stronger.' },
    { steps: [
      ['ember', 'Shoot what glows', 'Every enemy carries a light. Hits on it do much more damage than hits anywhere else.'],
      ['ult', 'Use your powers often', 'Your class move, grenade and melee come back by themselves. Your super fills while you fight: press {ult} when it is ready.'],
      ['shield', 'Step back to heal', 'Your shield fills again after about 4 seconds without a hit, your health after 6. Keep moving and use cover.'],
      ['chestbox', 'Open the crates', 'A run ends with a crate. When three finds are laid out, look at each to compare them. Take one with {take}.'],
    ] },
    { p: 'If you fall, you stand up again and take on that wave once more. You lose nothing, and the enemies hit a little softer. Begin with the story. After that, a Quick job is always a good choice when you have five minutes.' },
  ] },
  { id: 'keys', n: 'Controls', h: 'Your buttons', B: [{ keys: 1 }] },
  { id: 'kls', n: 'Classes', h: 'Three ways to fight', B: [
    { kls: 1 },
    { p: 'Play a class, and a second version of each of its powers opens. Choose between them under Class. You can change your class there too, from your next run on: all three share your power, your gear and your glass.' },
  ] },
  { id: 'go', n: 'Where to go', h: 'What to play, and for how long', B: [
    { cards: [
      ['tide', 'About 5 minutes', 'Quick job', 'Three small things to do, then a good crate.'],
      ['m1', 'Four missions', 'The story', 'With voices, and a boss at the end. Begin here.'],
      ['sGarden', '6 to 10 minutes', 'Strikes', 'Five, with two teammates and guns of their own.'],
      ['crown', 'About 5 minutes', 'The Crown', 'Three fights, then the Glazier. Beat your best time.'],
      ['jungle', 'As long as you like', 'Roam', 'The Held Tide and the Green Lung: events, crates and other players.'],
      ['bell', '10 minutes or more', 'The raid', 'Down to the giant. Always gives a Prime gun.'],
      ['fall', 'Until you fall', 'The Long Fall', 'A new power after every piece. You may fall twice: the third time ends it.'],
      ['station', 'No shooting', 'Tether Station', 'Home, with your crates, Ilse, Bo and Quill.'],
    ] },
    { L: [['up', 'Danger', 'The number on the page Where to? makes enemies tougher and finds better. Win a strike, the raid or the Crown at one level to open the next.'], ['squad', 'Company', 'Who goes, on the same page: alone, with Juno, or with Juno and Harrow. Stand close to a friend who is down, and they get up.'], ['heart', 'Too hard or too easy?', 'Settings, Game, Difficulty. Gentle, Normal or Ruthless, with the same finds. Free Play, on the title page, is gentle and has every kind of gun from the start.']] },
  ] },
  { id: 'loot', n: 'Finds', h: 'Getting stronger', B: [
    { L: [
      ['up', 'Power is yours', 'Every run raises it, whatever you find, and everything you wear follows. So choose a gun because you like it.'],
      ['star', 'Colours', 'Grey is Common, green Tuned, blue Rare, purple Prime, and gold is Singular: there is only one of it. Tuned and Rare guns have one perk, Prime guns two.'],
      ['wear', 'Wear it right there', 'A card shows the find beside the gun it would replace. Hold {wear} to wear it. One press right after takes that back, and one press before shows the next card.'],
      ['glass', 'Glass', 'Plain finds turn into glass by themselves. Spend it in Gear to raise a Rare or better find, up to five times, or let Bo make you a gun.'],
      ['chase', 'The gun hunt', 'Open Where to? and press Your gun hunt. Choose a gun you have found and two perks. After about 10 runs it comes with one of them, after 20 with both, and after 30 it is perfect. Strikes and the raid count for more.'],
      ['lock', 'Lock what you love', 'In Gear, a locked find can never be scrapped by accident. Prime and Singular finds are never scrapped together with the weaker ones.'],
    ] },
  ] },
  { id: 'guns', n: 'Guns', h: 'Which gun does what', B: [
    { L: [
      ['gun', 'Rifles', 'Good at everything. Tern and Swift are fast, Raven is slow and hits hard, Wren fires three at a time.'],
      ['gun', 'SMGs', 'Best up close. Finch is the fastest, Coot is the calmest with the biggest magazine, Magpie sits in between.'],
      ['gun', 'Shotguns', 'For the last few steps. Every hit from close by mends your shield, so go in. Grebe hits hardest, Rook fires by itself while you hold.'],
      ['ember', 'Lasers', 'Hit at once and set enemies on fire. They get hot instead of empty, so pause for a moment. Kestrel is a rifle, Dipper an SMG, Ibis a shotgun.'],
      ['aim', 'Bittern and Heron', 'Few shots that count, so aim for the light. Bittern is a hand cannon, Heron reaches the furthest of all.'],
      ['heavy', 'Heavy guns', 'Skua and Gannet have a place of their own: press {heavy}. Bo gives you your first after the first story mission. Rounds are rare, so keep them for big enemies.'],
    ] },
  ] },
  { id: 'glass', n: 'Glass hunters', h: 'The glass hunters', B: [
    { foes: [
      ['', '', 'They are all over the ring. Their light burns in the chest, and all the glass around it can be shot away. The ring in each picture shows where to aim.', 0, 0],
      ['splinter', 'Splinter', 'Fast, on three legs, and leaps at you. Breaks quickly.', 56, 42],
      ['shardling', 'Shardling', 'Small and seldom alone. Good for a grenade.', 50, 41],
      ['prism', 'Prism', 'Splits in two when it breaks, unless you finish it through the light.', 50, 37],
      ['lancer', 'Lancer', 'A thin line is its aim. When the line turns white, get out of the way.', 50, 35],
      ['warden', 'Warden', 'Hides behind a pane. Shoot that to pieces, or get behind it.', 50, 35],
    ] },
  ] },
  { id: 'reef', n: 'Living reef', h: 'The living reef', B: [
    { foes: [
      ['', '', 'It grows in the Green Lung and comes for the harbour. Its lights mostly sit on the back, so let it pass you, or shoot from the side.', 0, 0],
      ['runner', 'Runner', 'Runs up to you and bursts. Shoot it while it is far away, best among its friends.', 45, 31],
      ['spitter', 'Spitter', 'Throws acid in a high arc. Leave the wet ground.', 71, 55],
      ['snare', 'Snare', 'Hides among the plants and pulls you in. Shoot the arm that holds you. A dodge or a charge frees you too.', 59, 38],
      ['brood', 'Brood', 'Slow, but sends out small ones without end. Go for the eggs on its back first.', 35, 30],
      ['shellback', 'Shellback', 'Charges behind its shell. Step aside, let it hit a wall, then shoot the soft end.', 24, 43],
    ] },
  ] },
  { id: 'stone', n: 'Machines', h: 'The machines of stone and gold', B: [
    { foes: [
      ['', '', 'They came to measure what is left, and fight the reef wherever they meet. Let them, or join in: every enemy that falls counts for you.', 0, 0],
      ['rifleman', 'Rifleman', 'Fires four shots, then hides. Shoot when it steps out.', 51, 34],
      ['guard', 'Guard', 'Walks behind a slab. Break it, or go round. Keep your distance, it strikes with it.', 51, 34],
      ['drone', 'Drone', 'Mends the others while it hangs still. Always shoot it first.', 52, 49],
      ['siege', 'Siege Gun', 'Digs in far away and draws a line to you. When the line stands still, move.', 45, 49],
      ['hammer', 'Hammer', 'Runs the last few steps and strikes. Jump over the wave, then shoot off its plates.', 51, 34],
    ] },
  ] },
  { id: 'boss', n: 'Bosses', h: 'The great ones', B: [
    { foes: [
      ['', '', 'All of them warn you. Leave the red circles before something lands in them, and jump over the waves on the ground.', 0, 0],
      ['glazier', 'The Glazier', 'On the Crown. Shoot the plates off its light. Hit it hard when it sings, or hunters get up again.', 50, 35],
      ['manifold', 'Manifold', 'The end of the story. It splits again and again. Break both of a pair quickly, or one comes back.', 0, 0, 'm4'],
      ['oldbloom', 'The Old Bloom', 'In The Garden Remembers. Jump over its arm. After every blow a bud opens: shoot it.', 50, 64],
      ['assayer', 'The Assayer', 'In The Last Assessment. Shoot off a leg or a gun, and its chest opens for a while.', 58, 49],
      ['toller', 'The Toller', 'In the raid. Shoot the bells that light up. That opens its heart: give it all you have.', 0, 0, 'bell'],
    ] },
  ] },
  { id: 'home', n: 'Tether Station', h: 'Your home', B: [
    { p: 'No shooting here. Your crates stand on the deck, and three people wait for you. They like you more the more you do, and every new rank brings a crate.' },
    { L: [
      ['beacon', 'Ilse', 'Has the bounties: three small goals a day. Each leaves a crate at the station, all three together a better one. She likes bounties, strikes and the raid.'],
      ['wrench', 'Bo', 'Turns glass into the kind of gun you ask for. Likes it when you spend.'],
      ['book', 'Quill', 'Keeps the gun book, sells a few things every day, and collects the held moments you find out there. Likes new guns and moments.'],
      ['star', 'Strike of the week', 'Its first win brings a fine crate, and it moves your gun hunt twice as far.'],
    ] },
  ] },
  { id: 'stop', n: 'Stop and start', h: 'Stop whenever you like', B: [
    { L: [
      ['pause', 'Just stop', 'Pause, lock the phone, put the Deck to sleep or close the game. Your place is kept to the second, in every mode.'],
      ['fire', 'Carry on', 'The first button on the title page puts you back there, with a count of three.'],
      ['undo', 'Start fresh', 'Settings, Progress, Reset progress. It clears the story, your finds and everything else. Your settings stay.'],
      ['wrench', 'Make it yours', 'Settings has difficulty, the frame limit, aim help, loudness and every button. On a phone you can drag the buttons where you want them.'],
    ] },
  ] },
];
