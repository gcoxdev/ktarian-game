// Metres. Looking out of the centre windows is yaw zero, along -Z.
// On the cutaway +X points up and +Z points right, as on the deck plan.
export const rise=.254, bayWidth=4.62;
export const sill=x=>-3.58+.0104*x*x;
export function hullZ(x,y){
  const t=Math.max(0,Math.min(1,(y-.68)/2.34));
  return sill(x)-2.29*t*(2-t);
}
export const entrance=[[4.56,1.64],[4.73,4.19]];
export const backdrop=[[4.73,4.19],[3.26,4.32],[1.12,5.33],[0,5.33]];
// The bench wall runs from the last window post to the door jamb. Measure
// along it in metres so tiles keep their width around the radiused corner.
export const wallAngle=.078;
const radius=1.012,cornerX=5.63,cornerZ=.398;
const run=(cornerZ+radius*Math.sin(wallAngle)-sill(1.5*bayWidth)-.294)/Math.cos(wallAngle);
const turn=run+radius*(Math.PI/2-wallAngle);
export const wallLength=turn+cornerX-4.691;
export function benchWall(distance,inset=0){
  const a=wallAngle+Math.max(0,Math.min(turn-run,distance-run))/radius;
  const before=Math.min(0,distance-run);
  const x=cornerX+(radius-inset)*Math.cos(a)-before*Math.sin(a)-Math.max(0,distance-turn);
  const z=cornerZ+(radius-inset)*Math.sin(a)+before*Math.cos(a);
  return [x,z];
}
function benchPath(inset){
  const points=Array.from({length:25},(_,i)=>benchWall(run+(turn-run)*i/24,inset));
  return [benchWall(0,inset),...points,benchWall(wallLength,inset)];
}
export const outerBeamX=4.118;
// Leave one foot of plaster in front of the light tray. Each wing runs
// straight from the front fascia to the wall corner by the reed stand.
export const barLightRow=4.36, trayWidth=1.155;
export const doorLight=[3.67,3.041];
export const barCanopy=[[1.276,barLightRow-trayWidth/2-.3048],backdrop[1],backdrop[2]];
// The 135° corner sits just in front of the door light. The inner edge
// meets the bar wing with a clear strip of ceiling beside the main beam.
export const doorCanopy=[[2.66,4.6],[3.025,2.55],[4.56,1.479],...backdrop.slice(0,2)];
export const windowFasciaBottom=3.0655;
// The front of each tread wraps around the two low tables by the doors.
const lip=[[0,-.21],[2.21,-.21],[2.47,-.19],[2.66,-.14],[3.78,.228],
  [3.88,.29],[3.946,.38],[4.19,1.36],[4.25,1.48],[4.34,1.56],[4.56,1.64]];
export function stepEdge(x){
  x=Math.abs(x);
  for(let i=1;i<lip.length;i++){
    const [a,b]=lip[i-1],[c,d]=lip[i];
    if(x<=c)return b+(d-b)*(x-a)/(c-a);
  }
  return 1.64;
}
const reflected=points=>points.slice().reverse().map(([x,z])=>[-x,z]);
export const steps=[...reflected(lip.slice(1)),...lip];
export const benchOutline=benchPath(-.035);
// Continue the carpet as one surface to the backs of the recessed doors.
const threshold=entrance.map(([x,z])=>[x+.21,z]);
const side=[[6.94,sill(6.94)],...benchOutline,entrance[0],...threshold,entrance[1],...backdrop.slice(1)];
export const perimeter=[...side,...reflected(side.slice(0,-1))];
export function deck(x,z){
  const edge=stepEdge(x);
  // Ease the eye over the two risers instead of jumping by a full tread.
  const ramp=y=>Math.max(0,Math.min(1,.5+y/.22));
  return rise*.5*(ramp(edge-z)+ramp(edge+.274-z));
}
// Inset past the door lights, the projecting end walls and the bar relief.
// A closed contour also keeps diagonal moves inside the concave corners.
const front=Array.from({length:23},(_,i)=>{
  const x=(i-11)*.615;
  return [x,sill(x)+.11];
});
const passage=[...benchPath(.165),[4.281,1.245],[4.277,1.406],
  [4.448,4.04],[3.146,4.11],[1.048,4.71]];
const walkable=[...front,...passage,...reflected(passage)];
export function confine(x,z){
  let nearest,dist=Infinity,inside=false;
  for(let i=0;i<walkable.length;i++){
    const [a,b]=walkable[i],[c,d]=walkable[(i+1)%walkable.length],dx=c-a,dz=d-b;
    if((b>z)!==(d>z)&&x<a+dx*(z-b)/dz)inside=!inside;
    const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
    const u=a+dx*t,v=b+dz*t,h=(x-u)**2+(z-v)**2;
    if(h<dist){dist=h;nearest=[u,v]}
  }
  return inside?[x,z]:nearest;
}

