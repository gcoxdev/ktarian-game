// A new destination excludes the visible shape and, when possible, the
// previous one. This also handles custom sets with just one or two types.
export function nextConeType(count, current, previous, random = Math.random) {
  const candidates = [];
  for (let i=0; i<count; i++) {
    if (i !== current && (count < 3 || i !== previous)) candidates.push(i);
  }
  return candidates.length ? candidates[Math.floor(random() * candidates.length)] : current;
}

// Gameplay and the editor both interpolate between two sets of vertices.
// Only gameplay supplies a replacement when an endpoint is fully hidden.
export function bindConeMorph(a, b, replace = null) {
  const mix = (x, y, t) => x + (y - x) * t;
  const attrs = ['position', 'normal', 'centerPosition', 'bentPosition',
    'bentNormal', 'bentCenterPosition', 'finish'];
  for (const [i, geometry] of a.walls.entries()) {
    const target = b.walls[i];
    if (a !== b) target.computeBoundingSphere();
    for (const key of attrs) {
      const name = 'to' + key[0].toUpperCase() + key.slice(1);
      geometry.setAttribute(name, target.getAttribute(key));
      if (a !== b) target.deleteAttribute(key);
    }
    geometry.computeBoundingSphere();
    if (a !== b) geometry.boundingSphere.union(target.boundingSphere);
  }
  if (a === b) return () => {};
  function endpoint(data) {
    return {
      tubePoint:data.tubePoint, bentTubePoint:data.bentTubePoint,
      tubeRadius:data.tubeRadius, closedY:data.closedY,
      angle:data.bendAngle, radius:data.mouthRadius, mouthY:data.closedMouthY,
      mouth:data.mouthPosition.clone(), bends:data.topBendEnabled
    };
  }
  const ends = [endpoint(a), endpoint(b)];
  let weight = 0, visibleEnd = 0;
  function curve(key) {
    return v => {
      const from = ends[0][key], to = ends[1][key];
      if (weight === 0) return from(v);
      if (weight === 1) return to(v);
      const p = from(v), q = to(v);
      p.x = mix(p.x, q.x, weight);
      p.y = mix(p.y, q.y, weight);
      p.z = mix(p.z, q.z, weight);
      return p;
    };
  }
  function scalar(key) {
    return (v, y) => mix(ends[0][key](v, y), ends[1][key](v, y), weight);
  }
  a.tubePoint = curve('tubePoint');
  a.bentTubePoint = curve('bentTubePoint');
  a.tubeRadius = scalar('tubeRadius');
  a.closedY = scalar('closedY');
  a.topBendEnabled ||= b.topBendEnabled;
  function swap(index, data) {
    ends[index] = endpoint(data);
    for (const [i, wall] of a.walls.entries()) {
      const source = data.walls[i];
      source.computeBoundingSphere();
      wall.boundingSphere.union(source.boundingSphere);
      for (const key of attrs) {
        const name = index ? 'to' + key[0].toUpperCase() + key.slice(1) : key;
        const dest = wall.getAttribute(name);
        dest.array.set(source.getAttribute(key).array);
        dest.needsUpdate = true;
      }
    }
    a.topBendEnabled = ends[0].bends || ends[1].bends;
  }
  return value => {
    if (value === weight) return;
    const change = replace && (value === 0 || value === 1) && value !== visibleEnd;
    if (change) {
      visibleEnd = value;
      swap(1-value, replace(1-value));
    }
    const [start, end] = ends;
    weight = value;
    a.uniforms.morph.value = weight;
    a.bendAngle = mix(start.angle, end.angle, weight);
    a.mouthRadius = mix(start.radius, end.radius, weight);
    a.spawnDiameterScale = .435 / a.mouthRadius;
    a.closedMouthY = mix(start.mouthY, end.mouthY, weight);
    a.mouthPosition.lerpVectors(start.mouth, end.mouth, weight);
    return change;
  };
}

// An intermediate lip can be elliptical. Sample its two basis vectors from
// the same vertices and weights as the shader, including the straightening
// during emergence. The first row of the throat is the outer lip.
export function createRimSampler(THREE, data, segments) {
  const attrs = data.walls[1].attributes;
  const vector = () => new THREE.Vector3();
  const x = vector(), y = vector(), normal = vector();
  const forward = vector().set(0, 0, 1);
  function axis(index, upright) {
    const read = name => vector().fromBufferAttribute(attrs[name], index);
    const base = read('position').sub(read('centerPosition'));
    const bent = read('bentPosition').sub(read('bentCenterPosition'));
    const target = read('toPosition').sub(read('toCenterPosition'));
    const targetBent = read('toBentPosition').sub(read('toBentCenterPosition'));
    const tmp = vector();
    return (out, bend, morph, straighten) => {
      const radius = data.mouthRadius;
      const endRadius = attrs.finish.getZ(index) * (1-morph) + attrs.toFinish.getZ(index) * morph;
      out.lerpVectors(base, bent, bend).lerp(tmp.lerpVectors(target, targetBent, bend), morph);
      out.multiplyScalar((1 + data.currentApertureExpansion) * (1 - straighten));
      out.addScaledVector(upright, radius * straighten + (endRadius - radius) * data.currentClosing);
    };
  }
  const sampleX = axis(0, vector().set(1, 0, 0));
  const sampleY = axis(segments / 4, vector().set(0, 0, -1));
  return {
    normal,
    update(straighten) {
      const bend = data.bendAngle ? data.currentTopBend / data.bendAngle : 0;
      const morph = data.uniforms.morph.value;
      sampleX(x, bend, morph, straighten);
      sampleY(y, bend, morph, straighten);
      normal.crossVectors(x, y).normalize();
      data.mouth.quaternion.setFromUnitVectors(forward, normal);
    },
    score(point) {
      const xx = x.dot(x), xy = x.dot(y), yy = y.dot(y);
      const d = xx*yy - xy*xy;
      if (d <= 1e-12) return Infinity;
      const u = point.dot(x), v = point.dot(y);
      return Math.hypot(u*yy - v*xy, v*xx - u*xy) / d;
    }
  };
}

function easeConeTransition(value) {
  const x = Math.max(0, Math.min(1, value));
  return x*x*(3 - 2*x);
}

// Stagger shape changes by cone. Leave time at both endpoints.
export function coneMorphWeight(age, seed = 0) {
  const rate = 1 + .18 * Math.sin(2.2 * seed);
  const elapsed = Math.max(0, age - 2.12 - .15 * seed);
  const phase = (elapsed * rate) % 8.4;
  return easeConeTransition(phase / 2.55) * (1 - easeConeTransition((phase - 4) / 2.6));
}

// A half cosine takes three minutes in each direction, easing through
// violet and blue without a sudden reversal or a change at level boundaries.
const shadeTravelSeconds = 180;
export function coneSceneShade(time) {
  return .5 - .5 * Math.cos(Math.PI * time / shadeTravelSeconds);
}
