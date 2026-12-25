import test from 'node:test'; import assert from 'node:assert/strict';
const said = []; globalThis.dispatchEvent = (e) => { said.push(e.type); return true; };
const PAD = { connected: true, id: 'pad', mapping: 'standard', index: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ value: 0 })) }; Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => [PAD] }, configurable: true });
const { poll, pad } = await import('../src/pad.js'); const presses = () => said.splice(0).filter((t) => t === 'padpress').length;

// A browser has no event for a button on a controller. Whatever waits for the first press, like the sound, has to hear of it from here.
test('a press on a controller is told to the rest of the game, once', () => { poll(); assert.equal(presses(), 0); PAD.buttons[0].value = 1; poll(); assert.equal(presses(), 1); poll(); poll(); assert.equal(presses(), 0, 'held is not pressed again'); PAD.buttons[0].value = 0; poll(); PAD.buttons[7].value = 1; poll(); assert.equal(presses(), 1); PAD.buttons[7].value = 0; poll(); });
test('a short press between two pictures still counts, once', () => { PAD.buttons[2].value = 1; poll(true); assert.equal(pad.hit[2], 0); PAD.buttons[2].value = 0; poll(true); poll(); assert.equal(pad.hit[2], 1); poll(); assert.equal(pad.hit[2], 0); assert.equal(presses(), 1); });
