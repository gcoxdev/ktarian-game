import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { visits, visitForLevel, visitPose, entryBlink, exitBlink, struggle, storyLens } from '../scene-lab/src/story/sequence.mjs';
import { deck as quarters, deskChair } from '../scene-lab/src/crusher/plan.mjs';
import { toBridge, bridgeFloor, commandZ, commandY, bridgeBearing } from '../scene-lab/src/picard/bridge-plan.mjs';
import { doorLight, chessSeat, dining } from '../scene-lab/src/ten-forward/plan.mjs';
import { liftTransitionSeconds } from '../scene-lab/src/turbolift/turbolift.mjs';
import { headsetStart } from '../scene-lab/src/risa/opening.mjs';
import { readRoomLayout } from '../scene-lab/src/risa/settings.mjs';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' ≠ '+b);

test('offline launchers redirect and link to the matching game preview', async () => {
  for (const [path, preview] of [
    ['scene-lab/cone-lab.html', 'cones'],
    ['scene-lab/turbolift.html', 'lift'],
    ['scene-lab/walkthroughs.html', 'scenes']
  ]) {
    const page = new URL('../' + path, import.meta.url);
    const html = await readFile(page, 'utf8');
    const expected = new URL('../index.html?preview=' + preview, import.meta.url);
    for (const pattern of [/http-equiv="refresh" content="0; url=([^"]+)"/, /href="([^"]+)"/]) {
      const link = html.match(pattern);
      assert.ok(link, path);
      assert.equal(new URL(link[1], page).href, expected.href, path);
    }
  }
});

test('each level boundary has exactly one intro and a playable review interval',()=>{
  assert.deepEqual(visits.map(v=>[v.range,v.id]),[
    ['1–12','risa'],['13–24','quarters'],['25–36','office'],
    ['37–46','lounge'],['47','lift'],['48+','bridge']
  ]);
  for (const [i,v] of visits.entries()) {
    assert.equal(visitForLevel(v.level),v);
    assert.equal(visitForLevel((visits[i+1]?.level??10000)-1),v);
    assert.ok(v.live<=v.stop && v.stop<v.end);
    for(const [j,[,time]] of v.beats.entries()){
      assert.ok(time>=0 && time<v.end);
      if(j)assert.ok(time>v.beats[j-1][1]);
    }
  }
  assert.equal(visits[0].live,headsetStart+readRoomLayout([]).headset.duration);
  assert.equal(visits[4].end,2*liftTransitionSeconds+5+.46);
  assert.deepEqual(visits.filter(v=>!v.live).map(v=>v.id),['lounge']);
  assert.equal(entryBlink(0),1);
  assert.equal(entryBlink(.5),0);
  assert.equal(exitBlink(0),0);
  assert.equal(exitBlink(.45),1);
});

test('Crusher tour clears all four partitions both ways before sitting and zooming to the stars',()=>{
  const crossings=[];
  let previous=visitPose('quarters',0).eye[0];
  for(let i=1;i<=49*60;i++){
    const {eye:[x,h,z]}=visitPose('quarters',i/60);
    for(const [n,p] of quarters.passages.entries()){
      if(Math.abs(p.x-x)<quarters.partition/2+.04){
        assert.ok(z>p.from+.08 && z<p.to-.08 && h<p.height);
      }
      if((previous<p.x)!==(x<p.x))crossings.push(n);
    }
    previous=x;
  }
  assert.deepEqual(crossings,[2,3,3,2,1,0,0,1]);
  assert.ok(visitPose('quarters',8.9).yaw>50,'already turning toward the bathroom');
  const corner=visitPose('quarters',29.2);
  assert.ok(corner.yaw<-180 && corner.eye[0]<-2.3,'look left toward the flower pedestal and louver');
  assert.ok(Math.abs(visitPose('quarters',32.55).yaw)<3,'return to the bed');
  assert.deepEqual(visitPose('quarters',42).eye,[deskChair.x,1.19,deskChair.z]);
  assert.equal(visitPose('quarters',45).headset,1);
  assert.deepEqual(visitPose('quarters',48.85).eye,visitPose('quarters',49).eye);
  assert.equal(visitPose('quarters',48.85).fov,visitPose('quarters',49).fov);
  assert.ok(visitPose('quarters',49).fov<visitPose('quarters',45).fov/3);
});

