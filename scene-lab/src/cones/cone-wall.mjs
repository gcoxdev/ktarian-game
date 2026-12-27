import { flaredRadius } from './cone-motion.mjs';

// The topology is the same for every profile, even during a swallow.
// Share the read-only arrays, but give each mesh its own disposable attributes.
export const coneSegments = 64;
const coneRings = 80;
const coneCircle = Array.from({ length: coneSegments + 1 }, (_, i) => {
  const angle = i / coneSegments * Math.PI * 2;
  return [Math.cos(angle), Math.sin(angle)];
});

function coneGrid(inner) {
  const stride = coneSegments + 1;
  const rows = coneRings + (inner ? 2 : 1);
  const uv = new Float32Array(rows * stride * 2);
  const index = new Uint16Array((rows - 1) * coneSegments * 6);
  const heights = [];
  let n = 0;
  for (let j = 0; j < rows; j++) {
    // The throat turns over at the lip, then descends almost to the base.
    const t = Math.max(0, j - 1) / coneRings;
    const v = inner ? (1 - t) + .025 * t : j / coneRings;
    heights.push(v);
    for (let i = 0; i < stride; i++) {
      const a = j * stride + i, b = a + stride;
      uv[a * 2] = i / coneSegments;
      uv[a * 2 + 1] = v;
      if (i === coneSegments || j === rows - 1) continue;
      index[n++] = a; index[n++] = b; index[n++] = a + 1;
      index[n++] = b; index[n++] = b + 1; index[n++] = a + 1;
    }
  }
  return { heights, uv, index };
}

const coneGrids = [coneGrid(false), coneGrid(true)];

// Area-weighted normals for the contiguous, indexed XYZ buffers. Accumulate
// directly in the output to avoid reading and writing six vectors per face.
function wallNormals(position, index) {
  const normals = new Float32Array(position.length);
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 3, b = index[i + 1] * 3, c = index[i + 2] * 3;
    const ax = position[a] - position[b], cx = position[c] - position[b];
    const ay = position[a + 1] - position[b + 1], cy = position[c + 1] - position[b + 1];
    const az = position[a + 2] - position[b + 2], cz = position[c + 2] - position[b + 2];
    const x = cy * az - cz * ay, y = cz * ax - cx * az, z = cx * ay - cy * ax;
    normals[a] += x; normals[a + 1] += y; normals[a + 2] += z;
    normals[b] += x; normals[b + 1] += y; normals[b + 2] += z;
    normals[c] += x; normals[c + 1] += y; normals[c + 2] += z;
  }
  for (let i = 0; i < normals.length; i += 3) {
    const x = normals[i], y = normals[i + 1], z = normals[i + 2];
    const scale = 1 / (Math.sqrt(x*x + y*y + z*z) || 1);
    normals[i] *= scale; normals[i + 1] *= scale; normals[i + 2] *= scale;
  }
  return normals;
}

export function buildConeWalls(T, { curvePoint, bentCurvePoint, orientationAt, radiusAt,
  closedRadiusAt, closedYAt, mouthRadius, wallThickness, segment2End }) {
  const point = new T.Vector3(), offset = new T.Vector3();
  const end = curvePoint(1), bentEnd = bentCurvePoint(1);
  const normal = new T.Vector3(end.dx, end.dy, end.dz).normalize();
  const bentNormal = new T.Vector3(0, 0, 1).applyQuaternion(orientationAt(1, bentEnd)).normalize();

  function writeRing(positions, centers, start, v, radius, center, plane, direction) {
    const rotation = orientationAt(v, center);
    let k = start;
    for (let i = 0; i <= coneSegments; i++, k += 3) {
      const xy = coneCircle[i];
      point.set(xy[0] * radius, xy[1] * radius, 0).applyQuaternion(rotation).add(center);
      if (v >= segment2End) {
        const excess = offset.subVectors(point, plane).dot(direction);
        if (excess > 0) point.addScaledVector(direction, -excess);
      }
      point.toArray(positions, k);
      centers[k] = center.x;
      centers[k + 1] = center.y;
      centers[k + 2] = center.z;
    }
  }

  return coneGrids.map(({ heights, uv, index }, inner) => {
    const count = uv.length / 2;
    const position = new Float32Array(3 * count), center = new Float32Array(3 * count);
    const bent = new Float32Array(3 * count), bentCenter = new Float32Array(3 * count);
    const finish = new Float32Array(4 * count);
    for (let j = 0; j < heights.length; j++) {
      const v = heights[j], curve = curvePoint(v);
      const inset = inner && j > 0 ? wallThickness : 0;
      const radius = inset ? Math.max(.004, radiusAt(v) - inset) : radiusAt(v);
      const start = j * (coneSegments + 1);
      writeRing(position, center, start * 3, v, radius, curve, end, normal);
      writeRing(bent, bentCenter, start * 3, v, radius, bentCurvePoint(v), bentEnd, bentNormal);
      const y = closedYAt(v, curve.y);
      const closed = inset ? Math.max(.006, closedRadiusAt(v) - inset) : closedRadiusAt(v);
      const flare = mouthRadius * flaredRadius(v) - inset;
      for (let i = 0; i <= coneSegments; i++) {
        const k = (start + i) * 4;
        finish[k] = radius;
        finish[k + 1] = y;
        finish[k + 2] = closed;
        finish[k + 3] = flare;
      }
    }
    const wall = new T.BufferGeometry();
    wall.setIndex(new T.BufferAttribute(index, 1));
    wall.setAttribute('uv', new T.BufferAttribute(uv, 2));
    wall.setAttribute('finish', new T.BufferAttribute(finish, 4));
    wall.setAttribute('centerPosition', new T.BufferAttribute(center, 3));
    wall.setAttribute('bentCenterPosition', new T.BufferAttribute(bentCenter, 3));
    wall.setAttribute('position', new T.BufferAttribute(position, 3));
    wall.setAttribute('bentPosition', new T.BufferAttribute(bent, 3));
    wall.setAttribute('normal', new T.BufferAttribute(wallNormals(position, index), 3));
    wall.setAttribute('bentNormal', new T.BufferAttribute(wallNormals(bent, index), 3));
    return wall;
  });
}
