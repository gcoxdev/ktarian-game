import { pickupPose, duration as officeTime, chapters as officeShots } from '../picard/plan.mjs';
import { bridgeFloor, toOffice, bridgeBearing, liftLobby, commandZ } from '../picard/bridge-plan.mjs';
import { deck as loungeFloor, doorLight, chessSeat, dining } from '../ten-forward/plan.mjs';
import { deskChair } from '../crusher/plan.mjs';
import { liftTransitionSeconds } from '../turbolift/turbolift.mjs';
import { headsetStart } from '../risa/opening.mjs';
import { deviceControls } from '../risa/settings.mjs';

// Live is the first playable instant. Stop is the stationary shot held for
// the rest of the visit. Only the review player gives that shot a time limit.
const bedTime=headsetStart+deviceControls.duration[4];
const ride=liftTransitionSeconds;
const eyesOpen=25.48,bridgePlay=eyesOpen+2;
export const visits=[
  {id:'risa',name:'Risa',level:1,live:bedTime,stop:bedTime,beats:[
    ['Veil',0],['Terrace',5],['East bed',12],['North',21],['West bed',26],['Headset',31],['Play',bedTime]]},
  {id:'quarters',name:'Crusher’s quarters',level:13,live:49,stop:49,beats:[
    ['Entry',0],['Bedroom 2',7.7],['Bathroom',12],['Shower',13.35],['Sitting room',25.1],['Plant & grille',29.2],['Bedroom 1',32.55],['Desk',37],['Headset',41],['Window',45],['Stars',49]]},
  {id:'office',name:'Ready room',level:25,live:officeTime,stop:officeTime,beats:officeShots},
  {id:'lounge',name:'Ten Forward',level:37,live:0,stop:30,beats:[
    ['Door',0],['Table 2',5],['Table 3',8.6],['Far chair',10.48],['Window aisle',22.35],['Chess',24.1],['Sit',26.6],['Far door',30]]},
  {id:'lift',name:'Turbolift',level:47,live:ride,stop:ride,beats:[
    ['Deck 11',0],['Enter',1.55],['Cabin',ride],['Exit',ride+5],['Turn',ride*1.51+5],['Deck 36',ride*1.95+5]]},
  {id:'bridge',name:'Main bridge',level:48,live:bridgePlay,stop:28,beats:[
    ['Lift',0],['Ramp',5],['Command',10],['Sit',14],['Struggle',16.5],['Peek',19.1],['Open',eyesOpen],['Play',bridgePlay],['Ceiling',28],['Exit demo',33]]}
];
for(const [i,v] of visits.entries()){
  const next=visits[i+1]?.level;
  v.range=next===v.level+1?String(v.level):next?v.level+'–'+(next-1):v.level+'+';
  v.end=v.stop+5+(v.id==='lift'?ride:0)+(v.id==='bridge'?1.75:.46);
}
export function visitForLevel(level){
  return visits.findLast(v=>level>=v.level);
}
const rad=Math.PI/180;
const smooth=(t,a,b)=>{
  const u=Math.max(0,Math.min(1,(t-a)/(b-a)));
  return u*u*(3-2*u);
};
// Monotone cubic interpolation with time-weighted tangents. Pause on
// repeated coordinates and never overshoot a doorway or a turning point.
function frame(keys,t){
  const i=Math.max(0,Math.min(keys.length-2,keys.findLastIndex(k=>k[0]<=t)));
  const a=keys[i],b=keys[i+1],h=b[0]-a[0],u=Math.max(0,Math.min(1,(t-a[0])/h));
  function tangent(i,j){
    if(!i||i===keys.length-1)return 0;
    const a=keys[i-1],b=keys[i],c=keys[i+1];
    const l=(b[j]-a[j])/(b[0]-a[0]),r=(c[j]-b[j])/(c[0]-b[0]);
    return l*r>0?2*l*r/(l+r):0;
  }
  const [x,y,z,yaw,pitch,fov]=a.slice(1).map((v,k)=>{
    const j=k+1;
    return v+(b[j]-v)*u*u*(3-2*u)+h*u*(1-u)*((1-u)*tangent(i,j)-u*tangent(i+1,j));
  });
  return {eye:[x,y,z],yaw,pitch,fov};
}
// Time, position in metres, then unwrapped clockwise yaw, elevation and lens.
const quartersPath=[
  [0,3.93,1.5,3.44,-9,-4,66],[1.1,3.88,1.5,3.18,-9,-4,66],
  [2.8,3.57,1.5,1.39,-5,-4,68],[4.2,3.84,1.5,.78,67,-6,67],
  [5.6,5.16,1.48,.8,85,-5,64],[7.7,6.39,1.45,1.04,0,-7,70],
  [9.65,7.16,1.45,1.27,91,-5,62],
  [11.5,8.37,1.42,1.32,106,-9,70],[13.35,8.74,1.43,1.97,-4,-9,75],
  [15.2,8.43,1.48,1.36,-92,-6,68],[16.25,7.52,1.49,1.28,-98,-6,66],
  [18.4,5.42,1.5,.804,-91,-5,64],[20.4,3.33,1.48,.59,-83,-7,66],
  [21.4,2.46,1.48,.02,-92,-8,67],[22.5,1.48,1.5,.76,-92,-7,66],
  [23.7,.29,1.45,.87,-60,-6,64],[25.1,.009,1.43,1.06,-1,-7,64],
  [26.8,-.77,1.48,.81,-86,-5,66],[27.5,-1.41,1.47,.81,-99,-6,67],
  // Turn left past the recliner, then sweep right from the corner to the bed.
  [29.1,-2.41,1.41,.41,-191,-9,76],[29.52,-2.5,1.41,.43,-191,-9,76],
  [30.98,-2.62,1.43,.79,-94,-8,69],[32.36,-2.55,1.43,1.05,-3,-6,74],
  [32.74,-2.53,1.43,1.06,4,-6,74],
  [34.26,-1.98,1.47,.8,89,-6,66],[36,.05,1.48,.85,91,-7,68],
  [37.6,1.55,1.47,.812,98,-10,65],[38.6,1.86,1.46,.595,125,-19,63],
  [39.65,deskChair.x,1.38,deskChair.z,59,-5,68],
  [41,deskChair.x,1.19,deskChair.z,7,12,68],[45,deskChair.x,1.19,deskChair.z,7,12,68],
  [48.75,2.672,1.79,-1.28,1,9,19],[49,2.672,1.79,-1.28,1,9,19]
];
// From between tables two and three, sight across the tabletop to
// the opposite chair back. Hold that line before walking around the table.
const farChair=dining.spacing/2+dining.offset;
const [sitX,sitY,sitZ]=chessSeat;
const watchChair=[0,1.5,-1.83,Math.atan2(farChair,-1.83-dining.z)/rad,
  Math.atan2(.69-1.5,Math.hypot(farChair,-1.83-dining.z))/rad,39];
