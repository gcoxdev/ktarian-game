import { headsetView } from './headset.mjs';

// The editor and the playable opening share both cameras.
export function aimRisaCamera(camera, view, aspect) {
  const rad=Math.PI/180;
  const [x,y,z,heading,pitch,fov]=view;
  camera.position.set(x,y,z);
  camera.rotation.set(pitch*rad,-heading*rad,0,'YXZ');
  camera.aspect=aspect;
  // Keep both chair backs in the final shot on narrow displays.
  const k=Math.max(0,Math.min(1,(-x-1.2)/1.7));
  const west=k*k*(3-2*k)*Math.max(0,-Math.sin(heading*rad));
  const minAspect=1.06+.31*west;
  camera.fov=Math.max(fov,Math.min(99+8*west,2*Math.atan(Math.tan(fov*rad/2)*minAspect/aspect)/rad));
  camera.updateProjectionMatrix();
}

export function fitHeadset(device, lens, pose) {
  // The eye points are separated by 63 mm. Place the single camera
  // behind them so both ends of the incoming rays remain visible.
  const {distance,fov}=headsetView(lens.aspect);
  lens.position.set(0,0,distance);
  lens.rotation.set(0,0,0);
  lens.fov=fov;
  device.mount.position.set(-62*pose.turn,pose.height,-pose.approach);
  device.mount.rotation.set(-.51*pose.turn,pose.turn,-.32*pose.turn);
}
