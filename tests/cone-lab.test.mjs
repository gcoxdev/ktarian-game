import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { embedSources } from '../scripts/embed.mjs';
import {
  coneEntryPose, bendWeight, insertionEnd, spineSegments, updateSpine, spineOffset, wallFlowOffset,
  flaredRadius, bowOnEntry
} from '../scene-lab/src/cones/cone-motion.mjs';
import { sampleLabMotion, labDuration, labPhases } from '../scene-lab/src/cones/cone-lab.mjs';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');

test('the game includes the current profiles and all local modules', () => {
  assert.ok(embedSources(html) === html, 'Run node scripts/embed.mjs after changing profiles or modules');
  const game = html.match(/<script type="module">([\s\S]+?)<\/script>/)[1];
  assert.ok(!/\b(?:fetch|import)\s*\(|^\s*import\s/m.test(game));
  assert.ok(!/<script[^>]*\bsrc=/i.test(html));
  const styles = [...html.matchAll(/<style>([\s\S]+?)<\/style>/g)].map(match => match[1]).join('\n');
  assert.ok(!/@import\b|url\(["']?(?!data:)\w/i.test(styles));
  assert.ok(html.includes('var THREE='));
});

test('bend eases from idle through full extension and returns to idle', () => {
  const weight = t => bendWeight(t, 2, 1, 4);
  assert.deepEqual([-1, 0, 1, 2, 2.5, 3, 5, 7, 8].map(weight), [0, 0, .5, 1, 1, 1, .5, 0, 0]);
});

test('a hit lights and closes the mouth before retreat, then fades fully', () => {
  assert.deepEqual(coneEntryPose(0), {
    insertion: 0, retreat: 0, closeProgress: 0, diameterClose: 0, pulse: .18
  });
  assert.deepEqual(coneEntryPose(insertionEnd), {
    insertion: 1, retreat: 0, closeProgress: 1, diameterClose: .86, pulse: 1
  });
  const end = coneEntryPose(1);
  assert.equal(end.retreat, 1);
  assert.equal(end.pulse, 0);
});

test('the flared swallow keeps a wide lip and carries the swell down with the disc', () => {
  const pose = t => coneEntryPose(t, 'flared');
  assert.equal(pose(0).discV, 1);
  assert.equal(pose(0).swell, 0);
  assert.ok(Math.abs(flaredRadius(1)-1) < 1e-8);
  const upright = pose(insertionEnd);
  assert.equal(upright.closeProgress, 1);
  assert.equal(upright.diameterClose, 0);
  assert.equal(upright.pulse, 1);
  assert.equal(upright.swell, 1);
  assert.ok(upright.discV > .35 && upright.discV < .45);
  assert.ok(flaredRadius(upright.discV) + .25 > flaredRadius(.7));
  for(let i=1; i<=100; i++) {
    const a = pose((i-1)/100), b = pose(i/100);
    assert.ok(b.discV <= a.discV && b.discV > 0);
    assert.equal(b.retreat, coneEntryPose(i/100).retreat);
  }
  assert.equal(pose(1).pulse, 0);
  assert.equal(pose(1).retreat, 1);
});

test('the swallow bow preserves the entry point and foot and can be scrubbed backwards', () => {
  const contact = new Float32Array(2*(spineSegments+1));
  updateSpine(contact, 2.2, 3, 8);
  const knots = contact.slice();
  bowOnEntry(knots, contact, .5, 1);
  const bent = knots.slice();
  assert.ok(knots[spineSegments] < contact[spineSegments]-.5);
  for (const v of [0,1]) {
    assert.deepEqual(spineOffset(knots,v,{}),spineOffset(contact,v,{}));
  }
  bowOnEntry(knots, contact, .93, 1);
  bowOnEntry(knots, contact, .5, 1);
  assert.deepEqual(knots,bent);
  bowOnEntry(knots, contact, 0, 1);
  assert.deepEqual(knots,contact);
});

test('lab phases are repeatable when seeking backwards from a closed pose', () => {
  const idle = sampleLabMotion(2);
  assert.equal(idle.entry, null);
  assert.equal(idle.approach, 0);
  assert.ok(sampleLabMotion(9.1).approach > 0 && sampleLabMotion(9.1).approach < 1);
  assert.equal(sampleLabMotion(9.4).approach, 1);
  assert.equal(idle.bend, 0);
  for (const [phase, start] of labPhases) assert.equal(sampleLabMotion(start).phase, phase);
  assert.equal(sampleLabMotion(5).bend, 1);
  assert.equal(sampleLabMotion(labDuration).entry, 1);
  assert.deepEqual(sampleLabMotion(2), idle);
  assert.deepEqual(sampleLabMotion(-1), sampleLabMotion(0));
  assert.deepEqual(sampleLabMotion(labDuration + 1), sampleLabMotion(labDuration));
});

test('the moving centerline anchors the foot and reaches the visible mouth', () => {
  const knots = new Float32Array(2 * (spineSegments + 1));
  for (const t of [0, 2.5, 8.3, 107]) {
    updateSpine(knots, t, 47, 10);
    assert.equal(Math.hypot(knots[0], knots[1]), 0);
    for (let i = 0; i <= spineSegments; i++) {
      const { x, z } = spineOffset(knots, i / spineSegments, {});
      assert.ok(Math.abs(x - knots[2*i]) < 1e-7);
      assert.ok(Math.abs(z - knots[2*i+1]) < 1e-7);
    }
  }
  const last = knots.slice();
  updateSpine(knots, 2, 47, 0);
  assert.ok(knots.every(n => n === 0));
  updateSpine(knots, 107, 47, 10);
  assert.deepEqual(knots, last);
});

test('a flexing cone supports several bends along the shaft at once', () => {
  const knots = new Float32Array(2 * (spineSegments + 1));
  let bends = 0;
  for (let t = 0; t < 5; t += .1) {
    updateSpine(knots, t, 1, 10);
    let turns = 0;
    for (let i = 2; i < knots.length - 2; i += 2) {
      if ((knots[i]-knots[i-2]) * (knots[i+2]-knots[i]) < 0) turns++;
    }
    bends = Math.max(bends, turns);
  }
  assert.ok(bends >= 3);
});

test('flow turns back smoothly and runs inward through closure and retraction', () => {
  assert.ok(wallFlowOffset(1, 0) > wallFlowOffset(0, 0));
  assert.ok(wallFlowOffset(3, 0) < wallFlowOffset(2, 0));
  for (let start = 0; start < 10; start += .5) {
    const offset = entry => wallFlowOffset(start + .78 * entry, entry);
    assert.ok(offset(0) - offset(insertionEnd) > .8);
    assert.ok(offset(insertionEnd) - offset(1) > 1);
  }
});
