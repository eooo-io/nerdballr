import test from 'node:test';
import assert from 'node:assert/strict';
import { evidenceFeedback } from '../../src/features/film/defenderEvidence.ts';

test('the flat corner keys both on-time reads and the late sink', () => {
  for (const [reaction, late] of [['Drive', false], ['Sink', false], ['Sink', true]]) {
    assert.match(evidenceFeedback('CB', reaction, late), /matches/);
    assert.match(evidenceFeedback('S', reaction, late), /flat corner/);
  }
});

test('a late drive credits the first key and identifies the closing safety', () => {
  assert.match(evidenceFeedback('CB', 'Drive', true), /first key.*deep safety/);
  assert.match(evidenceFeedback('S', 'Drive', true), /matches the closing defender/);
});
