import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { bindConeMorph, coneMorphWeight, coneSceneShade, createRimSampler, nextConeType } from '../scene-lab/src/cones/cone-morph.mjs';
import { coneSpawnDuration } from '../scene-lab/src/cones/cone-motion.mjs';
import { buildConeWalls, coneSegments } from '../scene-lab/src/cones/cone-wall.mjs';

// Exercise the same vector math as the offline HTML without a WebGL context.
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const script = html.match(/<!-- BEGIN embedded Three.js -->\s*<script>([\s\S]+?)<\/script>/)[1];
const T = runInNewContext(script + '\nTHREE');
const vector = (...args) => new T.Vector3(...args);

test('cone walls share fixed topology but keep shape buffers independent and match Three.js normals', () => {
  const profile = {
    curvePoint: v => ({x:0, y:2.5*v, z:0, dx:0, dy:1, dz:0}),
    bentCurvePoint: v => ({x:v*v, y:2.5*v, z:0, dx:2*v, dy:2.5, dz:0}),
    orientationAt: (_,p) => new T.Quaternion().setFromUnitVectors(
      vector(0,0,1), vector(p.dx,p.dy,p.dz).normalize()),
    radiusAt: v => .12 + .88*v**3, closedRadiusAt: v => .07 + v*.2,
    closedYAt: (_,y) => y, mouthRadius:1, wallThickness:.02, segment2End:.7
  };
  const walls = buildConeWalls(T, profile);
  const other = buildConeWalls(T, profile);
  for (const [i, wall] of walls.entries()) {
    assert.equal(wall.index.array, other[i].index.array);
    assert.equal(wall.attributes.uv.array, other[i].attributes.uv.array);
    assert.notEqual(wall.attributes.position.array, other[i].attributes.position.array);
    for (const [position,normal] of [['position','normal'], ['bentPosition','bentNormal']]) {
      const reference = new T.BufferGeometry();
      reference.setIndex(wall.index);
      reference.setAttribute('position', wall.attributes[position]);
      reference.computeVertexNormals();
      assert.ok(wall.attributes[normal].array.every((v,k) => v === reference.attributes.normal.array[k]));
    }
  }
  const [outside, throat] = walls;
  const stride = coneSegments + 1;
  for (const name of ['position','bentPosition','finish']) {
    const a = outside.attributes[name], b = throat.attributes[name];
    const n = stride * a.itemSize;
    assert.deepEqual(a.array.slice(-n), b.array.slice(0,n), 'lip joins at ' + name);
  }
  assert.ok(Math.abs(throat.attributes.finish.getX(stride) - .98) < 1e-6);
});

test('gameplay selects a new type without repeating the last two when possible', () => {
  assert.equal(nextConeType(1,0,null),0);
  assert.equal(nextConeType(2,0,1),1);
  assert.equal(nextConeType(3,0,1),2);
  const candidates = new Set();
  for (let i=0; i<80; i++) candidates.add(nextConeType(10,2,7,()=>i/80));
  assert.deepEqual([...candidates],[0,1,3,4,5,6,8,9]);
});

test('a cone can cycle through new profiles without changing the visible rim at either handoff', () => {
  const a=endpoint(1,0,0), b=endpoint(2,1,0);
  let calls=0;
  const blend=bindConeMorph(a,b,index=>{
    assert.equal(index,calls%2);
    calls++;
    return endpoint(2+calls,1+calls,0);
  });
  const buffers=['position','toPosition'].map(key=>a.walls[1].getAttribute(key));
  for (let i=0;i<6;i++) {
    const start=i%2, end=1-start;
    blend(start);
    blend(.5);
    assert.equal(a.mouthRadius,1.5+i);
    assert.equal(a.tubePoint(1).x,.5+i);
    assert.equal(calls,i);
    assert.ok(blend(end));
    blend(end);
    assert.equal(calls,i+1);
    assert.equal(a.mouthRadius,2+i);
    assert.equal(a.tubePoint(1).x,1+i);
    const rim=createRimSampler(T,a,4);
    rim.update(0);
    assert.equal(rim.score(vector(2+i,0,0)),1);
    assert.equal(a.walls[1].getAttribute('position'),buffers[0]);
    assert.equal(a.walls[1].getAttribute('toPosition'),buffers[1]);
  }
});

