import test from 'node:test';
import assert from 'node:assert/strict';
import { liftHallView, liftPose, liftSize } from '../scene-lab/src/turbolift/turbolift.mjs';

test('the hallway turn has room on both sides and keeps the door in frame', () => {
  const { corridorWidth, corridorZ, doorHeight, doorHalfWidth } = liftSize;
  const distance = liftHallView.z - corridorZ;
  assert.ok(corridorWidth < 3 * (2 * doorHalfWidth), 'narrower than three doorways');
  assert.ok(distance > 2 * doorHalfWidth);
  assert.ok(corridorWidth - distance > 2 * doorHalfWidth);
  const halfFrame = distance * Math.tan(liftHallView.fov * Math.PI / 360);
  assert.ok(halfFrame > liftHallView.y && halfFrame + liftHallView.y > doorHeight);
  assert.ok(halfFrame * (390 / 844) > doorHalfWidth, 'phone portrait width');
});

test('the exit starts at the cabin view and ends facing the closed deck 36 doors', () => {
  const cabin = liftPose('entry', 1);
  assert.equal(cabin.deck, 11);
  assert.deepEqual(liftPose('exit', 0), { ...cabin, deck: 36 });
  assert.deepEqual(liftPose('exit', 1), {
    deck: 36, doors: 0, inside: 0, offset: 0,
    yaw: 2 * Math.PI, cabinView: 0, cabinLens: 0
  });
});

test('the camera walks out, turns in place with doors open, then watches them close', () => {
  const phases = new Set();
  let previous = liftPose('exit', 0);
  for (let i = 1; i <= 1000; i++) {
    const pose = liftPose('exit', i / 1000);
    assert.ok(pose.inside <= previous.inside);
    assert.ok(pose.yaw >= previous.yaw);
    if (pose.inside < previous.inside) {
      phases.add('walk');
      assert.equal(pose.yaw, Math.PI);
      if (pose.inside <= .75) assert.equal(pose.doors, 1);
    }
    if (pose.yaw > previous.yaw) {
      phases.add('turn');
      assert.equal(pose.inside, 0);
      assert.equal(pose.offset, 0);
      assert.equal(pose.cabinView, 0);
      assert.equal(pose.cabinLens, 0);
      assert.equal(pose.doors, 1);
    }
    if (pose.doors < previous.doors) {
      phases.add('close');
      assert.equal(pose.yaw, 2 * Math.PI);
      assert.equal(pose.cabinLens, 0);
    }
    previous = pose;
  }
  assert.deepEqual([...phases], ['walk', 'turn', 'close']);
});
