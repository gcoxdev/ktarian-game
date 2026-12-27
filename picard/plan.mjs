// Metres. From the chair, -Z runs toward the bridge. Approximate landmarks
// were triangulated from the horizontal bearings in the five panoramas.
const corners=[
  [-3.06,-.61,.46,'lounge'],[-1.29,-2.91,.58,'bridge'],
  [1.102,-2.91,.172,'return'],[1.34,-1.63,.25,'model'],
  [2.39,-.99,.23,'alcove'],[3.03,.71,.24,'tank'],
  [2.48,1.84,.29,'port'],[.64,2.47,.33,'study'],
  [-.4,2.41,.48,'shelf'],[-1.17,1.97,.22,'desk'],
  [-2.15,.99,.43,'bust']
];
export const walls=corners.map(([x,z,cut,name],i)=>{
  const [u,v,end]=corners[(i+1)%corners.length],length=Math.hypot(u-x,v-z);
  const dx=(u-x)/length,dz=(v-z)/length;
  const a=[x+cut*dx,z+cut*dz],b=[u-end*dx,v-end*dz];
  return {name,a,b,x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,length:length-cut-end,
    yaw:-Math.atan2(dz,dx),nx:-dz,nz:dx};
});
export const wallByName=Object.fromEntries(walls.map(w=>[w.name,w]));
// The same curved contour drives the ceiling ribbons, panels and navigation.
// An index gives the straight run for each opening between rounded corners.
export const perimeter=[],runs=[];
for(const [i,w] of walls.entries()){
  runs.push(perimeter.length);perimeter.push(w.a,w.b);
  const next=(i+1)%walls.length,[x,z,cut]=corners[next],end=walls[next].a;
  const steps=cut>.15?10:3;
  for(let j=1;j<steps;j++){
    const t=j/steps,q=1-t;
    perimeter.push([0,1].map(k=>q*q*w.b[k]+2*t*q*(k?z:x)+t*t*end[k]));
  }
}
export function offsetPath(path,depth){
  return path.map(([x,z],i)=>{
    const [a,b]=path[(i+path.length-1)%path.length],[u,v]=path[(i+1)%path.length];
    const l=Math.hypot(x-a,z-b),r=Math.hypot(u-x,v-z);
    const dx=(x-a)/l+(u-x)/r,dz=(z-b)/l+(v-z)/r;
    const d=2*depth/(dx*dx+dz*dz);
    return [x-dz*d,z+dx*d];
  });
}
// In sofa coordinates the last wall runs from the desk to the back of
// the seat. Trim its inset contour at the seat front and the end of the arm.
export function statueTableOutline(inset=0,backOnly=false){
  const w=wallByName.lounge,front=.881-inset,arm=-.994-inset;
  const edge=offsetPath(perimeter,.034+inset);
  const back=[...edge.slice(runs.at(-1)),edge[0]].map(([x,z])=>[
    (x-w.x)*w.nz-(z-w.z)*w.nx,(x-w.x)*w.nx+(z-w.z)*w.nz
  ]);
  const [[x,z],[u,v]]=back;
  back[0]=[x+(u-x)*(front-z)/(v-z),front];
  while(back.at(-2)[0]>=arm)back.pop();
  const [a,b]=back.at(-2),[c,d]=back.pop();
  back.push([arm,b+(d-b)*(arm-a)/(c-a)]);
  if(backOnly)return back;
  // The exposed corner turns smoothly from the sofa onto the straight lip.
  const r=.144-inset;
  for(let i=0;i<=12;i++){
    const angle=i*Math.PI/24;
    back.push([arm-r+r*Math.cos(angle),front-r+r*Math.sin(angle)]);
  }
  return back;
}
// The return by the display model makes the floor concave. Project clicks
// outside the inset outline onto its closest edge, including the recess.
// The alcove turns right behind the jamb. Keep the crown and ceiling
// perimeter continuous above it while extending the walkable footprint.
export const washroom={door:.684,width:.816,back:2.064,centre:-.797};
export const alcovePath=[[-.478,0],[-.478,-1.354],[washroom.back,-1.354],[washroom.back,-.24],[.478,-.24],[.478,0]];
const alcoveWall=wallByName.alcove;
export function inAlcove(x,y,z){
  const w=alcoveWall;
  return [w.x+x*w.nz+z*w.nx,y,w.z-x*w.nx+z*w.nz];
}
// The partition stays closed from the desk. Drive it by distance to the
// side opening so walking, plan jumps and the still cameras agree.
export function privacyOpening(x,z){
  const w=alcoveWall,dx=x-w.x,dz=z-w.z;
  const u=dx*w.nz-dz*w.nx,v=dx*w.nx+dz*w.nz;
  const distance=Math.hypot(u-washroom.door,v-washroom.centre);
  const t=Math.min(1,Math.max(0,(1.04-distance)/.49));
  return t*t*(3-2*t);
}
const jambs=[washroom.door-.065,washroom.door+.065];
function privacyPosts(sign){
  const [a,b]=sign<0?jambs:jambs.slice().reverse();
  const wall=washroom.centre+sign*.557,edge=washroom.centre+sign*washroom.width/2;
  return [[a,wall],[a,edge],[b,edge],[b,wall]];
}
const alcoveBoundary=[...alcovePath.slice(0,2),...privacyPosts(-1),...alcovePath.slice(2,4),
  ...privacyPosts(1),...alcovePath.slice(4)];
