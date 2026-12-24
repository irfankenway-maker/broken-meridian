// Everything that is said, and the story missions it is said in. Voices are made from these lines by tools/voices.py, so change a line here and make the voices again.
export const WHO = { ilse: ['Ilse Varga', '#9fe6dc'], bo: ['Bo', '#ffc27a'], quill: ['Quill', '#cdbbff'], vael: ['Vael', '#ff8fd0'], held: ['A held voice', '#f2e6c4'] };
// id: who says it, and what.
export const LINES = {
  // --- 1. Low Tide ---
  m1_hail: ['ilse', "Salvor, this is Tether. Ilse Varga speaking. If you can hear me, you're late. If you can't, you're dead, and I'll dock your pay."],
  m1_bo: ['bo', "She doesn't pay anyone. Hi! I'm Bo. I fix guns. You look like you could use a lot of fixing."],
  m1_wave: ['ilse', "That wave has been about to land on this town for two hundred years. Don't shout at it."],
  m1_dark: ['ilse', 'The beacons went dark last night. All three, in one second. Things that fail one by one are broken. Things that fail together were told to.'],
  m1_glass: ['bo', "Okay, glass hunters. See the little light inside? That's the important bit. Be rude to it."],
  m1_ember: ['quill', "Every ember holds one moment from the hour the ring broke. When you shatter one, someone's last ordinary second gets out."],
  m1_talk: ['bo', 'Quill, buddy. We talked about saying that to new people.'],
  m1_rift: ['ilse', 'They are pulling something through, down in the basin. Three seeds hold it open. Break them.'],
  m1_hole: ['bo', "I hate it when there's a hole in the air."],
  m1_beacon: ['ilse', "The beacon by the bell tower. Stay inside its circle until it remembers how to shine. They will object."],
  m1_lit: ['ilse', "One light. It's a start. Take what they left, and come home, salvor."],
  m1_spoke: ['quill', 'Did anyone else hear the beacon speak? No? I will write down that no one did.'],
  // --- 2. The Bell That Never Landed ---
  m2_hand: ['ilse', 'The bell tower has been falling since the day the ring broke. Last night it fell a hand\'s width further.'],
  m2_stop: ['bo', 'Good! Right? Things should land. Landing is healthy.'],
  m2_allowed: ['ilse', 'Nothing here moves, Bo. Nothing is allowed to.'],
  m2_rain: ['quill', 'I once counted the raindrops over this garden. Fourteen thousand and six. I was waiting for someone. I forget who.'],
  m2_seals: ['ilse', 'There. Four seals, tied to the tower. They are not breaking it. They are pulling it down.'],
  m2_shoot: ['bo', "So we shoot the ropes and it stops falling? I love it when shooting is the careful option."],
  m2_vael: ['vael', 'You break what we keep. Do you even know what you are breaking?'],
  m2_talks: ['bo', 'It talks. Ilse, it talks. Is that new? That feels new.'],
  m2_dies: ['vael', 'The wave is not... the thing... it holds back.'],
  m2_write: ['ilse', 'Write that down, Quill.'],
  m2_had: ['quill', 'I already had.'],
  // --- 3. The Crown ---
  m3_sing: ['ilse', 'Every hunter in the harbour looks up at the same hour, at the same place. The Crown. Whatever waits up there sings back to them.'],
  m3_shells: ['bo', "I packed you extra shells. I also packed you a sandwich. One of those is a lie, and I'm sorry, I was hungry."],
  m3_steps: ['quill', 'These steps were built for a parade. I remember the drums. I do not remember the parade.'],
  m3_hall: ['ilse', 'Keep moving. They know where you are going now.'],
  m3_gate: ['bo', 'Lots of them. Like, lots. Did you know you have the best heartbeat for this? Really steady.'],
  m3_glazier: ['quill', 'That is a Glazier. It does not fight wars. It repairs them.'],
  m3_heart: ['ilse', 'It keeps its light behind glass. So break the glass.'],
  m3_won: ['ilse', 'The song has stopped. Good. No. Wait.'],
  m3_turn: ['ilse', 'Every hunter on my board just turned to face the harbour. All of them. At once.'],
  // --- 4. What the Tide Held ---
  m4_go: ['ilse', 'They are going for the last beacon, under the wave itself. Get there first.'],
  m4_locks: ['bo', "Big ones at the locks. The ones with the doors. I don't know why they brought doors. Go around the doors."],
  m4_three: ['quill', 'Three lights. If all three burn, the wave stays where it is. I remember now. I remember the sound of the switch.'],
  m4_hold: ['ilse', 'This is the last one. Whatever comes out of the dark, you stay in that light.'],
  m4_what: ['ilse', 'Something big is coming down the wave. Salvor... it has your outline.'],
  m4_one: ['bo', "So we break it and it's just one thing, right? Right?"],
  m4_two: ['bo', "Oh. It's two things."],
  m4_twins: ['ilse', "They're in pairs. Break one and its twin calls it back. Break both, quickly."],
  m4_voice: ['held', 'If anyone hears this: we did it on purpose. We stopped the hour, because of what was coming after it.'],
  m4_stone: ['ilse', 'I know that voice. It is on every stone of this station. She built Tether.'],
  m4_lamp: ['quill', 'I remember now. I was holding the lamp.'],
  // --- Moments of the last hour ---
  h1: ['held', 'Mum said to wait by the beacon. She said she would only be a minute.'],
  h2: ['held', "Two silver for the fish, and I'll throw in the... oh. Oh, look at the water."],
  h3: ['held', 'Cast off! Cast off, leave the ropes, leave the...'],
  h4: ['held', 'I planted this one the day you were born. It never flowers when you ask it to.'],
  h5: ['held', 'Twelve strokes at noon. I have rung it every day for thirty years. Today it rang thirteen.'],
  h6: ['held', "Gate three won't close. Someone is standing on the other side, and she says not to close it."],
  h7: ['held', "It's beautiful. Isn't that awful? It's so beautiful."],
  h8: ['held', "Tell the machine to hold the lamp steady. Tell it that it doesn't have to remember this."],
  h_first: ['quill', 'You heard that too? Good. I thought it was only me. Bring me every one you find. I have a shelf.'],
  h_four: ['quill', 'Four of them now. They do not know that they are the last. Nobody ever does.'],
  h_all: ['quill', 'That is all of them. Thank you. The last one was about me, I think. I would like to sit down.'],
  // --- In the harbour ---
  go1: ['ilse', "Harbour's open. Take what you can carry. Come back with both arms."],
  go2: ['bo', 'Bring me something shiny. Or broken. Broken and shiny is the dream.'],
  go3: ['quill', 'The rain is still where we left it. Good hunting.'],
  rift1: ['ilse', 'Rift open near you. Three seeds hold it. Break them and it closes.'],
  rift2: ['bo', 'Hole in the air! Somebody close the hole in the air!'],
  beacon1: ['ilse', 'An old beacon is fading. Go and stand with it a while.'],
  beacon2: ['quill', 'Beacons wake faster in company. So do I.'],
  star1: ['bo', "There's a crate up there that never finished falling. Shoot the locks. Then stand somewhere else."],
  star2: ['ilse', 'Salvage, hanging over your head. Four locks. You know what to do.'],
  hunt1: ['ilse', 'A named one. They only name the ones that come back.'],
  hunt2: ['bo', "That one has a name. I don't even have a last name."],
  done1: ['ilse', "Clean work. Don't let it go to your head."],
  done2: ['bo', "And that's how it's done. I assume. I'm in a workshop."],
  done3: ['quill', 'I have written that down. It was very quick, so I used a short sentence.'],
  done4: ['ilse', 'Good. That is a compliment. Enjoy it.'],
  back1: ['ilse', 'Breathe. Time owed you that one. It will not always.'],
  back2: ['bo', "You were gone for a second there. Please don't do that. I'd have to sort your things."],
  rare1: ['bo', 'Oh, that is a nice one. Bring it home. I want to hold it.'],
  rare2: ['bo', "Nobody move. Is that what I think it is? Don't scratch it!"],
  cache1: ['bo', "Somebody hid that two hundred years ago. Finders, keepers. That's the law. Probably."],
  // --- Tether Station ---
  s_ilse1: ['ilse', "So you're real. Good. Tether Station is a dock, a kettle, and three people too stubborn to leave. You make four."],
  s_ilse2: ['ilse', 'One beacon burns. The harbour slept better for it, and so did I. The bell tower is next.'],
  s_ilse3: ['ilse', 'Hunters that speak. My mother told me stories like that. She was not a storyteller. Go up to the Crown.'],
  s_ilse4: ['ilse', 'They are all looking at the harbour. I have never seen them agree on anything. Go now, while I still have a map.'],
  s_ilse5: ['ilse', 'They stopped the hour on purpose. So something was coming after it. Rest. Then help me find out what.'],
  s_ilse6: ['ilse', "Danger goes as deep as you do. I'll mark the next level. You decide when to stop."],
  s_bo1: ['bo', "You're shorter than you sound on the radio. You didn't say anything on the radio. That's how short you sound."],
  s_bo2: ['bo', 'Let me see that. Who did this? Did you clean this with a rock? Give it here.'],
  s_bo3: ['bo', 'A gun is like a kettle. Treat it right and it sings. Point it at your friends and they stop coming over.'],
  s_bo4: ['bo', "I tested the armour myself. It works. I'm not going to talk about how I tested it."],
  s_quill1: ['quill', 'Welcome. I am Quill. I collect stories. I was there when the ring broke, and I cannot remember it. It is very embarrassing for a machine.'],
  s_quill2: ['quill', 'This shelf is for moments. The glass keeps them from ending. Bring me more, and I will tell you what I can.'],
  s_quill3: ['quill', 'Do you know what I like about you? You never interrupt.'],
  s_quill4: ['quill', 'I held the lamp. She asked me to forget. I have been very good at it, until now.'],
};
// How long a line takes to say, before its voice is known.
export const secs = (id) => 0.9 + LINES[id][1].length * 0.062;
const S = (list) => list.reduce((a, id) => a + secs(id), 0);
// The missions, in order. level: the power they are made for; a stronger salvor meets stronger hunters.
export const MISSIONS = [
  { id: 'm1', name: 'Low Tide', map: 'tide', level: 10, start: [0, 111, 0], crate: [3.4, 103, -0.5], tale: 'The three beacons over the drowned harbour went dark in the same second. Go down and light one.', gifts: [{ least: 2, slot: 'gun' }, { least: 1 }, { least: 1 }], steps: [
    { do: 'go', at: { x: 0, z: 95, r: 8 }, r: 7, text: 'Walk down to the old beacon', lines: ['m1_hail', 'm1_bo'] },
    { do: 'go', at: { x: -56, z: 48, r: 26 }, r: 33, text: 'Go to the Sunken Market', lines: ['m1_wave', 'm1_dark'] },
    { do: 'fight', at: { x: -56, z: 48, r: 22 }, text: 'Break the hunters in the market', lines: ['m1_glass'], waves: [{ splinter: 3 }, { prism: 2, splinter: 2 }] },
    { do: 'break', at: { x: 6, z: 14, r: 20 }, text: 'Close the rift in the Stillwater', lines: ['m1_ember', 'm1_talk', 'm1_rift', 'm1_hole'], keep: 3, seeds: 3 },
    { do: 'hold', at: { x: 66, z: -30, r: 13 }, old: 1, secs: 34, text: 'Stand by the beacon until it shines', lines: ['m1_beacon'], keep: 4 },
    { do: 'chest', kind: 'story', wait: 1, text: 'Open the crate', lines: ['m1_lit', 'm1_spoke'] } ] },
  { id: 'm2', name: 'The Bell That Never Landed', map: 'tide', level: 14, start: [38, 80, -0.88], tale: 'A tower that has been falling for two hundred years fell a little further last night. Find out who is pulling.', gifts: [{ least: 2 }, { least: 2 }, { least: 1 }], steps: [
    { do: 'fight', at: { x: 66, z: 58, r: 19 }, text: 'Break the hunters in the Rain Garden', lines: ['m2_hand', 'm2_stop', 'm2_allowed'], waves: [{ prism: 2, lancer: 1 }, { warden: 1, splinter: 3 }, { prism: 3, lancer: 1 }] },
    { do: 'go', at: { x: 78, z: -20, r: 24 }, r: 27, text: 'Go to the Leaning Bell', lines: ['m2_rain'] },
    { do: 'break', at: { x: 78, z: -24, r: 20 }, text: 'Break the four seals that pull the tower down', lines: ['m2_seals', 'm2_shoot'], keep: 4, seals: 4, kinds: ['prism', 'splinter', 'lancer', 'splinter'] },
    { do: 'hunt', at: { x: 72, z: -30, r: 20 }, kind: 'lancer', name: 'Vael, the First Listener', hp: 12, big: 1.75, wake: 30, fury: 1, note: 'Watch the thin line, then move', note2: 'It is angry now. Two shots, one after the other', text: 'Break Vael, the First Listener', says: ['m2_vael', 'm2_talks'], adds: { prism: 2, splinter: 1 } },
    { do: 'chest', kind: 'story', wait: 1, text: 'Open the crate', lines: ['m2_dies', 'm2_write', 'm2_had'] } ] },
  { id: 'm3', name: 'The Song on the Crown', map: 'crown', level: 16, tale: 'Something on top of the ring sings, and every hunter listens. Go up and make it stop.', says: { start: ['m3_sing', 'm3_shells'], 1: ['m3_steps'], 2: ['m3_hall'], 3: ['m3_gate'], 4: ['m3_glazier', 'm3_heart'], won: ['m3_won', 'm3_turn'] } },
  { id: 'm4', name: 'What the Tide Held', map: 'tide', level: 20, start: [-64, 16, 0.27], tale: 'They all turned to face the harbour. Bo got the Slipway beacon burning. One is still dark, and something is coming down the wave.', gifts: [{ least: 3 }, { least: 2 }, { least: 2 }], steps: [
    { do: 'fight', at: { x: -78, z: -34, r: 20 }, text: 'Clear the way at the Locks', lines: ['m4_go', 'm4_locks'], waves: [{ warden: 1, splinter: 3 }, { lancer: 2, prism: 2 }, { warden: 2, prism: 2 }] },
    { do: 'hold', at: { x: 6, z: -66, r: 13 }, old: 1, secs: 40, text: 'Light the last beacon', lines: ['m4_three', 'm4_hold'], keep: 5 },
    { do: 'manifold', at: { x: 2, z: -84, r: 24 }, text: 'Break what came down the wave', says: ['m4_what', 'm4_one'], halves: 'm4_two', twins: 'm4_twins' },
    { do: 'talk', secs: S(['m4_voice', 'm4_stone']) * 0.8, text: 'Listen', lines: ['m4_voice', 'm4_stone', 'm4_lamp'] },
    { do: 'chest', kind: 'story', wait: 1, text: 'Open the crate' } ] },
];
// Which beacon burns after which mission. Bo sees to the one at the Slipway.
export const BEACONS = { m1: [66, -30], m2: [0, 94], m4: [6, -66] };
export const mission = (id) => MISSIONS.find((m) => m.id === id);
// Which lines go with what happens in the open harbour. One is picked, never the same twice in a row.
export const BARKS = { roam: ['go1', 'go2', 'go3'], rift: ['rift1', 'rift2'], beacon: ['beacon1', 'beacon2'], star: ['star1', 'star2'], hunt: ['hunt1', 'hunt2'], done: ['done1', 'done2', 'done3', 'done4'], back: ['back1', 'back2'], rare: ['rare1'], singular: ['rare2'], cache: ['cache1'] };
// What the three at Tether say, by how many missions are done.
export const GREET = { ilse: [['s_ilse1'], ['s_ilse2'], ['s_ilse3'], ['s_ilse4'], ['s_ilse5', 's_ilse6']], bo: [['s_bo1'], ['s_bo1', 's_bo2'], ['s_bo2', 's_bo3'], ['s_bo3', 's_bo4'], ['s_bo4', 's_bo2', 's_bo3']], quill: [['s_quill1'], ['s_quill1', 's_quill2'], ['s_quill2', 's_quill3'], ['s_quill3', 's_quill2'], ['s_quill4', 's_quill3']] };
