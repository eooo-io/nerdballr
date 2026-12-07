import test from 'node:test';
import assert from 'node:assert/strict';
import { players, decision } from '../../src/features/film/replay.ts';
import { projectFromQuarterback } from '../../src/features/film/endZoneProjection.ts';

test('all authored decision frames retain depth order and QB-relative lateral sides', () => {
  for (const late of [false, true]) {
    for (const reaction of ['Drive', 'Sink']) {
      const frame = players(decision(late), reaction);
      const project = p => projectFromQuarterback(p, frame.QB);
      const origin = project(frame.QB);
      for (const a of Object.values(frame)) {
        assert.equal(Math.sign(project(a).x - origin.x), Math.sign(a.y - frame.QB.y));
        for (const b of Object.values(frame)) {
          if (a.x > b.x) {
            assert.ok(project(a).y < project(b).y);
            assert.ok(project(a).scale < project(b).scale);
          }
        }
      }
    }
  }
});
