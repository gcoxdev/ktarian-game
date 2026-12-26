// Metres. The living-room entrance looks toward -Z. Positive X is to its right.
const opening=.82,doorHeight=2.076;
const bedroomEntry=.804,closetZ=1.31,jambSpace=.31;
// At each bedroom door the bevel and the window-side stud are equidistant
// from the opening. Keep the offsets of all the back walls relative to it.
const passageWall=bedroomEntry+opening/2+jambSpace;
const backWall=passageWall+1.02;
// The entrance walls continue past the bedroom bevels, leaving space
// for the desk, console and cabinet clear of the cross-room passages.
const entryWall=passageWall+.50;
// The six-foot span is measured between finished surfaces. The
// partition includes the rounded lip around the bedroom opening.
const foot=.3048,bathLeft=7.85,partition=.254,bevel=.014;
const bathInner=bathLeft+partition/2+bevel,endThickness=foot;
const bathOuter=bathInner+6*foot,bathEnd=bathOuter+endThickness/2;
const insideThickness=.206,insideFace=backWall-insideThickness/2;
export const livingX=3.17;
// Match the lintel clearance to the two jambs. Preserve the plan position
// of the ceiling edge and solve the slope from its run and the new rise.
const height=doorHeight+jambSpace,sill=.58,windowRun=2.942;
const rake=windowRun/(height-sill);
const windowAngle=Math.atan2(height-sill,windowRun)*180/Math.PI;
const maxEye=Math.floor((height-.16)*100)/100;
// The lower edge of the glass is independent of the start of the sloped wall.
// Keep the original 18 cm reveal along the slope at the top.
const alongSlope=Math.hypot(1,rake);
const windowBottom=1.12,windowTop=height-.18/alongSlope;
function passage(x,center) {
  return {x,from:center-opening/2,to:center+opening/2,height:doorHeight};
}
export const deck = {
  height, recess:.6096, sill, lintel:height, windowAngle,rake,
  windowWidth:.797,windowBottom,windowTop,
  windowLength:(windowTop-windowBottom)*alongSlope,
  windowCenter:((windowTop+windowBottom)/2-sill)*alongSlope,
  bedWidth:.97, bedLength:1.91,
  opening,doorHeight,closetZ,partition,bevel,insideThickness,
  bays:[
    {name:'Bedroom 1',left:-4.05,right:-1.27,ports:[-3.156,-2.164]},
    {name:'Sitting room',left:-1.27,right:1.27,ports:[0]},
    {name:'Living room',left:1.27,right:5.07,ports:[livingX-.496,livingX+.496]},
    {name:'Bedroom 2',left:5.07,right:bathLeft,ports:[5.964,6.956]},
    {name:'Bathroom',left:bathLeft,right:bathEnd,ports:[]}
  ],
  passages:[passage(-1.27,bedroomEntry),passage(1.27,.848),
    passage(5.07,bedroomEntry),passage(bathLeft,closetZ)],
  inside:[[-4.05,backWall],[-2.33,backWall],[-1.27,passageWall],
    [-1.27,entryWall,'sitting'],[1.27,entryWall],[3.01,entryWall+.34,'main'],[5.07,entryWall],
    [5.07,passageWall],[6.13,backWall],[bathLeft,backWall],[bathEnd,backWall]],
  entrances:{main:3.73,sitting:.321}
};
export const leftEnd=deck.bays[0].left, rightEnd=deck.bays.at(-1).right;
export const bathStart=deck.bays.at(-1).left;
export const hullAxis=(leftEnd+bathStart)/2;
export const hullZ = x => -3.51+(x-hullAxis)**2/124;
export const hullYaw = x => -Math.atan((x-hullAxis)/62);
// Each slanted bay is a plane tangent to the curved ship at its midpoint.
export function frontZ(x,y) {
  const bay=deck.bays.find(b=>x<b.right)??deck.bays.at(-1);
  const center=(bay.left+bay.right)/2,yaw=hullYaw(center);
  return hullZ(center)-(x-center)*Math.tan(yaw)+deck.rake*Math.max(0,y-deck.sill)/Math.cos(yaw);
}
// The rear of the cabinet sits at the back of the alcove. Its front
// edge is flush with the finished wall facing the bedroom.
const vanityWidth=.92,vanityZ=insideFace-foot-vanityWidth/2;
const showerFace=.435,stallRadius=1.5*foot;
const bowlOffset=.716,bowlDepth=.364,fixtureZ=showerFace-foot-bowlDepth;
const stallX=bathInner+stallRadius+.04,stallTop=doorHeight;
const stallRight=stallX+stallRadius+.11,headX=(stallRight+bathOuter)/2;
export const washroomPlan={
  endThickness,left:bathInner,right:bathOuter,insideFace,
  vanity:{x:bathOuter+endThickness,z:vanityZ,width:vanityWidth,depth:endThickness,
    height:doorHeight,counter:doorHeight/2,mirrorWidth:.644,mirrorHeight:.578,
    // From the plinth up. The top drawer stops at the offset basin.
    drawers:[1,1,2,2,1]},
  shower:{x:stallX,z:fixtureZ,radius:stallRadius,base:.067,ceiling:stallTop,screenTop:2.038,
    face:showerFace,right:stallRight,opening:.60,liner:stallRadius-.035,
    // Only the rear half of the lining draws in under the sloping hull.
    // The ceiling is horizontal and the front screen has a circular track.
    liningZ(z,y){
      const t=Math.max(0,(y-1.24)/(stallTop-1.24));
      return z-Math.min(0,z)*.20*t*t;
    }},
  head:{x:headX,z:fixtureZ-bowlOffset,wall:fixtureZ-bowlOffset+.31,bowlOffset,bowlDepth}
};
// Cross-section in the plane of a bedside lamp. The shell, its moulding
// and the lamp's clear opening use the same straight and elliptical edges.
export function coveProfile(x,sign) {
  const z=hullZ(x),face=.218,foot=.613,bottom=.757;
  const stud=(deck.passages.find(p=>p.x===x)?.from??closetZ-opening/2)-jambSpace-z;
  const slope=y=>frontZ(x+sign*face,y)-z;
  const arch=y=>stud-(stud-1.876)*Math.sqrt(Math.max(0,1-((y-foot)/(height-foot))**2));
  const diagonal=y=>slope(y)+.236;
  const curve=y=>arch(y)-.145;
  // Find the first intersection, below the top of the arch where it flattens.
  let top=bottom;
  while(top<height&&curve(top)>diagonal(top))top+=.01;
  let low=top-.01;
  for(let i=0;i<18;i++) {
    const mid=(low+top)/2;
    if(curve(mid)>diagonal(mid))low=mid;
    else top=mid;
  }
  return {z,face,stud,foot,slope,arch,bottom,top,diagonal,curve};
}
// Each step has two endpoints at the same X. Take the room-facing
// endpoint for each ceiling, and the full depth for the shared partition.
export function inboardProfile({left,right}) {
  return deck.inside.slice(deck.inside.findLastIndex(([x])=>x===left),
    deck.inside.findIndex(([x])=>x===right)+1);
}
export function innerZ(x) {
  const wall=deck.inside;
  const i=wall.findIndex(([right],i)=>i && x<=right);
  if(i<0) return wall.at(-1)[1];
  const [a,z]=wall[i-1], [b,end]=wall[i];
  if(x===b&&wall[i+1]?.[0]===x)return Math.max(end,wall[i+1][1]);
  return z+(end-z)*(x-a)/(b-a);
}
// The armchair swivels away from the terminal toward the midpoint of the ports.
export const deskChair={x:2.37,z:innerZ(2.37)-1.285,bearing:14};
export function seatedView({x=0,y=0,z=0,turn=0,size=100}={}) {
  return [deskChair.x+x,1.19*size/100+y,deskChair.z+z,(deskChair.bearing+turn+360)%360,16,72];
}
export function roomName(x) {
  return deck.bays.find(b=>x<b.right)?.name ?? deck.bays.at(-1).name;
}
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function placeCamera(view) {
  let [x,y,z]=view;
  x=clamp(x,leftEnd+.26,bathOuter-.09);
  y=clamp(y,.43,maxEye);
  for(const p of deck.passages) {
    if(Math.abs(x-p.x)<.26 && (z<p.from+.09||z>p.to-.09||y>p.height-.09))
      x=p.x+(x<p.x?-.26:.26);
  }
  z=clamp(z,frontZ(x,y)+.21,innerZ(x)-.16);
  const {shower,head}=washroomPlan;
  if(x>bathStart&&z<shower.face+.1){
    // Once through the opening, slide along the jambs or the return
    // instead of snapping back out into the middle of the room.
    const inside=z<shower.face,margin=inside?0:.1;
    const half=shower.opening/2,dx=x-shower.x;
    if(x>=shower.right+margin){
      x=Math.max(x,shower.right+.1);
      z=Math.max(z,head.wall+.13);
    } else if(Math.abs(dx)<=half-margin&&y<=shower.ceiling-margin){
      x=shower.x+clamp(dx,.1-half,half-.1);
      y=Math.min(y,shower.ceiling-.1);
      const rear=-Math.sqrt(shower.liner**2-(x-shower.x)**2);
      z=Math.max(z,shower.z+shower.liningZ(rear,y)+.13);
    } else z=shower.face+.1;
  }
  view.splice(0,3,x,y,z);
}
// Resolve each axis separately so walking into a wall slides along it.
// Small steps keep the mouse wheel from tunnelling through a partition.
export function walk(view,dx,dy,dz) {
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dy,dz)/.07));
  for(let i=0;i<n;i++) {
    const [x,y,z]=view;
    view[0]+=dx/n;
    placeCamera(view);
    if(Math.abs(x-view[0])>.08) view[0]=x;
    view[1]+=dy/n; view[2]+=dz/n;
    placeCamera(view);
    if(Math.abs(view[0]-x)>.08) view.splice(0,3,x,y,z);
  }
}

