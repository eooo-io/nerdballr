import test from 'node:test';
import assert from 'node:assert/strict';
import {
  frameAt,
  firstDifference,
  lastFrame,
  assessMark,
  pairedPlays,
} from '../../src/features/film/mesh/scenario.ts';
const [run, boot] = pairedPlays(false);

test('both clips share the formation, line action and mesh through the frame before the cue', () => {
  for (let i = 0; i < firstDifference; i++)
    assert.deepEqual(frameAt(run, i), frameAt(boot, i));
  assert.equal(frameAt(run, firstDifference - 1).ball, null);
  assert.notDeepEqual(
    frameAt(run, firstDifference),
    frameAt(boot, firstDifference),
  );
});

test('after the exchange the boot QB keeps and the zone back carries', () => {
  for (let i = firstDifference; i <= lastFrame; i++) {
    const zone = frameAt(run, i);
    const fake = frameAt(boot, i);
    assert.deepEqual(zone.rb, fake.rb);
    assert.equal(zone.lineShift, fake.lineShift);
    assert.deepEqual(zone.ball, { x: zone.rb.x + 8, y: zone.rb.y + 7 });
    assert.deepEqual(fake.ball, { x: fake.qb.x + 8, y: fake.qb.y + 7 });
  }
});

test('feedback distinguishes early, exact and late marks; retry reverses clips', () => {
  assert.match(assessMark(0), /still match/);
  assert.match(assessMark(firstDifference), /marked the first/);
  assert.match(assessMark(lastFrame), /after/);
  assert.deepEqual(pairedPlays(true), [boot, run]);
});
