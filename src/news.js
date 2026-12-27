// What came with every update, newest first. The page "What's new" shows it. One entry for each version that went out; a test holds the newest one to the version in package.json.
// v: version, d: the day it came out, h: what it is about, pic: a picture from public/art, L: groups of [heading, lines]. show: opens by itself once for someone who has played before.
export const NEWS = [
  { v: '0.7.1', d: '27 December 2026', h: 'A guide, patch notes and a fresh start', pic: 'station', show: 1, L: [
    ['New', ['The guide: how everything works, with pictures of the enemies and where to shoot them. It is on the title page and in the pause menu.', 'This page. It keeps what came with every update since the first.', 'Settings, Progress: see what you have, and reset all of it to start fresh. Your settings stay.']],
    ['Fixed', ['A reset from the pause menu now really starts from nothing. Before, the fight you were in came along.']],
  ] },
  { v: '0.7.0', d: '27 December 2026', h: 'The big one', pic: 'jungle', L: [
    ['You', ['Three classes: the Strider is fast and throws lightning, the Bulwark is heavy and brings fire, the Beacon heals and bends gravity. They replace the powers over time.', 'Every power has a second version, which opens as you play.', 'Power belongs to you now, not to the gun. Every run raises it, and all you wear follows.']],
    ['Enemies', ['The living reef: five kinds, and the Old Bloom.', 'The machines of stone and gold: five kinds, and the Assayer.', 'The two fight each other out in the open. Enemies react far more to being hit.']],
    ['Places', ['The Green Lung, a glowing jungle in a broken dome.', 'Five strikes with two computer teammates. Goals, places, enemies and one twist change every time.', 'A quick job of about five minutes.', 'Other players everywhere: at the station, out in the open and in strikes. The computer plays all of them.']],
    ['Guns and finds', ['Twelve new guns, four of them lasers. All guns kick harder and sound deeper.', 'Fewer finds, and better ones. The last crate of most runs lays out three, and you take one.', 'Hold a button to wear the find on the card, press it again to take that back.', 'The gun hunt: choose a gun and two perks, and every run brings the perfect one closer.', 'Bounties, ranks with Ilse, Bo and Quill, and a strike of the week.']],
    ['Stop at any moment', ['The game keeps your place to the second, in every mode, even when you close it.', 'The bells of the raid are something to shoot now. No order to remember any more.']],
  ] },
  { v: '0.6.2', d: '25 December 2026', h: 'Even with a frame limit', pic: 'tide', L: [
    ['Smoother', ['A limit of 60 in the game and 60 on the Deck gives an even 60.', 'The controls no longer get slower after a busy moment.', 'The picture stays sharp when a limit is on.', 'A short press of a button always counts.']],
  ] },
  { v: '0.6.1', d: '25 December 2026', h: 'Sound on the Steam Deck', pic: 'crown', L: [
    ['Sound', ['It starts by itself on the Steam Deck, without touching the screen.', 'Deep sounds, such as the great bell, carry on small speakers.', 'It comes back after sleep, and when you plug in headphones.']],
  ] },
  { v: '0.6.0', d: '25 December 2026', h: 'The first raid', pic: 'bell', L: [
    ['New', ['The Last Bell: down below the ring, through the dark beside a lamp, to the giant at the bottom.', 'Its crate always holds a Prime gun.', 'The page "Where to?" has a new layout.']],
  ] },
  { v: '0.5.0', d: '25 December 2026', h: 'The Long Fall', pic: 'fall', L: [
    ['New', ['The Long Fall: a run without end through falling pieces of the ring. No two are the same, and every fifth holds a boss.', 'Borrowed hours: powers you choose on the way down. They last until the fall ends.', 'Juno and Harrow come along if you ask them to.']],
  ] },
  { v: '0.4.0', d: '25 December 2026', h: 'Heavy guns', pic: 'sCount', L: [
    ['New', ['Heavy guns in a place of their own: the Skua launcher and the Gannet repeater.', 'Two guns there is only one of: Loud Goodbye and Tomorrow\'s Rain.', 'Bo\'s bench turns glass into guns.', 'Three small goals a day leave crates at Tether Station.']],
  ] },
  { v: '0.3.0', d: '25 December 2026', h: 'A harbour, a home and a story', pic: 'm1', L: [
    ['New', ['The Held Tide: a drowned harbour to roam, with events, crates and eight hidden moments.', 'Tether Station, your home, with Ilse, Bo and Quill. Everybody speaks.', 'Four story missions, with a boss at the end that wears your own outline.']],
  ] },
  { v: '0.2.0', d: '25 December 2026', h: 'Guns that kick', pic: 'm2', L: [
    ['Better', ['Every gun kicks much harder, with a throw, a flash and a sound of its own.', 'Glass flashes white and cracks, then breaks and flies the way you shot it.', 'The damage of one burst adds up in one number beside the sight.']],
    ['New', ['The Steam Deck version, which updates itself.']],
  ] },
  { v: '0.1.0', d: '24 December 2026', h: 'The first version', pic: 'm3', L: [
    ['It began with', ['The climb to the Crown: three fights, and the Glazier at the top.', 'Glass hunters that crack and shatter, six guns, armour, perks, and danger levels without end.', 'Free Play, difficulty, and buttons you can move.']],
  ] },
];
// Is there something the player has not read? was: the newest version whose notes they have seen.
export const unread = (was) => { const i = NEWS.findIndex((n) => n.v === was); return i < 0 ? NEWS : NEWS.slice(0, i); };
