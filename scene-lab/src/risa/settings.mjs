// Metres, Y up. The terrace is north (-Z), the window is east (+X).
// Keep the pillars and rug on the centerline as the two bed alcoves widen.
export const roomPlan = {
  halfWidth: 5.4 + 18 * .0254, depth: 9.2, wallThickness: .6096,
  rugWidth: 3.165, eastBedInset: .08, footRoll: 2.578, coverRadius: .152
};
export const roomXLimit = roomPlan.halfWidth - .24;

// Camera tuples are [east, height, south, heading clockwise from north, pitch, vertical FOV].
export const roomViews = {
  'North terrace': [0, 1.44, 3.45, 0, -5, 48],
  'Northeast portal': [1.135, 1.37, 2.17, 12, -5, 51],
  'East bed': [2.19-roomPlan.halfWidth, 1.12, 0, 90, 8, 49],
  'East window': [roomPlan.halfWidth-3.64, 1.49, 1.78, 64, 2, 53],
  'Southeast portal': [3.14, 1.439, -.51, 166, -2, 52],
  'South veil': [0, 1.55, -.85, 180, 0, 55],
  'West bed': [2.365-roomPlan.halfWidth, 1.186, 0, 270, -1, 58],
  'West alcove': [1.5, 1.53, -.76, 263, -2, 50],
  'Ceiling fan': [-1.85, 1.1, 0, 90, 42, 64],
  'Southeast niche': [roomPlan.halfWidth-3.046, 1.325, 2.224, 102, -8, 59],
  'Terrace steps': [.015, 1.576, -1.987, 0, -6, 72],
  'Pillar plant': [.304, 1.367, 3.483, 53, -6, 59],
  'East dividers': [roomPlan.halfWidth-1.28, 2.08, -.94, 162, 15, 56],
  'Pillar frames': [1.36-roomPlan.halfWidth, 1.02, 0, 90, 8, 39],
  'Round table': [.165, 1.1, 1.04, 0, -14, 36],
  'Terrace parasol': [.03, 1.52, -2.1, -10, 4, 47]
};
export const roomControls = {
  veil: ['Veil opening', 0, 100, 1, 100, '%'],
  lighting: ['Interior light', 10, 160, 1, 70, '%'],
  bedLight: ['Bed panels', 0, 100, 1, 70, '% of center'],
  dusk: ['Twilight', 0, 160, 1, 60, '%'],
  fan: ['Ceiling fan', 0, 100, 1, 90, ' rpm']
};
export const deviceControls = {
  separation: ['Tip spacing', 56, 86, 1, 72, ' mm'],
  elevation: ['Tip height', -12, 16, 1, 8, ' mm'],
  power: ['Beam strength', 0, 130, 1, 40, '%'],
  duration: ['Headset duration', 3, 12, .1, 6, ' s']
};
export const objectControls = {
  x: ['East', -8, 8, .01, 0, ' m'],
  z: ['South', -8, 8, .01, 0, ' m'],
  y: ['Height', -2, 3, .01, 0, ' m'],
  turn: ['Rotation', -180, 180, 1, 0, '°'],
  size: ['Scale', 30, 180, 1, 100, '%']
};

export function readControls(rules, data = {}) {
  const values = {};
  for (const [key, [, min, max, , initial]] of Object.entries(rules)) {
    const n = Object.hasOwn(data, key) ? data[key] : initial;
    if (!Number.isFinite(n) || n < min || n > max) throw new Error('Invalid value for ' + key);
    values[key] = n;
  }
  return values;
}

export function readRoomLayout(names, data = { risa: 1 }) {
  if (data?.risa !== 1) throw new Error('Choose a Risa layout file.');
  const view = data.view ?? roomViews['North terrace'];
  const introView = data.introView ?? roomViews['West bed'];
  for (const pose of [view,introView]) {
    if (!Array.isArray(pose) || pose.length !== 6 || [roomXLimit, 3.12, 4.49, 360, 89, 95].some((max,i) =>
      !Number.isFinite(pose[i]) || Math.abs(pose[i]) > max) || pose[1] < .4 || pose[5] < 25) {
      throw new Error('Invalid camera position.');
    }
  }
  return {
    risa: 1, view: [...view], introView: [...introView],
    room: readControls(roomControls, data.room),
    headset: readControls(deviceControls, data.headset),
    objects: Object.fromEntries(names.map(name => [name, readControls(objectControls, data.objects?.[name])]))
  };
}

// All transitions use an absolute fraction so rewinding never accumulates state.
export function headsetPose(t) {
  function ease(a, b) {
    const v = Math.max(0, Math.min(1, (t-a)/(b-a)));
    return v*v*(3-2*v);
  }
  // Bring the band into view before drawing the earpieces back past the temples.
  const show = ease(.04,.214), fit = ease(.21,.47);
  return {
    height: (475 - 503 * show) * (1-fit) + 57 * Math.sin(fit*Math.PI),
    approach: 315 - 32*show - 283*fit,
    turn: (1-show)*.32 + (1-fit)*.16,
    light: ease(.45, .5),
    ray: ease(.51, .59),
    glow: ease(.51, .61) * (1 - ease(.66, .73)),
    spread: ease(.59, .66),
    red: ease(.59, .633) * (1 - ease(.72, .94)),
    // Retire the optics under the red so they don't reappear on the way out.
    opacity: 1 - ease(.66, .765)
  };
}
