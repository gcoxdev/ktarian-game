import test from 'node:test';
import assert from 'node:assert/strict';
import { geometryStudio } from './scene-studio.mjs';
import { makeBridge } from '../picard/bridge.mjs';
import { bridgeX, officeFloor, wallByName } from '../picard/plan.mjs';
import { panoramaRay } from '../picard/panorama.mjs';
import { readyDoor, toOffice, toBridge, bridgeViews, bridgeSurveys, threshold, connectedPoint,
  bridgeFloor, ramp, aftRise, crossingTime, crossingPose, bridgeBearing, onBridge, onDeck,
  forwardPort, rail, rampStart, railStart, wellFloor, wellWidth, aftSection, aftDepth, aftJoints, aftRoles, officerPose, wingPose, wingDepth, commandY, commandZ, aftArc, aftJamb,
  bulwark, readyLobby, escapeLobby, conferenceLobby, liftLobby, leafInset, viewerWidth, viewerDepth } from '../picard/bridge-plan.mjs';

test('the shared doorway meets both floors and prevents walking through closed panels',()=>{
  const z=wallByName.bridge.z;
  const [x,y,end]=toOffice(readyDoor.x,0,readyDoor.z);
  assert.ok(Math.abs(x-bridgeX)<1e-6);
  assert.equal(y,0);
  assert.ok(Math.abs(end-threshold)<1e-6);
  assert.equal(bridgeFloor(readyDoor.x,readyDoor.z),0);
  const centre=(z+threshold)/2;
  for(const [dx,open] of [[0,0],[.36,.5],[.56,1]]){
    assert.ok(connectedPoint(x+dx,centre,z,open)[1]>z);
    assert.ok(connectedPoint(x+dx,centre,threshold,open)[1]<threshold);
  }
  for(let i=0;i<=40;i++){
    const a=z+.3-i*.028;
    for(const direction of [-1,1]){
      const [u,v]=connectedPoint(x,a,a+direction*.028,1);
      assert.ok(Math.hypot(x-u,a-v)<1e-9);
    }
  }
});

test('the walking tour clears the doorway, helm and tactical rail in both directions',()=>{
  for(const direction of [true,false]){
    let prior=crossingPose(0,direction),crossed=false;
    assert.equal(prior.opening,0);
    for(let i=1;i<=576;i++){
      const pose=crossingPose(i*crossingTime/576,direction);
      const [x,y,z]=pose.eye,[u,v]=toBridge(x,z);
      assert.ok(Math.hypot(...pose.eye.map((a,j)=>a-prior.eye[j]))<.031);
      assert.ok(Math.abs(prior.yaw-pose.yaw)<1.1);
      if(z<threshold+.6&&z>threshold-.19){
        assert.ok(Math.abs(x-bridgeX)<.05);
        assert.equal(pose.opening,1);
        assert.ok(y<readyDoor.height);
        crossed=true;
      }
      if(z<threshold){
        assert.ok(v<5.56);
        assert.ok(Math.abs(u)>1.67||v>3.79);
      }
      prior=pose;
    }
    assert.ok(crossed);
    assert.equal(prior.opening,0);
    assert.equal(prior.eye[2]>threshold,direction);
    assert.equal(prior.yaw,direction?-180:-bridgeBearing);
  }
});

test('the curved returns leave all six doorways straight and clear of the trim',()=>{
  const labels=[];
  for(const {outline,openings} of [readyLobby,escapeLobby,liftLobby,conferenceLobby]){
    for(const {index,label} of openings){
      labels.push(label);
      const [[x,z],[a,b],[c,d],[u,v]]=outline.slice(index-1,index+3);
      const dx=c-a,dz=d-b;
      assert.ok(Math.abs(Math.hypot(dx,dz)-readyDoor.width)<1e-8);
      for(const [s,t] of [[a-x,b-z],[u-c,v-d]]){
        assert.ok(dx*s+dz*t>.04);
        assert.ok(Math.abs(dx*t-dz*s)<1e-8);
      }
      if(label==='READY ROOM'){
        assert.ok(Math.hypot((a+c)/2-readyDoor.x,(b+d)/2-readyDoor.z)<1e-8);
      }
    }
  }
  assert.equal(labels.length,6);
});

