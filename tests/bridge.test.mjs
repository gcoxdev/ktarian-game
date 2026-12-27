import test from 'node:test';
import assert from 'node:assert/strict';
import { bridgeX, officeFloor, wallByName } from '../picard/plan.mjs';
import { panoramaRay } from '../picard/panorama.mjs';
import { readyDoor, toOffice, toBridge, bridgeViews, bridgeSurveys, threshold, connectedPoint,
  bridgeFloor, ramp, aftRise, crossingTime, crossingPose, bridgeBearing, onBridge, onDeck,
  forwardPort, rail, rampStart, wellWidth, aftSection, aftJoints, aftRoles, officerPose, commandZ, aftArc, aftJamb,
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

test('the ramps climb smoothly around the level command area',()=>{
  assert.equal(bridgeFloor(0,7.31),0);
  for(const sign of [-1,1]){
    let h=0;
    for(let z=3;z<=10;z+=.04){
      const next=bridgeFloor(3.3*sign,z);
      assert.equal(next,ramp(z));
      assert.ok(next>=h&&next-h<.007);
      h=next;
    }
    assert.equal(h,aftRise);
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
  assert.ok(wellWidth(rail.centre)>wellWidth(rampStart));
  for(let i=1;i<90;i++){
    const z=rampStart+(rail.centre+rail.length-rampStart)*i/90;
    const width=wellWidth(z);
    for(const side of [-1,1]){
      assert.equal(bridgeFloor(side*(width-.001),z),0);
      assert.equal(bridgeFloor(side*(width+.001),z),ramp(z));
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

test('the aft bank has five equally wide stations and two shorter returns toward the aisle',()=>{
  assert.equal(new Set(aftRoles).size,5);
  assert.equal(aftJoints.length,aftRoles.length+3);
  for(const depth of [0,.018,.55,.61]){
    const points=aftJoints.map(j=>aftSection(j,depth));
    const spans=points.slice(1).map(([x,z],i)=>{
      const [a,b]=points[i];
      assert.ok(x>a);
      return Math.hypot(x-a,z-b);
    });
    const [left,right]=[points[0],points.at(-1)];
    assert.equal(left[0],-right[0]);
    assert.equal(left[1],right[1]);
    assert.ok(left[1]<points[1][1]&&right[1]<points.at(-2)[1]);
    assert.ok(spans[0]<spans[1]&&spans.at(-1)<spans.at(-2));
    for(const width of spans.slice(1,-1))assert.ok(Math.abs(width-spans[1])<1e-8);
  }
});

test('officers face inward and the controls beside the rear bank face the command area',()=>{
  for(const side of [-1,1]){
    const [x,,z,yaw]=officerPose(side);
    assert.ok(x*Math.sin(yaw)<0&&Math.cos(yaw)<0);
    assert.ok(z<commandZ);
    assert.ok(rail.centre+rail.length*Math.sqrt(1-(x/rail.width)**2)-z<1.19);
    const [[a,b],[c,d]]=aftJamb(side);
    // Inward normal of the face, in the same winding as the wall builder.
    const nx=b-d,nz=c-a;
    assert.ok(side*nx<0&&nz<0);
    assert.ok(Math.abs(nx/nz-(a+c)/(b+d-2*aftArc.centre))<.12);
  }
});