// [X, eye height, Z, clockwise bearing, pitch, vertical field of view].
// The last value in each entry names the closest supplied still.
export const views = [
  ['Main windows',[livingX,1.41,2.07,0,-2,52],'window'],
  ['Glass table',[2.056,1.181,.18,35,-14,51],'window'],
  ['Writing desk',[4.146,1.391,-.324,226,-11,55],'wall2'],
  ['Entrance',[.402,1.315,.83,92,-5,46],'room10-entrance'],
  ['Corner cabinet',[3.015,1.342,.284,133,-11,48],'room10-entrance'],
  ['Through rooms',[-.987,1.311,.828,90,-6,50],'room'],
  ['Sitting room',[.048,1.38,1.777,358,0,58],'midroom1'],
  ['Chair and table',[-.927,1.062,.606,67,-17,50],'room'],
  ['Second door',[.024,1.268,-1.275,182,-5,57],'midroom2'],
  ['Bedroom 1',[-2.016,1.391,1.825,346,-8,59],'room12-bed'],
  ['Bed windows',[-2.36,1.404,1.055,356,0,78],'bedroom1-1'],
  ['Bedside',[-3.428,1.134,.052,50,-12,60],'room11-bed'],
  ['Terminal',[-1.848,1.302,.335,270,-5,52],'room12-bed'],
  ['Wardrobe',[-1.956,1.437,1.076,271,-7,63],'bedroom1-4'],
  ['Recliner',[-2.611,1.32,-.122,183,-12,63],'bedroom1-3'],
  ['Bedroom exit',[-3.49,1.346,.928,84,-3,62],'bedroom1-2'],
  ['Bedroom 2 entry',[3.212,1.379,.639,93,-4,55],'bedroom2-1'],
  ['Bedroom 2',[6.16,1.404,1.055,4,0,78],'bedroom2-2'],
  ['Reading corner',[6.46,1.32,-.122,177,-12,63],'bedroom2-4'],
  ['Bath entrance',[5.392,1.384,.87,100,-1,43],'bedroom2-3'],
  ['Vanity',[8.135,1.362,1.47,97,-8,70],'bedroom2-3'],
  ['Sonic shower',[8.985,1.194,2.194,357,-3,73],'layout'],
  ['Bathroom',[8.24,1.384,.739,128,-7,75],'bedroom2-3'],
  ['Head',[headX-.128,1.268,1.126,5,-29,64],'layout'],
  ['Bed surround',[-3.033,1.088,.916,32,12,74],'bedroom1-2'],
  ['Ceiling',[2.115,1.018,-.966,157,42,83],'midroom2'],
  ['Desk terminal',[2.145,1.485,1.365,195,-46,55],'room10-entrance'],
  ['Louver detail',[-3.047,1.43,.933,134,-2,64],'bedroom1-3'],
  ['Shower ceiling',[stallX,1.406,fixtureZ+.241,0,74,72],'layout'],
  ['Chair view',seatedView(),'window']
];