test('both aft lobbies have a broad arch and a level floor from the last locker',()=>{
  const [x,z]=bulwark.at(-1);
  for(const {outline,openings} of [liftLobby,conferenceLobby]){
    const [a,b]=outline[0],[c,d]=outline.at(-1);
    const span=Math.hypot(c-a,d-b);
    assert.ok(span>2.1);
    assert.ok(outline.some(([u,v])=>Math.abs(u)===x&&v===z));
    for(const [u,v] of outline){
      assert.equal(bridgeFloor(u,v),aftRise);
      assert.ok(Math.abs((u-a)*(d-b)-(v-b)*(c-a))/span<1.55);
    }
    for(const {index} of openings){
      const [[u,v],[p,q]]=outline.slice(index,index+2);
      const eye=[(u+p)/2-.3*(q-v),(v+q)/2+.3*(p-u)];
      assert.deepEqual(onDeck(...eye),eye);
    }
  }
});

test('aft door labels line up with the lift, conference and Head panoramas',()=>{
  // The panorama centre headings are in office space. Compare the
  // horizontal bearings at the door seams on the 1140 px previews.
  const columns={TURBOLIFT:[[2,556],[3,221]],HEAD:[[5,276]],CONFERENCE:[[5,649],[6,448]]};
  for(const {outline,openings} of [liftLobby,conferenceLobby]){
    for(const {index,label} of openings){
      const [[a,b],[c,d]]=outline.slice(index,index+2);
      const x=(a+c)/2+leafInset*(d-b)/readyDoor.width,z=(b+d)/2-leafInset*(c-a)/readyDoor.width;
      const [u,,v]=toOffice(x,0,z);
      for(const [i,column] of columns[label]){
        const {eye,yaw}=panoramaRay(i,column/1140,.5,3.25,bridgeSurveys);
        const angle=Math.atan2(u-eye[0],eye[2]-v)*180/Math.PI;
        const error=Math.abs((angle-yaw+540)%360-180);
        assert.ok(error<4,label+' in panorama '+i+' is off by '+error+' degrees');
      }
    }
  }
});

test('the Head leaf lines up with dot 11 and the conference door faces the right edge of the viewer',()=>{
  const [[x,,z]]=bridgeSurveys[11];
  const [flightX,flightZ]=toBridge(x,z);
  const right=viewerWidth/2;
  for(const {index,label} of conferenceLobby.openings){
    const [[a,b],[c,d]]=conferenceLobby.outline.slice(index,index+2);
    const nx=(b-d)/readyDoor.width,nz=(c-a)/readyDoor.width;
    const midX=(a+c)/2,midZ=(b+d)/2;
    if(label==='HEAD'){
      // The seam sits behind the jambs by the depth of the reveal.
      const distance=(midX-flightX)*nx+(midZ-flightZ)*nz;
      assert.ok(Math.abs(distance-leafInset)<1e-8);
    }else{
      const forward=(viewerDepth(right)-midZ)/nz;
      assert.ok(forward>0);
      assert.ok(Math.abs(midX+nx*forward-right)<1e-8);
    }
  }
});

test('the landing hooks behind the lockers and the lift sits close to its arch',()=>{
  const {index}=conferenceLobby.openings.find(o=>o.label==='HEAD');
  const [[x,z],[u,v]]=conferenceLobby.outline.slice(index,index+2);
  const [locker,landing]=bulwark.at(-1);
  assert.ok(u>x&&x>locker&&z<landing&&v>landing);
  // Walk past the lockers before turning around the return to face the Head.
  for(const [a,b] of [[3.63,landing],[3.95,8.63],[4.56,8.733],[4.932,8.59],[5.32,8.41]]){
    assert.deepEqual(onDeck(a,b),[a,b]);
    assert.equal(bridgeFloor(a,b),aftRise);
  }
  const {outline,openings}=liftLobby;
  const [[p,q],[r,s]]=outline.slice(openings[0].index,openings[0].index+2);
  const angle=Math.atan2(q-s,p-r)*180/Math.PI;
  assert.ok(angle>45&&angle<54);
  const [a,b]=outline[0],[c,d]=outline.at(-1);
  const depth=(((p+r)/2-a)*(d-b)-((q+s)/2-b)*(c-a))/Math.hypot(c-a,d-b);
  assert.ok(depth>.35&&depth<.62);
});

