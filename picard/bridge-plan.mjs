import { bridgeX, wallByName, confine, offsetPath } from './plan.mjs';

// Metres in bridge space. Port is -X, forward is -Z. Survey 10 looks into
// two perpendicular recesses, both oblique to the axis of the viewer.
export const bridgeBearing=62, bridgeYaw=bridgeBearing*Math.PI/180;
const co=Math.cos(bridgeYaw),si=Math.sin(bridgeYaw);
export const readyDoor={x:-4.67,z:3.03,width:.974,depth:.42,height:2.107};
export const leafInset=.16;
export const viewerWidth=4.395;
export function viewerDepth(x){return .084*x*x}
export const threshold=wallByName.bridge.z-readyDoor.depth;
export const bridgeOrigin=[bridgeX-co*readyDoor.x-si*readyDoor.z,0,threshold+si*readyDoor.x-co*readyDoor.z];
export function toOffice(x,y,z){return [bridgeOrigin[0]+co*x+si*z,y,bridgeOrigin[2]-si*x+co*z]}
export function toBridge(x,z){
  const u=x-bridgeOrigin[0],v=z-bridgeOrigin[2];
  return [u*co-v*si,u*si+v*co];
}
// Beyond the doorway the aft port ramp passes alongside the office.
export function onBridge(x,z){return z<threshold+.713*Math.max(0,x-bridgeX-.65)}

export const aftRise=.445;
export const rail={width:2.455,centre:6.81,length:2.026,sweep:2.339};
// Local +Z on each chair is the direction its occupant faces.
export const commandY=-.135,commandZ=7.89;
export function officerPose(side){return [side*.975,commandY,commandZ-.176,Math.PI+side*.267]}
// Local +Z runs aft along each console. Intersect that line with the
// elliptical wall below tactical for each offset across the tray and seat.
export function wingPose(side){return [side*1.575,commandY,commandZ-.36,side*.435]}
export function wingDepth(outward){
  const [x,,z,a]=wingPose(1),c=Math.cos(a),s=Math.sin(a);
  const u=(x+outward*c)/rail.width,v=(z-rail.centre-outward*s)/rail.length;
  const dx=s/rail.width,dz=c/rail.length;
  const A=dx*dx+dz*dz,B=u*dx+v*dz,C=u*u+v*v-1;
  return (Math.sqrt(B*B-A*C)-B)/A;
}
export const bulwark=[[3.96,3.67],[4.209,4.619],[4.39,5.67],[4.46,6.741],[4.426,7.802],[4.38,8.23]];
export const displaySeamOffset=.398;
const landing=bulwark.at(-1);
export const rampStart=bulwark[0][1],railStart=rail.centre+rail.length*Math.cos(rail.sweep);
const railTipX=rail.width*Math.sin(rail.sweep),rampEnd=bulwark.at(-2)[1];
function blend(t){
  const k=Math.max(0,Math.min(1,t));
  return k*k*(3-2*k);
}
// The climb starts at the forward doors along the sidewalls. Fan its
// start back to the tips of the rail, leaving a level approach from helm.
export function ramp(z,x=3.3){
  const across=blend((Math.abs(x)-railTipX)/(3.3-railTipX));
  const start=railStart+(rampStart-railStart)*across;
  const k=Math.max(0,Math.min(1,(z-start)/(rampEnd-start)));
  const d=.09;
  const rise=k<d?k*k/(2*d):k>1-d?1-d-(1-k)**2/(2*d):k-d/2;
  return aftRise*rise/(1-d);
}
// Descend only inside the horseshoe. All pedestals stand on the flat
// part of the well, while both ends of the transition meet level carpet.
export function wellFloor(z){
  if(z<=railStart)return 0;
  return commandY*blend((z-railStart)/(6.65-railStart));
}
export function wellWidth(z){
  return rail.width*Math.sqrt(Math.max(0,1-((z-rail.centre)/rail.length)**2));
}
export function bridgeFloor(x,z){
  // The Head sits around the end of the lockers, above the ramp beside it.
  if(z>=headReturn[1]&&x>deckEdge(z))return aftRise;
  if(z>=railStart&&z<rail.centre+rail.length&&Math.abs(x)<wellWidth(z))return wellFloor(z);
  return ramp(z,x);
}
export function deckHeight(x,z){
  return onBridge(x,z)?bridgeFloor(...toBridge(x,z)):0;
}