test('the shared shade takes three minutes each way and moves less than 1% per second', () => {
  assert.equal(coneSceneShade(0), 0);
  assert.equal(coneSceneShade(180), 1);
  assert.equal(coneSceneShade(360), 0);
  let last = coneSceneShade(0);
  for (let time = 1; time <= 360; time++) {
    const now = coneSceneShade(time);
    assert.ok(now >= 0 && now <= 1);
    assert.ok(time <= 180 ? now > last : now < last);
    assert.ok(Math.abs(now - last) < .01);
    last = now;
  }
});

test('the lab visits both profiles while gameplay staggers shape changes by seed', () => {
  assert.equal(coneMorphWeight(1.9), 0);
  assert.equal(coneMorphWeight(4.8), 1);
  assert.equal(coneMorphWeight(9.28), 0);
  assert.notEqual(coneMorphWeight(4, 0), coneMorphWeight(4, 3.5));
  for (const seed of [0, 1.2, 3.5, 9.99]) {
    let last = coneMorphWeight(coneSpawnDuration, seed);
    assert.equal(last, 0);
    for (let age = coneSpawnDuration; age < 30; age += .02) {
      const now = coneMorphWeight(age, seed);
      assert.ok(now >= 0 && now <= 1);
      assert.ok(Math.abs(now - last) < .03);
      last = now;
    }
  }
});

function endpoint(radius, offset, angle) {
  const wall = new T.BufferGeometry();
  const attr = (...values) => new T.Float32BufferAttribute(values, 3);
  const x = offset;
  wall.setAttribute('centerPosition', attr(x,0,0, x,0,0));
  wall.setAttribute('position', attr(x+radius,0,0, x,radius,0));
  wall.setAttribute('normal', attr(0,0,1, 0,0,1));
  for (const key of ['position','centerPosition','normal']) {
    wall.setAttribute('bent' + key[0].toUpperCase() + key.slice(1),
      wall.getAttribute(key).clone().applyMatrix4(new T.Matrix4().makeRotationX(angle)));
  }
  wall.setAttribute('finish', attr(radius,2,.1, radius,2,.1));
  return {
    walls:[wall, wall.clone()], uniforms:{morph:{value:0}}, bendAngle:angle,
    topBendEnabled:angle > 0, currentTopBend:0, currentClosing:0, currentApertureExpansion:0,
    mouthPosition:vector(x,0,0), mouthRadius:radius, closedMouthY:2, mouth:new T.Group(),
    tubePoint:v=>vector(x*v,0,0), bentTubePoint:v=>vector(x*v,0,0),
    tubeRadius:v=>radius*v, closedY:()=>2
  };
}

test('the blended lip, aim plane and disc path agree even with one fixed endpoint', () => {
  const a = endpoint(1, 0, 0), b = endpoint(2, 1, Math.PI/2);
  const set = bindConeMorph(a, b);
  const rim = createRimSampler(T, a, 4);
  for (const weight of [0, .5, 1, .25, 0]) {
    set(weight);
    a.currentTopBend = a.bendAngle;
    rim.update(0);
    assert.equal(a.uniforms.morph.value, weight);
    assert.equal(a.mouthPosition.x, weight);
    assert.equal(a.tubePoint(1).x, a.mouthPosition.x);
    assert.equal(a.tubeRadius(1), a.mouthRadius);
    const y = vector(0, 1-weight, 2*weight);
    assert.ok(Math.abs(y.dot(rim.normal)) < 1e-6);
    assert.ok(Math.abs(rim.score(y)-1) < 1e-6);
    assert.equal(rim.score(vector()), 0);
  }
});