test('the aisles start climbing by the forward doors and the command floor descends smoothly',()=>{
  assert.equal(rampStart,bulwark[0][1]);
  assert.ok(ramp(railStart)>.15);
  assert.equal(bridgeFloor(0,railStart),0);
  assert.ok(commandY<0);
  assert.equal(bridgeFloor(0,7.31),commandY);
  function checkGrade(x,end,limit,change){
    const step=.04;
    let h=0,grade=0;
    for(let z=3;z<=end;z+=step){
      const next=bridgeFloor(x,z);
      const slope=(next-h)/step;
      assert.ok(slope*Math.sign(limit)>=0&&Math.abs(slope)<Math.abs(limit));
      assert.ok(Math.abs(slope-grade)<change);
      grade=slope;
      h=next;
    }
    assert.equal(h,limit>0?aftRise:commandY);
  }
  checkGrade(0,commandZ,-.17,.021);
  for(const sign of [-1,1]){
    checkGrade(3.3*sign,10,.13,.014);
    checkGrade(2.75*sign,10,.15,.02);
  }
});

test('all bridge cameras and 14 numbered panorama rays are on the bridge deck',()=>{
  assert.equal(bridgeSurveys.length,14);
  for(const [name,[x,,z]] of bridgeViews){
    assert.ok(onBridge(x,z),name);
    assert.deepEqual(connectedPoint(x,z,z,0),[x,z]);
  }
  for(const [i,[eye,yaw]] of bridgeSurveys.entries()){
    const id=String(i).padStart(2,'0');
    assert.deepEqual(bridgeViews.find(v=>v[4]===id)[1],eye);
    const ray=panoramaRay(i,.5,.5,1.5,bridgeSurveys);
    assert.deepEqual(ray.eye,eye);
    assert.equal(ray.yaw,yaw);
  }
});

test('the oblique forward bay mates with the whole office opening',()=>{
  for(const [x,z] of forwardPort.slice(2,4)){
    const [u,,v]=toOffice(x,0,z);
    assert.ok(Math.abs(v-threshold)<1e-8);
    assert.ok(Math.abs(u-bridgeX)>readyDoor.width/2);
  }
  const [a,b,c]=forwardPort.slice(1);
  assert.ok(Math.abs((a[0]-b[0])*(c[0]-b[0])+(a[1]-b[1])*(c[1]-b[1]))<1e-8);
  for(const [x,,z] of bridgeSurveys.map(([eye])=>eye)){
    const [u,v]=toBridge(x,z),[px,,pz]=toOffice(u,0,v);
    assert.ok(Math.hypot(x-px,z-pz)<1e-8);
  }
});

test('the rail tips meet the level deck and the ramps follow the outside of the horseshoe',()=>{
  assert.equal(ramp(rampStart),0);
  assert.equal(ramp(railStart,wellWidth(railStart)),0);
  assert.ok(wellWidth(rail.centre)>wellWidth(railStart));
  for(let i=1;i<90;i++){
    const z=railStart+(rail.centre+rail.length-railStart)*i/90;
    const width=wellWidth(z);
    for(const side of [-1,1]){
      assert.equal(bridgeFloor(side*(width-.001),z),wellFloor(z));
      assert.equal(bridgeFloor(side*(width+.001),z),ramp(z,width+.001));
    }
  }
});

test('walking around the far side of the ready room keeps the bridge visible',()=>{
  for(const [x,z] of officeFloor)assert.equal(onBridge(x,z),false);
  let alongside=0;
  for(let x=-5.1;x<=6;x+=.16)for(let z=1;z<=12;z+=.16){
    const [a,b]=onDeck(x,z);
    if(a!==x||b!==z)continue;
    const [u,,v]=toOffice(x,0,z);
    if(v>threshold)alongside++;
    assert.equal(onBridge(u,v),true);
    const [px,pz]=connectedPoint(u,v,v,1);
    assert.ok(Math.hypot(px-u,pz-v)<1e-6);
  }
  assert.ok(alongside>0);
});

test('five equal monitor bays flare out to the two keypad pillars at the counter edge',()=>{
  assert.equal(new Set(aftRoles).size,5);
  assert.equal(aftJoints.length,aftRoles.length+1);
  const back=aftJoints.map(j=>aftSection(j,0));
  const front=aftJoints.map(j=>aftSection(j,aftDepth));
  function span(points,i){
    const [x,z]=points[i],[a,b]=points[i+1];
    return Math.hypot(x-a,z-b);
  }
  for(let i=0;i<aftRoles.length;i++){
    assert.ok(span(back,i)>.95&&Math.abs(span(back,i)-span(back,0))<1e-8);
    assert.ok(front[i][0]<front[i+1][0]&&front[i][1]<back[i][1]);
  }
  for(const side of [-1,1]){
    const index=side<0?0:4;
    assert.ok(span(front,index)>1.2*span(back,index));
    const end=side<0?0:-1;
    assert.deepEqual(front.at(end),aftJamb(side).at(end));
    assert.ok(Math.abs(front.at(end)[0])>Math.abs(back.at(end)[0]));
  }
});