// The measured wall runs are ordered from the viewer towards the stern
// on each side. Only the port forward bay opens into the ready room.
const swivel=[readyDoor.x-co*1.074,readyDoor.z-si*1.074];
export const forwardPort=[[-2.79,.93],[swivel[0]+si*2.275,swivel[1]-co*2.275],
  swivel,[readyDoor.x+.82*co,readyDoor.z+.82*si],[-3.96,3.67]];
export const forwardStarboard=[[2.79,.93],[3.29,1.035],[3.842,1.277],[4.78,3.104],[4.54,3.706],[3.96,3.67]];
// Keep the door spans flat, rounding only the upholstered returns. Record
// the two edges of each opening before trimming its adjacent corners.
function lobby(vertices,cuts,entries){
  const outline=[vertices[0]],walk=[vertices[0]],openings=[],corners=[];
  const mix=(p,q,t)=>p.map((x,k)=>x+(q[k]-x)*t);
  const length=(p,q)=>Math.hypot(q[0]-p[0],q[1]-p[1]);
  for(let i=0;i<vertices.length-1;i++){
    const [a,b,c]=vertices.slice(i,i+3);
    if(entries[i]){
      const [label,offset=0]=entries[i],width=length(a,b);
      const at=d=>mix(a,b,.5+(offset+d)/width);
      openings.push({label,index:outline.length});
      outline.push(at(-readyDoor.width/2),at(readyDoor.width/2));
    }
    if(!c){outline.push(b);walk.push(b);break}
    const cut=cuts[i],start=mix(b,a,cut/length(a,b)),end=mix(b,c,cut/length(b,c));
    for(let j=0;j<=12;j++){
      const t=j/12;
      const p=mix(mix(start,b,t),mix(b,end,t),t);
      if(j===6)corners.push(outline.length);
      outline.push(p);
      if(cut>=.17)walk.push(p);
    }
    // Offsetting a roundover tighter than the camera clearance produces a
    // loop. Intersect the two flat wall runs at those corners instead.
    if(cut<.17)walk.push(b);
  }
  return {outline,openings,walk,corners};
}
// Walk each wall with the inside of the room to the left of the run.
export const readyLobby=lobby(forwardPort.slice().reverse(),[.241,.465,.287],
  {1:['READY ROOM',-.127],2:['TURBOLIFT',-.088]});
export const escapeLobby=lobby(forwardStarboard,[.161,.276,.36,.217],{2:['EMERGENCY POD']});
// Facing the science bank, the lift on the right has short, faceted
// cheeks on either side of a single diagonal door (views 02 and 03).
export const liftLobby=lobby([[-3.058,9.958],[-3.22,10.134],[-3.497,10.153],
  [-4.588,8.884],[-4.623,8.515],[-landing[0],landing[1]]],
  [.052,.048,.052,.061],{2:['TURBOLIFT']});
// Keep the seams seen in panorama 05 fixed while turning the door leaves.
// Offset the wall back into the lobby by the depth of the door reveal.
function doorRun([x,z],dx,dz,halfSpan){
  const length=Math.hypot(dx,dz);
  const u=dx/length,v=dz/length;
  return [-halfSpan,halfSpan].map(t=>[x+u*t-v*leafInset,z+v*t+u*leafInset]);
}
// Extend the Head leaf along its face to dot 11. The conference door's
// perpendicular points at the starboard edge of the curved viewer glass.
const flightDeck=[.03,4.64],headSeam=[5.372,7.931],conferenceSeam=[4.35,10.05];
const [headReturn,headEnd]=doorRun(headSeam,headSeam[0]-flightDeck[0],headSeam[1]-flightDeck[1],.69);
const conferenceRun=doorRun(conferenceSeam,viewerDepth(viewerWidth/2)-conferenceSeam[1],
  conferenceSeam[0]-viewerWidth/2,.75);
export const conferenceLobby=lobby([landing,[4.671,8.26],headReturn,headEnd,
  [5.927,8.736],...conferenceRun,[3.058,9.958]],
  [.175,.081,.074,.06,.14,.16],{2:['HEAD'],5:['CONFERENCE']});