// The panorama map anchors X and Z. Bearings are estimated from the door
// seams, the centre bay and the stone panel. 10 is raised and 11 seated.
export const locations=[
  ['Centre aisle',.08,.49,1.5,90,0,-4],
  ['Port entrance',-3.86,2.78,1.5,282,51,-5],
  ['Bar corner',-1.64,2.03,1.5,68,132,-6],
  ['Starboard entrance',4.07,2.87,1.5,288,284,-6],
  ['Port lounge',-2.36,-.85,1.48,182,307,-17],
  ['Starboard lounge',2.32,-.96,1.48,165,48,-16],
  ['Banquette',4.49,-1.01,1.48,181,110,1],
  ['Starboard glass',1.24,-3.19,1.48,223,226,-10],
  ['Port glass',-1.47,-3.09,1.48,136,138,-10],
  ['Behind the bar',0,3.97,1.5,104,0,-8],
  ['High corner',6.23,-2.91,2.49,224,222,-25],
  ['Game table',-4.75,-2.28,1.13,181,173,-21],
  ['End of the bar',1.84,2.54,1.5,310,312,-6]
];
export const cameras=locations.map(([,x,z,h,yaw])=>[[x,h+deck(x,z),z],yaw]);
export const shots=locations.map(([name,,,,,yaw,pitch],i)=>[name,cameras[i][0],yaw,pitch,i===6?89:i===10?79:69]);
shots.push(['Bar', [0,1.46,.12],180,-4,66],
  ['Window curve',[-1.85,1.68,-1.55],25,-2,72],
  ['Stone panel',[.31,1.539,3.77],194,6,72],
  ['Board games',[3.43,1.75,-.98],45,-31,55],
  ['Under the arches',[-4.17,1.57,-.47],76,15,73],
  ['Entry detail',[-2.55,1.24,2.37],253,0,69],
  ['Service ledge',[0,1.49,3.931],117,-17,77],
  ['Plant stand',[3.21,1.2,2.1],166,-3,64],
  ['Window brace',[5.85,1.68,-2.49],45,7,72],
  ['Door light',[1.76,1.46,1.34],123,25,74],
  ['Bar lights',[0,1.63,1.897],180,20,79],
  ['Ceiling beams',[2.28,1.61,-1.03],130,12,90],
  ['Bench curve',[2.91,2.27,-1.048],112,-8,72],
  ['Post table',[2.55,1.84,-1.278],342,-17,67],
  ['Bar stools',[-3.506,1.516,2.881],93,-19,68]);

export const walkDuration=6.4;
export const beats=[['Entrance',0],['Aisle',1.7],['Steps',3.2],['Windows',4.6],['Turn',5.4],['Seated',walkDuration]];
// Keep the seated cameras on the cushions when the window bays move.
export const dining={spacing:2.92,z:-1.38,offset:.824};
export function windowTable(bay){
  return {x:bay*bayWidth,z:bay ? -2.94 : -3.15,yaw:-bay*.096,offset:bay?.839:.728};
}
function windowChair(bay){
  const {x,z,yaw,offset}=windowTable(bay);
  return [x-offset*Math.cos(yaw)+.022*Math.sin(yaw),rise+1.155,
    z+offset*Math.sin(yaw)+.022*Math.cos(yaw)];
}
export const windowSeat=windowChair(0),chessSeat=windowChair(1);
shots.push(['Window seat',windowSeat,44,-3,68]);
export function walkPose(time){
  const t=Math.max(0,Math.min(walkDuration,time));
  const ease=(a,b)=>{
    const f=Math.min(1,Math.max(0,(t-a)/(b-a)));
    return f*f*(3-2*f);
  };
  // Cross the lower floor in front of the bar, pass between the two
  // square tables, then turn in toward the centre window table.
  const distance=t<.65?t*t/1.3:t<4.35?t-.325:4.6-Math.max(0,5.5-t)**2/2.3;
  const u=distance/4.6;
  // Clear the back corner of the inner dining chair before turning left.
  const x=-3.67*(1-u)**1.86+windowSeat[0]*ease(4.51,5.41);
  const z=t>=5.98?windowSeat[2]:2.58-4.17*u+(windowSeat[2]+1.59)*ease(3.93,5.98);
  const y=1.54+deck(x,z)+(windowSeat[1]-rise-1.54)*ease(5.22,6.4);
  return {eye:[x,y,z],yaw:54-54*ease(.3,3.9)+44*ease(4.24,6.31),pitch:-5-4*ease(1.4,3)+6*ease(3.15,6.4),fov:68};
}