const loungePath=[
  [0,-5.934,1.55,2.771,93.81,-6,71],[1.08,-5.91,1.55,2.772,93.81,-6,71],
  [2.75,-4.16,1.55,2.894,87,-5,70],[3.96,-3.14,1.55,2.54,61,-8,69],
  [5.78,-1.79,1.55,1.16,8,-13,66],[7.76,-.08,1.54,-.41,54,-18,68],
  [8.88,0,1.53,-1.29,85,-24,68],[10.48,...watchChair],[20.48,...watchChair],
  [21.47,.24,1.53,-2.24,39,-15,66],[22.35,.806,1.54,-2.514,67,-14,69],
  [22.85,1.232,1.54,-2.71,86,-14,69],[23.55,1.92,1.54,-2.718,86,-14,66],
  [24.8,3.08,1.54,-2.506,77,-19,66],[25.6,3.7,1.49,-2.446,62,-24,67],
  [26.6,sitX,1.155,sitZ,91,-9,68],[30,sitX,1.155,sitZ,180,0,68]
];
function loungePose(t,aspect){
  const p=frame(loungePath,t),[x,,z]=p.eye;
  p.eye[1]+=loungeFloor(x,z);
  const [lx,lz]=doorLight,dx=lx-sitX,dz=lz-sitZ;
  const turn=smooth(t,26.6,30);
  const fov=storyLens(p.fov,aspect);
  const aim=Math.atan2(2.746-sitY,Math.hypot(dx,dz))-Math.atan(Math.tan(fov*rad/2)/3);
  p.yaw+=Math.atan2(-dx,dz)/rad*turn;
  p.pitch+=aim/rad*turn;
  p.door=smooth(t,.48,1.35)-smooth(t,3.55,4.48);
  return p;
}
const liftIndex=liftLobby.openings[0].index;
const [[ax,az],[bx,bz]]=liftLobby.outline.slice(liftIndex,liftIndex+2);
const entryYaw=Math.atan2(az-bz,ax-bx)/rad;
function doorwayKey(t,d){
  return [t,(ax+bx)/2+d*Math.sin(entryYaw*rad),1.55,(az+bz)/2-d*Math.cos(entryYaw*rad),entryYaw,-4,69];
}
const bridgePath=[
  doorwayKey(0,-1.33),doorwayKey(1,-1.29),doorwayKey(2.78,.53),
  [4.3,-3.32,1.55,8.84,123,-6,69],[5.95,-3.413,1.55,8.08,39,-6,70],
  [7.4,-3.45,1.55,6.74,7,-7,70],[9.3,-2.92,1.55,4.92,53,-8,70],
  [10.87,-1.81,1.53,4.56,133,-8,69],[12.25,-.78,1.51,5.69,155,-11,67],
  [13.88,-.52,1.48,7.035,171,-20,69],[14.75,0,1.43,7.362,249,-14,69],
  [16.32,0,1.212,commandZ-.112,360,4,69],[eyesOpen,0,1.212,commandZ-.112,360,4,69],
  [28,0,1.212,commandZ-.112,360,36,68]
];
export function storyLens(fov,aspect){
  return Math.min(108,2*Math.atan(Math.tan(fov*rad/2)*Math.max(1,1.15/aspect))/rad);
}
export function visitPose(id,t,aspect=16/9){
  if(id==='quarters')return {...frame(quartersPath,t),door:smooth(t,.5,1.42)-smooth(t,3.5,4.3),
    headset:(t-41)/4};
  if(id==='office')return pickupPose(t);
  if(id==='lounge')return loungePose(t,aspect);
  if(id==='bridge'){
    const p=frame(bridgePath,t),[x,h,z]=p.eye;
    p.eye=toOffice(x,h+(t<2.9?bridgeFloor(-3.16,8.994):bridgeFloor(x,z)),z);
    p.yaw-=bridgeBearing;
    p.door=smooth(t,.96,1.88)-smooth(t,3.5,4.58);
    return p;
  }
}
export function struggle(t){
  const peek=at=>smooth(t,at-.19,at)*(1-smooth(t,at+.12,at+.4));
  return smooth(t,16.55,17.22)*(1-smooth(t,25.31,eyesOpen))
    -.18*peek(19.1)-.24*peek(21.79)-.16*peek(24.03);
}
export function entryBlink(t){return 1-smooth(t,.06,.49)}
export function exitBlink(t){return smooth(t,0,.33)}