test('officers face inward and the controls beside the rear bank face the command area',()=>{
  for(const side of [-1,1]){
    const [x,,z,yaw]=officerPose(side);
    assert.ok(x*Math.sin(yaw)<0&&Math.cos(yaw)<0);
    assert.ok(z<commandZ&&commandZ-z<.21);
    assert.ok(rail.centre+rail.length*Math.sqrt(1-(x/rail.width)**2)-z<1.19);
    const [[a,b],[c,d]]=aftJamb(side);
    // Inward normal of the face, in the same winding as the wall builder.
    const nx=b-d,nz=c-a;
    assert.ok(side*nx<0&&nz<0);
    assert.ok(Math.abs(nx/nz-(a+c)/(b+d-2*aftArc.centre))<.12);
  }
});

test('the console and jump seat share the curve inside the tactical rail',()=>{
  for(const side of [-1,1]){
    const [x,,z,a]=wingPose(side);
    assert.ok(z<officerPose(side)[2]&&officerPose(side)[2]-z<.25);
    for(let i=-12;i<=65;i++){
      const offset=i/100,depth=wingDepth(offset);
      const u=x+side*offset*Math.cos(a)+depth*Math.sin(a);
      const v=z-side*offset*Math.sin(a)+depth*Math.cos(a);
      assert.ok(depth>0&&Math.abs(wellWidth(v)-Math.abs(u))<1e-8);
    }
    assert.ok(wingDepth(.62)<.65*wingDepth(.16));
  }
});

async function bridgeModel(){
  const s=await geometryStudio(),{T}=s;
  const {root}=makeBridge({...s,batch:()=>{},texture:()=>new T.Texture()},s.palette.trim);
  root.updateMatrixWorld(true);
  return {root,T};
}

test('the hood and keyboard frame each monitor, with inset glass at both ends',async()=>{
  const {root,T}=await bridgeModel();
  const parts=name=>root.getObjectsByProperty('name','Aft '+name);
  const bounds=o=>new T.Box3().setFromBufferAttribute(o.geometry.attributes.position);
  const monitors=parts('monitor'),hoods=parts('hood'),keys=parts('keyboard'),lights=parts('light');
  for(const row of [monitors,hoods,keys,lights])assert.equal(row.length,5);
  for(const [i,display] of monitors.entries()){
    const monitor=bounds(display),hood=bounds(hoods[i]),keyboard=bounds(keys[i]),light=bounds(lights[i]);
    assert.ok(hood.min.y>monitor.max.y&&light.min.y>hood.max.y);
    assert.ok(keyboard.max.y<monitor.min.y);
    assert.ok(hood.min.z<monitor.min.z-.44&&light.min.z<hood.min.z);
    assert.ok(hoods[i].geometry.attributes.normal.getY(0)<-.72);
    assert.ok(keys[i].geometry.attributes.normal.getY(0)>.8);
  }
  const returns=parts('return');
  assert.equal(returns.length,2);
  for(const pane of returns){
    const normal=pane.geometry.attributes.normal,box=bounds(pane);
    assert.ok(Math.sign(box.min.x)*normal.getX(0)<-.9&&normal.getZ(0)<0);
    assert.ok(box.max.z-box.min.z>.53);
  }
});

test('the cove sweeps from the wall lights up and inward to the diffuser on every side',async()=>{
  const {root}=await bridgeModel();
  const shape=root.getObjectByName('Vault cove').geometry;
  const {position,normal}=shape.attributes;
  const stride=shape.parameters.widthSegments+1;
  let aft=false,port=false,starboard=false;
  // Track each cross-section from the wall up to the first horizontal
  // tangent. Reversing or folding a panel breaks the outward-facing normals.
  for(let i=position.count-stride;i<position.count;i++){
    const x=position.getX(i),z=position.getZ(i);
    const low=position.getY(i);
    if(z>10.5)aft=true;
    if(x<-4.2)port=true;
    if(x>4.2)starboard=true;
    assert.ok(Math.abs(normal.getY(i))<.25);
    let j=i;
    while(j>=stride&&normal.getY(j)>-.99){
      assert.ok(normal.getY(j)<0&&position.getY(j-stride)>position.getY(j));
      j-=stride;
    }
    assert.ok(normal.getY(j)<=-.99);
    assert.ok(position.getY(j)>low+.1);
    assert.ok(Math.hypot(position.getX(j)-x,position.getZ(j)-z)>.21);
  }
  assert.ok(aft&&port&&starboard);
});