export const officeFloor=perimeter.slice();
officeFloor.splice(runs[walls.indexOf(alcoveWall)]+1,0,...alcoveBoundary.map(([x,z])=>{
  const [u,,v]=inAlcove(x,0,z);
  return [u,v];
}));
const walkable=offsetPath(officeFloor,.12);
export function confine(x,z){
  let nearest,dist=Infinity,inside=false;
  for(let i=0;i<walkable.length;i++){
    const [a,b]=walkable[i],[c,d]=walkable[(i+1)%walkable.length];
    const dx=c-a,dz=d-b;
    if((b>z)!==(d>z)&&x<a+dx*(z-b)/dz)inside=!inside;
    const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
    const u=a+dx*t,v=b+dz*t,h=(x-u)**2+(z-v)**2;
    if(h<dist){dist=h;nearest=[u,v]}
  }
  return inside?[x,z]:nearest;
}
export const seat=[-.042,1.21,1.543],bridgeX=.347;
// The headset rests in shelf coordinates, between the jade and the fossil.
export const credenza={x:-.456,z:2.089,yaw:Math.PI-.317,top:.902};
const {x:sx,z:sz,yaw:angle}=credenza;
const u=-.257,v=-.018;
export const headsetRest=[sx+u*Math.cos(angle)+v*Math.sin(angle),credenza.top,sz-u*Math.sin(angle)+v*Math.cos(angle)];
const bearing=([x,,z])=>Math.atan2(x-seat[0],seat[2]-z)*180/Math.PI;
const doorYaw=bearing([bridgeX,0,wallByName.bridge.z]),shelfYaw=360+bearing(headsetRest);

export const duration=18.8;
export const chapters=[['Blink',0],['Lounge',2.6],['Entrance',3.9],['Window',7.2],['Shelf',9.7],
  ['Lift',10.6],['Return',13.6],['Fit',16.8],['Beams',17.9],['Play view',duration]];
const smooth=(t,a,b)=>{
  const f=Math.min(1,Math.max(0,(t-a)/(b-a)));
  return f*f*(3-2*f);
};
// Accelerate and brake over the outer fifths of a long seated pan.
// A steady middle keeps both the lounge and the aquarium readable.
function sweep(t,start,end){
  const f=Math.min(1,Math.max(0,(t-start)/(end-start)));
  return f<.2?f*f/.32:f>.8?1-(1-f)**2/.32:(f-.1)/.8;
}
export function pickupPose(t){
  const look=time=>-89+204*sweep(time,.65,7.65)+(shelfYaw-115)*smooth(time,7.65,9.75)
    +(doorYaw-shelfYaw)*sweep(time,11.55,16.05);
  const yaw=look(t),chairYaw=look(t-.22),a=yaw*Math.PI/180;
  const reach=smooth(t,9.12,10.19)*(1-smooth(t,10.26,11.43));
  const shelf=smooth(t,7.68,9.94)*(1-smooth(t,10.45,12.23));
  const lift=smooth(t,10.12,11.34),fit=smooth(t,16.31,17.63);
  return {
    eye:[seat[0]+.107*reach*Math.sin(a),seat[1]-.046*reach,seat[2]-.107*reach*Math.cos(a)],
    yaw,chairYaw,pitch:-12+8*smooth(t,.76,2.92)+4*smooth(t,4.2,7.2)-22*shelf-4*smooth(t,10.45,13.1),
    fov:68-12*shelf-3*smooth(t,11.4,13.1),
    lift,fit,opacity:1-smooth(t,17.88,18.35),light:smooth(t,10.18,10.86),
    ray:smooth(t,17.64,17.85),flash:smooth(t,17.76,17.9)*(1-smooth(t,17.97,18.48)),
    blink:smooth(t,0,.16)*(1-smooth(t,.26,.54))
  };
}
// Name, camera position, target, vertical field of view, panorama number.
export const views=[
  ['Entrance',[.316,1.5,-2.396],[.04,1.136,1.26],75,'00'],
  ['Desk chair',seat,[.71,1,-1.69],68,'04'],
  ['Bridge door',seat,[bridgeX,.90,wallByName.bridge.z],65],
  ['Lounge',[1.63,1.5,.77],[-2.02,1.06,-1.65],59,'03'],
  ['Aquarium',[1.17,1.39,.554],[2.48,1.34,1.12],57],
  ['Display model',[1.117,1.567,-.299],[1.748,1.247,-1.011],42],
  ['From the sofa',[-.789,1.491,-.288],[.411,1.155,1.318],64,'01'],
  ['Headset',seat,[headsetRest[0],.971,headsetRest[2]],32],
  ['Across the desk',[1.015,1.51,-.51],[-.011,1.162,1.513],70,'02'],
  ['Side alcove',[.703,1.47,.107],[2.712,1.144,-.057],68],
  ['Book display',[-.097,1.469,-1.31],[-.791,.808,-2.42],47],
  ['Mineral shelf',[-.156,1.367,1.487],[-.456,1.017,2.082],68],
  ['Replicator',[3.57,1.358,.081],[3.156,1.188,-.829],57],
  ['Statue display',[-1.073,1.334,-.31],[-2.526,.586,-.302],48],
  ['Washroom',inAlcove(.41,1.36,-.793),inAlcove(1.955,.956,-.8),68]
];