export const lights = {
  light:['Interior light',5,150,1,25,'%'],
  cove:['Window lights',0,150,1,25,'%'],
  stars:['Starlight',0,140,1,88,'%']
};
export const doors = {main:'Main entry',sitting:'Sitting room',shower:'Shower screen'};
export const placement = {
  x:['Right',-20,20,.01,0,' m'], z:['Inboard',-8,8,.01,0,' m'], y:['Height',-2,2.6,.01,0,' m'],
  turn:['Rotation',-180,180,1,0,'°'], size:['Scale',25,200,1,100,'%']
};
export const cameraRules = {1:['Eye height',.43,maxEye,.01,1.45,' m'],5:['Field of view',25,92,1,46,'°']};
export function controls(rules,values={}) {
  const options={};
  for(const [key,[,lo,hi,,fallback]] of Object.entries(rules)) {
    const n=Object.hasOwn(values,key)?values[key]:fallback;
    if(!Number.isFinite(n)||n<lo||n>hi) throw Error('Check the value of '+key+'.');
    options[key]=n;
  }
  return options;
}
export function layoutFor(names,data={crusher:1}) {
  if(data?.crusher!==1) throw Error('Choose a Crusher layout.');
  const view=data.view??views[0][1];
  if(!Array.isArray(view)||view.length!==6||!view.every(Number.isFinite) ||
    view[0]<-7.3||view[0]>13.44||Math.abs(view[2])>4||Math.abs(view[4])>88)
    throw Error('Invalid camera.');
  // Older layouts allowed a higher eye position. Clamp those under the new ceiling.
  const pose=[...view];
  if(pose[1]>maxEye&&pose[1]<=2.48)pose[1]=maxEye;
  controls(cameraRules,pose);
  const layout={crusher:1,view:pose,lights:controls(lights,data.lights),doors:{},objects:{}};
  placeCamera(layout.view);
  for(const key of Object.keys(doors)) {
    const value=data.doors?.[key]??(key==='shower');
    if(typeof value!=='boolean') throw Error('Invalid door setting.');
    layout.doors[key]=value;
  }
  for(const name of names) {
    const item=data.objects?.[name];
    layout.objects[name]={...controls(placement,item),hidden:item?.hidden===true};
  }
  return layout;
}