test('the carpet follows the walking height at the dividers, on both ramps and under command',async()=>{
  const {root,T}=await bridgeModel();
  assert.equal(root.getObjectsByProperty('name','Sidewall seam').length,4);
  assert.equal(root.getObjectsByProperty('name','Pod divider').length,4);
  const down=new T.Vector3(0,-1,0);
  for(const x of [-3.42,-2.63,.25,2.63,3.42]){
    for(const z of [3.68,4.2,5.2,5.42,6.05,7.3,8.1]){
      const eye=new T.Vector3(...toOffice(x,bridgeFloor(x,z)+.012,z));
      // Ignore the soft, transparent contact shadows above the carpet.
      const hit=new T.Raycaster(eye,down,0,.025).intersectObject(root,true)
        .find(h=>!h.object.material.transparent);
      assert.ok(hit&&Math.abs(hit.distance-.012)<.001,`floor at ${x},${z} hit at ${hit?.distance}`);
    }
  }
});

test('the tapered wings have rounded lamp returns and the ramp rises above both jump seats',async()=>{
  const {root,T}=await bridgeModel();
  const wings=root.getObjectsByProperty('name','Wing console');
  assert.equal(wings.length,2);
  for(const desk of wings){
    const side=Math.sign(desk.position.x);
    const panes=desk.getObjectsByProperty('name','Command display');
    assert.equal(panes.length,2);
    const [low,high]=panes.map(o=>new T.Box3().setFromBufferAttribute(o.geometry.attributes.position));
    assert.ok(high.min.y>low.max.y&&high.max.z<low.min.z);
    assert.ok(high.max.x<low.max.x&&high.min.x>low.min.x);
    // Trace the actual illuminated surface from the front. It should
    // start flat, then turn progressively onto the sides of the foot.
    const direction=new T.Vector3(0,0,1).transformDirection(desk.matrixWorld);
    function lampDepth(x){
      const start=desk.localToWorld(new T.Vector3(x,.18,-.65));
      const hit=new T.Raycaster(start,direction,0,1).intersectObject(desk,true)
        .find(h=>!h.object.material.transparent);
      assert.equal(hit?.object.name,'Wing lamp');
      return hit.distance-.65;
    }
    const front=lampDepth(0);
    assert.ok(front<-.29&&front>-.33);
    for(const sign of [-1,1]){
      assert.ok(Math.abs(lampDepth(sign*.1)-front)<.001);
      const mid=lampDepth(sign*.12)-front,end=lampDepth(sign*.132)-front;
      assert.ok(mid>.002&&mid<.009&&end>2*mid&&end<.024);
    }
    const local=desk.matrixWorld.clone().invert(),p=new T.Vector3();
    for(const name of ['Wing tray','Jump seat','Jump seat arm']){
      const part=desk.getObjectByName(name),points=part.geometry.attributes.position;
      const transform=local.clone().multiply(part.matrixWorld);
      let clearance=Infinity;
      for(let i=0;i<points.count;i++){
        p.fromBufferAttribute(points,i).applyMatrix4(transform);
        clearance=Math.min(clearance,wingDepth(side*p.x)-p.z);
      }
      assert.ok(clearance>.005&&clearance<.035,name+' wall clearance '+clearance);
    }
    const seat=desk.getObjectByName('Jump seat'),positions=seat.geometry.attributes.position;
    const bridge=root.matrixWorld.clone().invert().multiply(seat.matrixWorld);
    const height=new T.Box3().setFromObject(seat).max.y;
    for(let i=0;i<positions.count;i++){
      p.fromBufferAttribute(positions,i).applyMatrix4(bridge);
      if(p.y<height-.001)continue;
      const gap=ramp(p.z,wellWidth(p.z))-height;
      assert.ok(gap>.02&&gap<.071,'ramp above cushion '+gap);
    }
  }
});
