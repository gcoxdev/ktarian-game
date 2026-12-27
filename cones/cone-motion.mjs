// These timings and curves are sampled in both the game and the cone lab.
export const coneSpawnDuration = 1.9;
export const coneEntryStart = .68;
export const insertionEnd = .42;

function smoothstep(value, start, end) {
  const t = Math.min(1, Math.max(0, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

// Blend from the breathing pose to full bend, then ease back to breathing.
export function bendWeight(elapsed, rise, hold, fall) {
  if (elapsed < rise) return smoothstep(elapsed, 0, rise);
  return 1 - smoothstep(elapsed, rise + hold, rise + hold + fall);
}

// The flared take has a thin foot and a broad mouth, with a waist just
// above the travelling swell. The proportions are relative to the rim.
export function flaredRadius(v) {
  const bell = Math.max(0, (v-.59)/.41);
  return .12 + .34*smoothstep(v, .02, .69) + .54*bell**1.65;
}

// Normalized progress from the moment the disc touches the lip.
export function coneEntryPose(progress, style = 'cupped') {
  const linear = Math.min(1, Math.max(0, progress / insertionEnd));
  const insertion = linear * (1 + linear - linear * linear);
  const retreat = Math.min(1, Math.max(0, (progress - insertionEnd) / (1 - insertionEnd)));
  const pulse = (.18 + insertion * .82) * (1 - smoothstep(retreat, .15, 1));
  if (style === 'flared') {
    // Keep the bend for the first part of the swallow. The disc and the
    // swelling in the wall move together, then slip below the playfield.
    return {
      insertion, retreat, pulse,
      closeProgress: smoothstep(linear, .19, 1), diameterClose: 0,
      swell: smoothstep(linear, 0, .58),
      discV: 1 - .594 * insertion - .365 * smoothstep(retreat, 0, .65)
    };
  }
  return {
    insertion,
    retreat,
    pulse,
    closeProgress: smoothstep(linear, .05, 1),
    diameterClose: .86 * smoothstep(insertion, .12, 1)
  };
}

// Integrate the change of direction into the offset so the texture turns
// smoothly and seeking stays reversible. A hit pulls it down several lengths.
export function wallFlowOffset(time, entry) {
  return .18 * time + .59 * Math.sin(1.07 * time) - 2.75 * entry;
}

// One centerline drives the two meshes, the target and the path of a swallowed disc.
// Knots hold horizontal offsets in local space. The base stays planted in the hole.
export const spineSegments = 16;

// Bow the middle away from the incoming disc without shifting either end.
// Sample from the contact pose so rewinding never adds another bend.
export function bowOnEntry(knots, contact, insertion, radius) {
  const bow = -.61 * radius * Math.sin(Math.PI * insertion);
  for (let i = 1; i < spineSegments; i++) {
    const v = i / spineSegments;
    const weight = smoothstep(v, 0, .475) * (1 - smoothstep(v, .475, .96));
    knots[i*2] = contact[i*2] + bow * weight;
  }
}

export function updateSpine(knots, time, seed, flex) {
  const t = time * (1.12 + .22 * Math.sin(seed * 3.4)) + seed;
  const strength = flex / 100;
  const sway = Math.sin(t * 1.34 + seed) * .30 + Math.sin(t * 2.25) * .09;
  const lean = Math.cos(t * 1.12 + seed * 1.6) * .25;
  const direction = Math.sin(seed * 4.7) * .96 + .34 * Math.sin(t * .67);
  const dx = Math.cos(direction), dz = Math.sin(direction);
  const curl = .11 + .15 * smoothstep(Math.sin(t * 1.16 + seed), -.85, .95);
  for (let i = 0; i <= spineSegments; i++) {
    const v = i / spineSegments;
    const reach = smoothstep(v, 0, .86);
    // Two different wavelengths travel up the shaft. Soften the last bend
    // before the lip so the circular mouth stays in a single plane.
    const shaft = smoothstep(v, 0, .23) * (1 - smoothstep(v, .56, .94));
    const wave = shaft * (curl * Math.sin(10.7 * v - 2.72 * t)
      + .068 * Math.sin(16.8 * v - 4.16 * t + seed));
    const cross = shaft * .10 * Math.sin(7.3 * v - 1.9 * t + seed);
    knots[i * 2] = strength * (sway * reach + wave * dx - cross * dz);
    knots[i * 2 + 1] = strength * (lean * reach + wave * dz + cross * dx);
  }
}

// Catmull-Rom interpolation, also evaluated by the vertex shader.
export function spineOffset(knots, v, target) {
  const at = Math.max(0, Math.min(1, v)) * spineSegments;
  const i = Math.min(Math.floor(at), spineSegments - 1);
  const t = at - i;
  function component(axis) {
    const a = knots[Math.max(i - 1, 0) * 2 + axis];
    const b = knots[i * 2 + axis];
    const c = knots[(i + 1) * 2 + axis];
    const d = knots[Math.min(i + 2, spineSegments) * 2 + axis];
    return b + .5 * t * ((c - a) + t * ((2*a - 5*b + 4*c - d) + t * (3*(b - c) + d - a)));
  }
  target.x = component(0);
  target.y = 0;
  target.z = component(1);
  return target;
}
