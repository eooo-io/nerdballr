import test from 'node:test';
import assert from 'node:assert/strict';
import {
  targets,
  flight,
  assess,
  frame,
} from '../../src/features/film/release/timing.ts';

for (const target of Object.keys(targets)) {
  const { receiverAt, defenderAt } = targets[target];
  test(
    target +
      ' has a receiver-ready inclusive, defender-arrival exclusive window',
    () => {
      assert.equal(assess(target, receiverAt - flight - 1), 'Early');
      assert.equal(assess(target, receiverAt - flight), 'On time');
      assert.equal(assess(target, defenderAt - flight - 1), 'On time');
      assert.equal(assess(target, defenderAt - flight), 'Late');
    },
  );
  test(target + ' ball and routes reproduce on seek', () => {
    const release = receiverAt - flight;
    const before = frame(target, release - 1, release);
    assert.deepEqual(before.ball, before.positions.QB);
    const mid = frame(target, release + flight / 2, release);
    const arrived = frame(target, receiverAt, release);
    assert.deepEqual(arrived.ball, arrived.window);
    assert.deepEqual(arrived.positions[target], arrived.window);
    assert.notDeepEqual(mid.ball, mid.window);
    assert.deepEqual(frame(target, release + flight / 2, release), mid);
  });
}
