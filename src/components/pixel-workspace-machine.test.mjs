import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWorkspaceMachine } from './pixel-workspace-machine.ts';

function setup() {
  let now = 0, id = 0, frame, zooms = 0, random = 0;
  const timers = new Map();
  const machine = createWorkspaceMachine({
    render: value => { frame = value; }, zoom: () => zooms++, random: () => random,
    clock: {
      now: () => now,
      set: (callback, delay) => { timers.set(++id, { callback, at: now + delay }); return id; },
      clear: key => timers.delete(key),
    },
  });
  function advance(ms) {
    const end = now + ms;
    while (timers.size) {
      const [key, timer] = [...timers.entries()].sort((a, b) => a[1].at - b[1].at)[0];
      if (timer.at > end) break;
      now = timer.at; timers.delete(key); timer.callback();
    }
    now = end;
  }
  machine.setActive(true);
  return { machine, advance, timers, get frame() { return frame; }, get zooms() { return zooms; }, random: value => { random = value; } };
}

test('all four idle actions return to typing, with the cup back on the desk', () => {
  for (const [index, action] of ['look', 'stretch', 'think', 'matcha'].entries()) {
    const s = setup(); s.random((index + 0.1) / 4); s.advance(15000);
    assert.equal(s.frame.activity, action);
    s.advance(5000);
    assert.equal(s.frame.activity, 'typing'); assert.equal(s.frame.cup, 'desk');
    assert.equal(s.timers.size, 1); s.machine.dispose();
  }
});
test('idle delay spans 15–45 seconds and the previous action cannot repeat', () => {
  const s = setup(); s.random(0.999999); s.advance(15000); s.advance(3950);
  assert.equal(s.frame.activity, 'typing');
  s.advance(44000); assert.equal(s.frame.activity, 'typing');
  s.advance(1000); assert.equal(s.frame.activity, 'think'); s.machine.dispose();
});
test('theme change waits for sip, then toggles the lamp at hand contact', () => {
  const s = setup(); s.random(0.9); s.advance(15000); s.advance(1150);
  assert.equal(s.frame.cup, 'sip'); s.machine.setTheme(true);
  assert.equal(s.frame.activity, 'matcha'); assert.equal(s.frame.lamp, false);
  s.advance(2800); assert.equal(s.frame.activity, 'lamp'); assert.equal(s.frame.lamp, false);
  s.advance(500); assert.equal(s.frame.lamp, true);
  s.advance(750); assert.equal(s.frame.activity, 'typing'); s.machine.dispose();
});
test('rapid theme changes settle to the latest theme', () => {
  const s = setup(); s.machine.setTheme(true); s.advance(500); assert.equal(s.frame.lamp, true);
  s.machine.setTheme(false); s.advance(2000);
  assert.equal(s.frame.lamp, false); assert.equal(s.frame.activity, 'typing'); s.machine.dispose();
});
test('navigation preempts every gesture and lamp action without stale timers', () => {
  for (const choice of [0, 0.3, 0.6, 0.9]) {
    const s = setup(); s.random(choice); s.advance(15000); s.machine.setTheme(true);
    s.machine.navigate(); s.machine.navigate(); s.advance(740);
    assert.equal(s.frame.activity, 'zoom'); assert.equal(s.zooms, 1); assert.equal(s.timers.size, 0);
    s.advance(60000); assert.equal(s.zooms, 1); s.machine.dispose();
  }
  const s = setup(); s.machine.setTheme(true); s.machine.navigate(); s.advance(740); assert.equal(s.zooms, 1); s.machine.dispose();
});
test('hidden scenes pause in place, resume, and dispose clears all work', () => {
  const s = setup(); s.random(0.9); s.advance(15550); const pose = s.frame.pose;
  s.machine.setActive(false); s.advance(60000); assert.equal(s.frame.pose, pose); assert.equal(s.timers.size, 0);
  s.machine.setActive(true); s.advance(3400); assert.equal(s.frame.activity, 'typing');
  s.machine.dispose(); assert.equal(s.timers.size, 0);
});
test('reduced motion cancels gestures, syncs lighting and skips the turn', () => {
  const s = setup(); s.advance(15000); s.machine.setReducedMotion(true); s.machine.setTheme(true);
  assert.equal(s.frame.activity, 'typing'); assert.equal(s.frame.lamp, true); assert.equal(s.timers.size, 0);
  s.machine.navigate(); assert.equal(s.zooms, 1); s.machine.dispose();
});
