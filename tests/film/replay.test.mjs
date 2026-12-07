import test from 'node:test';
import assert from 'node:assert/strict';
import {
  players,
  ball,
  choices,
  read,
  decision,
} from '../../src/features/film/replay.ts';

test('only the flat corner changes across replays', () => {
  assert.deepEqual(players(0, 'Drive'), players(0, 'Sink'));
  for (const t of [700, 1400, 2400, 2900, 3200]) {
    const { CB: drive, ...first } = players(t, 'Drive');
    const { CB: sink, ...second } = players(t, 'Sink');
    assert.deepEqual(first, second);
    if (t > 700) assert.notDeepEqual(drive, sink);
  }
});
test('ball follows the authored read and stays with the QB on a hold', () => {
  for (const [reaction, late, choice, receiver] of [
    ['Drive', false, 1, 'C'],
    ['Drive', true, 2, 'QB'],
    ['Sink', false, 0, 'H'],
    ['Sink', true, 0, 'H'],
  ]) {
    const release = decision(late);
    assert.equal(read(reaction, late).pick, choices[choice]);
    assert.deepEqual(
      ball(release, reaction, late),
      players(release, reaction).QB,
    );
    assert.deepEqual(
      ball(release + 500, reaction, late),
      players(release + 500, reaction)[receiver],
    );
  }
});
