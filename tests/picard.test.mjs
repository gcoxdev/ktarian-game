import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Script } from 'node:vm';
import { buildPicardLab } from '../scripts/embed-picard.mjs';
import { panoramaRay, surveys } from '../scene-lab/src/picard/panorama.mjs';
import { bridgeX, chapters, confine, credenza, duration, headsetRest, pickupPose, seat, views, walls, officeFloor, wallByName, statueTableOutline, inAlcove, privacyOpening, washroom } from '../scene-lab/src/picard/plan.mjs';

test('the ready room, local headset and controls ship in one up-to-date offline file',async()=>{
  const file=await readFile(new URL('../scene-lab/picard-lab.html',import.meta.url),'utf8');
  assert.ok(file===buildPicardLab(),'Run node scripts/embed-picard.mjs');
  assert.ok(file.includes('var THREE=')&&file.includes('function makeRisaHeadset('));
  assert.ok(!/<script[^>]*\bsrc=|^\s*import\s/m.test(file));
  const source=file.split('<script type="module">')[1].split('</script>')[0];
  new Script('(async()=>{'+source.replace(/^export /gm,'')+'})()', {filename:'picard-lab.html'});
  assert.ok(!/\bfetch\s*\(/.test(source));
  const game=JSON.parse(file.split('<script id="gameSource" type="application/json">')[1].split('</script>')[0]);
  assert.ok(game.includes('<html lang="en" data-game-layer>'));
  assert.ok(game.includes('var THREE=parent.THREE'));
  assert.ok(!/<script[^>]*\bsrc=|^\s*import\s/m.test(game));
  assert.ok(source.includes("layer.dataset.previewLevel=startLevel"));
  assert.ok(game.includes('state.scoreEligible = startLevel === 1'));
});

test('the statue case follows the wall and its straight front aligns with the sofa',()=>{
  const wall=wallByName.lounge;
  for(const inset of [0,.005,.019,.036,.053]){
    const outline=statueTableOutline(inset);
    const [left,front]=outline[0],[right,end]=outline.at(-1);
    assert.equal(front,end);
    assert.ok(right-left>.5&&Math.abs(front+inset-.88)<.01);
    for(const [x,z] of outline){
      assert.ok(x<-.98-inset);
      const px=wall.x+x*wall.nz+z*wall.nx,pz=wall.z-x*wall.nx+z*wall.nz;
      for(const [i,[a,b]] of officeFloor.entries()){
        const [u,v]=officeFloor[(i+1)%officeFloor.length],dx=u-a,dz=v-b;
        const t=Math.max(0,Math.min(1,((px-a)*dx+(pz-b)*dz)/(dx*dx+dz*dz)));
        assert.ok(Math.hypot(px-a-t*dx,pz-b-t*dz)>.032+inset);
      }
    }
  }
});

test('all camera views and floor plan clicks stay inside the curved perimeter',()=>{
  function inside(x,z){
    let crossings=0;
    for(let i=0;i<officeFloor.length;i++){
      const [a,b]=officeFloor[i],[u,v]=officeFloor[(i+1)%officeFloor.length];
      const dx=u-a,dz=v-b;
      if((b>z)!==(v>z)&&x<a+dx*(z-b)/dz)crossings++;
      const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
      assert.ok(Math.hypot(x-a-t*dx,z-b-t*dz)>=.1199,'clearance at '+[x,z,i]);
    }
    assert.equal(crossings%2,1);
  }
  for(const [,[x,,z]] of views)inside(x,z);
  for(let x=-8;x<=8;x+=.25)for(let z=-8;z<=8;z+=.25)inside(...confine(x,z));
  assert.deepEqual(confine(.8,-2.71),[.8,-2.71]);
});

test('the five reference positions and openings fit the ready room',()=>{
  const {bridge,port,alcove}=wallByName;
  assert.ok(Math.abs(bridgeX-bridge.x)+.56<bridge.length/2);
  assert.ok(.206+.37<port.length/2&&alcove.length>1.1);
  assert.deepEqual(views.map(v=>v[4]).filter(Boolean).sort(),['00','01','02','03','04']);
  assert.ok(wallByName.tank.z<port.z&&wallByName.tank.z>alcove.z);
});

test('the seated view sweeps the office under the new wearer before reaching the shelf',()=>{
  assert.equal(pickupPose(0).blink,0);
  for(const time of [.16,.21,.26])assert.equal(pickupPose(time).blink,1);
  assert.equal(pickupPose(.54).blink,0);
  assert.ok(Math.abs(pickupPose(.54).yaw)<10);
  assert.ok(pickupPose(7.5).yaw<-170);
  assert.equal(pickupPose(6.8).lift,0);
  const [x,y,z]=headsetRest;
  assert.equal(y,credenza.top);
  assert.ok(z>seat[2]&&y<seat[1]);
  const localX=(x-credenza.x)*Math.cos(credenza.yaw)-(z-credenza.z)*Math.sin(credenza.yaw);
  assert.ok(localX>-.32&&localX<-.2,'clear of the green and pale specimens');
  const reach=pickupPose(7.06);
  assert.ok(reach.yaw<reach.chairYaw);
  assert.ok(reach.eye[2]>seat[2]&&reach.eye[1]<seat[1]);
  assert.ok(Math.abs(reach.eye[0]+Math.tan(reach.yaw*Math.PI/180)*(reach.eye[2]-z)-x)<.015);
});

test('the headset fits during the turn and fires when the door faces the wearer',()=>{
  const take=pickupPose(7.7);
  assert.ok(take.lift>0&&take.lift<1);
  const end=pickupPose(duration);
  for(const t of [8.4,9,9.8]){
    const carry=pickupPose(t);
    assert.equal(carry.lift,1);
    assert.equal(carry.fit+carry.ray+carry.flash,0);
    assert.ok(carry.yaw>end.yaw);
  }
  assert.ok(pickupPose(10.65).fit>0&&pickupPose(10.65).fit<1);
  const beam=pickupPose(14.95);
  assert.equal(beam.fit,1);assert.equal(beam.ray,1);assert.equal(beam.flash,1);
  assert.equal(end.opacity+end.blink+end.flash,0);
  assert.deepEqual(end.eye,seat);
  assert.ok(Math.abs(seat[0]+Math.tan(end.yaw*Math.PI/180)*(seat[2]-walls[1].z)-bridgeX)<1e-6);
  assert.deepEqual(pickupPose(duration+5),end);
});

test('scrubbing the pickup in either direction preserves continuous poses and phase ordering',()=>{
  assert.equal(chapters[0][1],0);assert.equal(chapters.at(-1)[1],duration);
  const frames=Array.from({length:duration*60+1},(_,i)=>pickupPose(i/60));
  const last=frames.at(-1);
  for(let i=frames.length-1;i>0;i--){
    const p=frames[i],prior=frames[i-1];
    assert.deepEqual(p,pickupPose(i/60));
    for(const value of [p.lift,p.fit,p.opacity,p.ray,p.flash,p.blink,p.light])assert.ok(value>=0&&value<=1);
    assert.ok(p.lift>=prior.lift&&p.fit>=prior.fit&&p.opacity<=prior.opacity);
    if(p.fit>0)assert.equal(p.lift,1);
    if(p.ray>0){
      assert.equal(p.chairYaw,last.yaw);
      assert.equal(p.yaw,last.yaw);
    }
    if(p.ray>0||p.flash>0)assert.equal(p.fit,1);
    assert.ok(Math.abs(p.yaw-prior.yaw)<1);
    assert.ok(Math.abs(p.chairYaw-p.yaw)<13);
    assert.ok(Math.abs(p.pitch-prior.pitch)<.3);
    assert.ok(Math.hypot(...p.eye.map((n,k)=>n-prior.eye[k]))<.004);
  }
});

test('panorama clicks preserve heading and height across display sizes',()=>{
  const ratio=2496/768;
  for(const [index,[eye,yaw]] of surveys.entries()){
    assert.deepEqual(confine(eye[0],eye[2]),[eye[0],eye[2]]);
    for(const width of [.5,1.6,ratio,4]){
      const centre=panoramaRay(index,.5,.5,width);
      assert.deepEqual(centre.eye,eye);
      assert.equal(centre.yaw,yaw);
      assert.equal(centre.pitch,0);
      const dx=.25*Math.min(1,ratio/width);
      assert.ok(Math.abs(panoramaRay(index,.5+dx,.5,width).yaw-yaw-90)<1e-7);
      const dy=.25*Math.min(1,width/ratio);
      const target=panoramaRay(index,.5,.5-dy,width);
      assert.ok(Math.abs(Math.tan(target.pitch*Math.PI/180)-Math.PI/(2*ratio))<1e-7);
    }
    assert.equal(panoramaRay(index,.5,.01,1.6),null);
    assert.equal(panoramaRay(index,.01,.5,4),null);
  }
});

test('the bridge door and aquarium line up across the five reference angles',()=>{
  // Approximate horizontal centres on 1420 px reference previews. The
  // bridge doorway straddles the wraparound seam in the first panorama.
  const {tank,bridge}=wallByName;
  for(const [x,z,columns] of [
    [bridgeX,bridge.z,[10,244,1250,978,663]],
    [tank.x+tank.nx*.361,tank.z+tank.nz*.361,[578,611,444,81,982]]
  ]){
    for(const [i,column] of columns.entries()){
      const {eye,yaw}=panoramaRay(i,column/1420,.5,3.25);
      const bearing=Math.atan2(x-eye[0],eye[2]-z)*180/Math.PI;
      assert.ok(Math.abs((bearing-yaw+540)%360-180)<6);
    }
  }
});

test('the replicator and its side recess are reachable through the existing doorway',()=>{
  const {x,z,nx,nz}=wallByName.alcove;
  const local=(u,v)=>[x+nz*u+nx*v,z-nx*u+nz*v];
  for(let i=0;i<24;i++){
    const entry=local(0,.3-.048*i);
    const recess=local(.042*i,-.67);
    assert.deepEqual(confine(...entry),entry);
    assert.deepEqual(confine(...recess),recess);
  }
  const behind=local(-.72,-.67);
  assert.notDeepEqual(confine(...behind),behind);
});

test('the privacy screen conceals the washroom and clears its doorway on approach',()=>{
  for(const [[x,,z]] of surveys)assert.equal(privacyOpening(x,z),0);
  for(const [name,[x,,z]] of views){
    if(name==='Replicator'||name==='Washroom')assert.equal(privacyOpening(x,z),1);
  }
  for(const offset of [-.256,0,.256]){
    for(let i=0;i<=32;i++){
      const u=i*.041;
      const [x,,z]=inAlcove(u,0,washroom.centre+offset);
      assert.deepEqual(confine(x,z),[x,z]);
      if(Math.abs(u-washroom.door)<.25)assert.equal(privacyOpening(x,z),1);
    }
  }
});