test('ready room swivel continues left through pickup and fit, firing only back at the door',()=>{
  const start=visitPose('office',0);
  let prev=start;
  for(let i=1;i<=16*60;i++){
    const p=visitPose('office',i/60);
    assert.ok(p.yaw<=prev.yaw && p.chairYaw<=prev.chairYaw);
    if(i>120&&i<=780)near(prev.yaw-p.yaw,360/(12.58*60));
    if(p.fit>0)assert.equal(p.lift,1);
    if(p.ray>0)near(p.yaw,start.yaw-360);
    prev=p;
  }
  near(prev.yaw,start.yaw-360);
  assert.equal(prev.opacity,0);
  assert.equal(visitPose('office',14.95).flash,1);
});

test('Ten Forward holds the chair shot, then frames the opposite light on the upper third',()=>{
  const chair=visitPose('lounge',10.48);
  const far=dining.spacing/2+dining.offset;
  near(chair.yaw,Math.atan2(far-chair.eye[0],chair.eye[2]-dining.z)*180/Math.PI);
  assert.ok(chair.pitch<-15);
  for(let i=21*60;i<=26*60;i++){
    const {eye:[x,,z]}=visitPose('lounge',i/60);
    if(x>.72&&x<3.1)assert.ok(z<dining.z-1.1);
  }
  assert.deepEqual(visitPose('lounge',26.6).eye,chessSeat);
  assert.deepEqual(chair,visitPose('lounge',20.48));
  for(const aspect of [9/16,1,4/3,16/9,21/9]){
    const {eye:[x,y,z],yaw,pitch,fov}=visitPose('lounge',30,aspect);
    const dx=doorLight[0]-x,dz=doorLight[1]-z;
    const r=Math.PI/180;
    near(Math.cos(yaw*r)*dx+Math.sin(yaw*r)*dz,0);
    const elevation=Math.atan2(2.746-y,Math.hypot(dx,dz));
    near(.5-.5*Math.tan(elevation-pitch*r)/Math.tan(storyLens(fov,aspect)*r/2),1/3);
  }
});

test('bridge walk follows the port ramp, turns into the well and sits at the captain’s station',()=>{
  const shot=t=>{
    const {eye:[a,y,b],yaw,pitch}=visitPose('bridge',t);
    const [x,z]=toBridge(a,b);
    return {x,y,z,yaw:yaw+bridgeBearing,pitch};
  };
  for(const id of ['bridge','lounge','quarters']){
    assert.equal(visitPose(id,0).door,0);
    assert.equal(visitPose(id,2).door,1);
    assert.equal(visitPose(id,5).door,0);
  }
  for(let i=3*60;i<=9*60;i++){
    const {x,y,z}=shot(i/60);
    assert.ok(x<-2.6);
    near(y-bridgeFloor(x,z),1.55);
  }
  assert.ok(shot(4.3).yaw>shot(0).yaw && shot(7.4).yaw<shot(4.3).yaw);
  for(let i=445;i<980;i++)assert.ok(shot(i/60).yaw>=shot((i-1)/60).yaw);
  const seated=shot(16.5);
  near(seated.x,0);near(seated.z,commandZ-.112);near(seated.y,commandY+1.212);
  near(seated.yaw,360);
  assert.ok(shot(28).pitch>seated.pitch+30);
  assert.equal(struggle(16.5),0);
  for(const t of [18,20,23,25.31])assert.equal(struggle(t),1);
  for(const t of [19.1,21.79,24.03])assert.ok(struggle(t)>.7 && struggle(t)<.9);
  const bridge=visitForLevel(48);
  const open=bridge.beats.find(([name])=>name==='Open')[1];
  assert.equal(visitPose('bridge',.9).door,0);
  assert.equal(struggle(open),0);
  assert.ok(struggle(open-.01)>0);
  near(bridge.live-open,2);
  assert.ok(shot(open+1).pitch>seated.pitch && shot(bridge.live).pitch>shot(open+1).pitch);
  assert.ok(bridge.live<bridge.stop);
});
