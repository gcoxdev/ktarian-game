import { roomViews } from './settings.mjs';

// Seconds are independent of the adjustable headset sequence at the end.
// Negative headings take the left turn through north without a wrap at 360°.
export const headsetStart = 31;
export const fadeInEnd = 1.15;
export const chapters = [
  ['Veil', 0], ['Southeast', 11.5], ['Center', 15.5],
  ['North', 21.57], ['West', 26.5], ['Headset', headsetStart]
];

function ease(t, from, to) {
  const x = Math.min(1, Math.max(0, (t-from)/(to-from)));
  return x*x*(3-2*x);
}

// Integrate a smooth acceleration ramp, constant pan speed and matching
// deceleration. This avoids stopping at every landmark during a long pan.
function travel(t, from, to, ramp = .25) {
  const x = Math.min(1, Math.max(0, (t-from)/(to-from)));
  const edge = Math.min(x, 1-x);
  const u = edge/ramp;
  const d = edge < ramp ? ramp*(u**3-.5*u**4) : edge-.5*ramp;
  return x <= .5 ? d/(1-ramp) : 1-d/(1-ramp);
}

export function openingPose(t, destination = roomViews['West bed']) {
  const start = roomViews['North terrace'];
  const enter = travel(t, 4.6, 11.55, .36);
  const center = ease(t, 11.6, 15.6);
  const right = travel(t, 5.75, 11.55);
  const left = travel(t, 15.65, 26.45, .18);
  const approach = travel(t, 26.2, 30.65, .34);
  // Get inside the south pillars before turning past the east bed. Keep
  // the southeast corner in frame on the return to the centre of the rug.
  const view = [
    start[0] + 1.95*(enter-center),
    start[1] + .105*enter + .065*center,
    start[2] - 2.81*enter - .34*center,
    114*right - 204*left,
    start[4] + 1.8*enter - 3.5*center + 4.4*Math.sin(left*Math.PI),
    start[5] + 12*enter + 6*center
  ];
  if (approach > 0) {
    for (let i=0; i<6; i++) {
      let delta=destination[i]-view[i];
      if (i===3) delta-=360*Math.round(delta/360);
      view[i]+=delta*approach;
    }
  }
  return {
    view: approach===1 ? [...destination] : view,
    veil: 100*ease(t, fadeInEnd+2, 5.9),
    fade: 1-ease(t, 0, fadeInEnd),
    location: t<5.9?'Veil':t<7.5?'North terrace':t<10?'East bed':
      t<13.5?'Southeast':t<18?'Center':t<23.5?'North terrace':'West bed',
    chapter: chapters.findLastIndex(([,start]) => start<=t),
    headset: t>=headsetStart
  };
}