export const aftPort=liftLobby.outline.slice().reverse(),aftStarboard=conferenceLobby.outline;
export function deckEdge(z){
  const i=bulwark.findIndex(p=>p[1]>=z);
  if(i<1)return bulwark[i===0?0:bulwark.length-1][0];
  const [x,a]=bulwark[i-1],[u,b]=bulwark[i];
  return x+(u-x)*(z-a)/(b-a);
}
// The front edge follows the lighting and carpet up to the keypad pillars.
export const aftArc={radius:6.94,centre:3.708,angle:.321};
export const aftJoints=[-2.5,-1.5,-.5,.5,1.5,2.5];
export const aftRoles=['SCIENCE I','SCIENCE II','MISSION OPS','ENVIRONMENT','ENGINEERING'];
export const aftDepth=.4424;
const pillar=[2.55,10.168];
// Fit five equal chords through the centre and the ends of the angled
// side glass. Keeping the two arcs separate leaves the aisle fixed.
const returnAngle=.235;
const endX=pillar[0]-aftDepth*Math.sin(returnAngle);
const backZ=aftArc.centre+aftArc.radius+aftDepth;
const rise=backZ-(pillar[1]+aftDepth*Math.cos(returnAngle));
const backRadius=(endX*endX+rise*rise)/(2*rise);
const backAngle=Math.asin(endX/backRadius);
// The posts look down the radius of the aft wall. Each face ends
// at the corresponding lobby opening and has an inward angled return.
export function aftJamb(side){
  const end=side<0?aftPort.at(-1):aftStarboard.at(-1);
  const inner=[side*pillar[0],pillar[1]];
  return side<0?[inner,end]:[end,inner];
}
export function aftSection(bay,depth){
  const {radius,centre,angle}=aftArc;
  const u=bay/2.5,t=depth/aftDepth;
  const [x,z]=Math.abs(u)===1?[u*pillar[0],pillar[1]]:
    [radius*Math.sin(angle*u),centre+radius*Math.cos(angle*u)];
  const a=backAngle*u;
  return [(1-t)*backRadius*Math.sin(a)+t*x,
    (1-t)*(backZ-backRadius*(1-Math.cos(a)))+t*z];
}
const reverse=points=>points.slice().reverse();
const aftLimit=reverse(aftJoints).map(bay=>aftSection(bay,aftDepth));
const boundary=[[-2.79,.68],[2.79,.68],...escapeLobby.walk,...bulwark.slice(1,-1),
  ...conferenceLobby.walk,...aftLimit,...liftLobby.walk,...reverse(bulwark.slice(1,-1)).map(([x,z])=>[-x,z]),...readyLobby.walk];
const inset=offsetPath(boundary,.165);
export function onDeck(x,z){
  let inside=false,closest,dist=Infinity;
  for(let i=0;i<inset.length;i++){
    const [a,b]=inset[i],[c,d]=inset[(i+1)%inset.length];
    const dx=c-a,dz=d-b;
    if((b>z)!==(d>z)&&x<a+dx*(z-b)/dz)inside=!inside;
    const k=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
    const u=a+dx*k,v=b+dz*k,sq=(u-x)**2+(v-z)**2;
    if(sq<dist){dist=sq;closest=[u,v]}
  }
  return inside?[x,z]:closest;
}
export function connectedPoint(x,z,fromZ,opening){
  const officeZ=wallByName.bridge.z;
  if(Math.abs(x-bridgeX)<.66&&z<officeZ+.13&&z>threshold-.17){
    const clear=readyDoor.width*opening/2-.088;
    if(Math.abs(x-bridgeX)<clear)return [x,z];
    z=fromZ<(threshold+officeZ)/2?threshold-.17:officeZ+.13;
  }
  if(!onBridge(x,z)&&z>=officeZ)return confine(x,z);
  const local=toBridge(x,z),[u,v]=onDeck(...local);
  if(u===local[0]&&v===local[1])return [x,z];
  const [px,,pz]=toOffice(u,0,v);
  return [px,pz];
}