// Keep angles unwrapped through the turns. Each crossing passes through
// the opening at walking height, including during timeline scrubbing.
const route=[
  [0,...views[0][1]],[3,livingX,1.363,.732,0,-4,54],[7,livingX,1.41,.11,123,-7,55],
  [10,3.98,1.396,.682,95,-5,57],[13,5.693,1.317,.864,63,-5,61],
  [16,6.47,1.282,1.027,4,-7,64],[20,6.64,1.363,1.119,94,-6,57],
  [23,8.165,1.353,1.326,101,-8,70],[27,9.015,1.234,2.092,-4,-4,76],
  [30,8.904,1.396,1.54,-82,-5,61],[33,7.14,1.393,1.17,-133,-8,62],
  [36,6.235,1.432,.734,-92,-4,58],[40,3.637,1.415,.647,-118,-13,58],
  [42,2.369,1.415,-.105,-134,-9,62],[43,1.871,1.41,.271,-136,-6,62],
  [44,1.61,1.405,.72,-103,-6,60],[46,.545,1.405,.867,-84,-7,57],
  [49,.02,1.411,1.108,0,-5,58],[53,-.07,1.415,.659,-99,-5,60],
  [56,-1.858,1.419,.824,-109,-8,61],[59,-2.617,1.405,.294,-179,-9,64],
  [62,-2.52,1.366,.836,-91,-6,62],[66,-2.36,1.404,1.055,-4,0,78],
  [68,-2.36,1.404,1.055,-4,0,78]
];
export const tourDuration=route.at(-1)[0];
export function tourPose(time) {
  const t=clamp(time,0,tourDuration);
  const i=route.findIndex(([end],i)=>i && end>=t);
  const a=route[i-1],b=route[i],s=(t-a[0])/(b[0]-a[0]);
  const pose=a.slice(1).map((value,j)=>{
    const k=j+1, p=route[Math.max(0,i-2)][k],q=route[Math.min(route.length-1,i+1)][k];
    return value+(b[k]-value)*s*s*(3-2*s)+.5*s*(1-s)*((1-s)*(b[k]-p)-s*(q-value));
  });
  pose[3]=(pose[3]+360)%360;
  return pose;
}