// Estimated by comparing horizontal bearings to the same jambs, consoles
// and locker edges across views. Last two columns are survey and tour yaw.
const bridgePoints=[
  ['Port aisle',-2.77,1.53,4.68,15.67,53],
  ['Port ramp',-3.32,1.53,6.79,8.7,38],
  ['Aft lift',-3.16,1.53,8.994,-119.65,-124],
  ['Tactical left',-1.72,1.53,9.167,9.4,30],
  ['Tactical',.05,1.609,10.237,11.08,0],
  ['Conference doors',4.116,1.53,9.19,137,161],
  ['Starboard ramp',2.862,1.53,7.53,190.45,206],
  ['Starboard aisle',2.76,1.53,4.7,184.5,213],
  ['Looking aft',1.87,1.53,2.256,186.61,202],
  ['Main viewer',.02,1.53,1.31,.48,0],
  ['Ready room doors',-3.258,1.53,2.48,-55.43,-76],
  ['Flight deck',flightDeck[0],1.53,flightDeck[1],11.07,0],
  ['Command seats',0,1.201,7.187,190.05,180],
  ['Overhead',-1.78,2.334,9.98,37.88,24]
];
export const bridgeSurveys=bridgePoints.map(([,x,h,z,yaw])=>[toOffice(x,h+bridgeFloor(x,z),z),yaw-bridgeBearing]);
export const bridgeViews=bridgePoints.map(([name,x,h,z,,yaw],i)=>{
  const a=yaw*Math.PI/180,eye=bridgeSurveys[i][0];
  return [name,eye,toOffice(x+Math.sin(a),eye[1]-(i===13?.52:i===12?.34:i===4?.153:.107),z-Math.cos(a)),
    i===10||i===5?90:i===12?91:i===4?78:i===2?78:65,String(i).padStart(2,'0')];
});
bridgeViews.unshift(['Captain’s chair',toOffice(0,commandY+1.212,commandZ-.112),toOffice(0,1.34,0),69]);
bridgeViews.push(['Science stations',toOffice(-1.74,aftRise+1.495,9.202),toOffice(.53,aftRise+1.245,11.54),62],
  ['Helm',toOffice(.809,1.17,3.41),toOffice(.71,.82,.08),72],
  ['From the lobby',toOffice(-3.871,1.896,2.12),toOffice(.38,1.176,6.64),73],
  ['Command trio',toOffice(0,1.5,4.73),toOffice(0,commandY+.88,7.65),62],
  ['Arm controls',toOffice(0,commandY+1.37,commandZ),toOffice(0,commandY+.74,commandZ-.305),86],
  ['Ceiling',toOffice(.066,1.8,9.661),toOffice(0,3.61,5.79),77],
  ['Aft bank',toOffice(0,aftRise+1.378,8.398),toOffice(0,aftRise+1.261,11.22),86],
  ['Flight consoles',toOffice(2.86,1.393,4.326),toOffice(.258,.783,2.981),67],
  ['Viewer surround',toOffice(-1.855,1.538,3.27),toOffice(.121,1.583,.176),69],
  ['Wing console',toOffice(.491,1.31,5.375),toOffice(1.51,commandY+.658,7.571),39],
  ['Port ramp aft',toOffice(-3.239,bridgeFloor(-3.239,7.713)+1.57,7.713),toOffice(-.9,aftRise+1.05,10.615),76],
  ['Conference lobby',toOffice(2.79,bridgeFloor(2.79,7.231)+1.61,7.231),toOffice(4.115,aftRise+1.208,9.98),67],
  ['Lift lobby',toOffice(-1.72,aftRise+1.53,9.167),toOffice(-4.043,aftRise+1.201,9.518),67],
  ['Head door',toOffice(4.297,aftRise+1.53,9.389),toOffice(headSeam[0],aftRise+1.251,headSeam[1]),72],
  ['Station lights',toOffice(0,1.53,.94),toOffice(0,.58,3.45),71],
  ['Wing displays',toOffice(1.51,commandY+1.38,7.87),toOffice(1.646,commandY+.69,7.514),62],
  ['Viewer beam',toOffice(-2.77,1.53,4.68),toOffice(0,3.49,3.87),79],
  ['Ceiling layout',toOffice(-.29,.46,5.86),toOffice(-.142,3.5,5.86),121]);

// Enter perpendicular to the doorway, then bend around the port pilot's seat.
export const crossingTime=9.6;
export function crossingPose(time,returning){
  const t=Math.max(0,Math.min(1,time/crossingTime));
  const u=returning?1-t:t;
  const ease=(a,b)=>{
    const f=Math.max(0,Math.min(1,(u-a)/(b-a)));
    return f*f*(3-2*f);
  };
  const distance=8.95*(u-Math.sin(2*Math.PI*u)*.54/(2*Math.PI))-2.22;
  const x=readyDoor.x+si*distance-1.272*ease(.391,.75);
  const z=readyDoor.z-co*distance+4.706*ease(.355,.791)+.717*ease(.76,1);
  const yaw=returning?(-180+72*ease(.31,.63)-45*ease(.64,1)):
    70*ease(.205,.555)-(70+bridgeBearing)*ease(.58,1);
  return {eye:toOffice(x,1.535,z),yaw,pitch:-5,fov:70,
    opening:Math.min(ease(.015,.22),1-ease(.54,.79))};
}
