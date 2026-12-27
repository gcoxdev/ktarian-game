import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Script } from 'node:vm';
import { buildCrusherLab } from '../scripts/embed-crusher.mjs';
import {
  deck, views, tourDuration, tourPose, placeCamera, walk, roomName,
  frontZ, hullYaw, hullZ, coveProfile, washroomPlan, innerZ, layoutFor, leftEnd, rightEnd,
  deskChair, seatedView, inboardProfile, cameraRules
} from '../scene-lab/src/crusher/plan.mjs';

test('the portable quarters lab includes the latest sources and runs without a server', async () => {
  const lab=await readFile(new URL('../scene-lab/crusher-lab.html',import.meta.url),'utf8');
  assert.ok(lab===buildCrusherLab(),'Run node scripts/embed-crusher.mjs');
  assert.ok(lab.includes('var THREE='));
  assert.ok(!/<script[^>]*\bsrc=|^\s*import\s/m.test(lab));
  // Parse the combined sources without executing the browser-only setup.
  const source=lab.split('<script type="module">')[1].split('</script>')[0];
  new Script(source.replace(/^export /gm,''),{filename:'crusher-lab.html'});
  // The bundled Three.js library includes its own unused network loaders.
  assert.ok(!/\bfetch\s*\(/.test(source));
  assert.ok(lab.includes('function furnishCabin('));
  assert.ok(!lab.includes('id="gameSource"'));
});

test('five connected rooms follow the sketch with seven windows and opposing bedroom bevels', () => {
  const [bed,mid,main,second,bath]=deck.bays;
  assert.deepEqual(deck.bays.map(b=>b.ports.length),[2,1,2,2,0]);
  assert.deepEqual(deck.bays.map(b=>b.name),['Bedroom 1','Sitting room','Living room','Bedroom 2','Bathroom']);
  for(const [i,p] of deck.passages.entries()){
    assert.equal(deck.bays[i].right,p.x);
    assert.equal(deck.bays[i+1].left,p.x);
    assert.ok(p.to<innerZ(p.x));
  }
  assert.ok(Math.abs(main.right-main.left-3.8)<1e-8&&mid.right-mid.left<2.6);
  assert.ok(bath.right-bath.left<3);
  assert.ok(innerZ(bed.left)>innerZ(bed.right));
  assert.ok(innerZ(second.left)<innerZ(second.right));
  assert.equal(innerZ(mid.left),innerZ(mid.right));
  assert.ok(innerZ(deck.entrances.main)>Math.max(innerZ(main.left),innerZ(main.right)));
  const [x,,z,yaw]=views[0][1];
  assert.ok(main.ports[0]<x&&x<main.ports[1]&&innerZ(x)-z<.35&&yaw===0);
  assert.equal(roomName(main.right+1),second.name);
  assert.equal(roomName(bath.left+.5),bath.name);
  assert.deepEqual(deck.inside.map(p=>p[2]).filter(Boolean),['sitting','main']);
});

test('the entry walls clear the furniture without shifting the bedroom bevels',()=>{
  for(const [index,sign,room] of [[0,-1,0],[2,1,3]]){
    const {x,from,to}=deck.passages[index],{stud,z}=coveProfile(x,sign);
    const gap=from-(z+stud);
    assert.ok(Math.abs(gap-.31)<1e-8);
    assert.ok(Math.abs(deck.height-deck.passages[index].height-gap)<1e-8);
    const [,bevel]=inboardProfile(deck.bays[room]).find(([edge])=>edge===x);
    assert.ok(Math.abs(bevel-to-gap)<1e-8);
    assert.ok(Math.abs(innerZ(x)-bevel-.5)<1e-8);
  }
  for(const bay of deck.bays){
    const wall=inboardProfile(bay);
    assert.equal(wall[0][0],bay.left);
    assert.equal(wall.at(-1)[0],bay.right);
    assert.ok(wall.every(([x],i)=>!i||x>wall[i-1][0]));
  }
  const [first,middle,last]=deck.passages;
  // Check the front edges of the console, angled desk and corner cabinet.
  assert.ok(innerZ(-.625)-.566>first.to);
  assert.ok(innerZ(2.205)-.85>middle.to);
  assert.ok(innerZ(last.x)-.68>last.to);
  for(const x of [leftEnd,deck.bays[3].right,rightEnd])assert.ok(Math.abs(innerZ(x)-2.544)<1e-8);
  const peak=deck.inside.find(([, ,id])=>id==='main');
  assert.ok(Math.abs(peak[1]-innerZ(0)-.34)<1e-8);
});

test('the seated view faces between the two living room windows and follows chair edits',()=>{
  const [x,y,z,yaw]=seatedView(),[a,b]=deck.bays[2].ports;
  assert.deepEqual(views.find(([name])=>name==='Chair view')[1],seatedView());
  assert.equal(x,deskChair.x);
  assert.equal(z,deskChair.z);
  assert.ok(y>1&&y<1.3);
  const target=x+(z-frontZ((a+b)/2,1.62))*Math.tan(yaw*Math.PI/180);
  assert.ok(a<target&&target<b);
  const moved=seatedView({x:.22,y:.1,z:-.27,turn:-30,size:110});
  assert.deepEqual(moved.slice(0,4),[x+.22,y*110/100+.1,z-.27,(yaw-30+360)%360]);
});

test('the twin sleeping bays mirror each other across the hull', () => {
  const [a,,,b]=deck.bays;
  assert.equal(deck.bedWidth,.97);
  assert.equal(deck.bedLength,1.91);
  assert.ok(a.right-a.left<2.8);
  const sum=a.left+b.right;
  const reflected=(x,y)=>assert.ok(Math.abs(x+y-sum)<1e-8);
  reflected(a.right,b.left);
  a.ports.forEach((x,i)=>reflected(x,b.ports.at(-i-1)));
  for(let j=0;j<=24;j++){
    const x=a.left+(a.right-a.left)*j/24;
    assert.ok(Math.abs(innerZ(x)-innerZ(sum-x))<1e-8);
  }
  const [first,,second,bath]=deck.passages;
  assert.equal(first.from,second.from);
  assert.equal(first.to,second.to);
  assert.equal((bath.from+bath.to)/2,deck.closetZ);
  for(const p of deck.passages)assert.ok(Math.abs(p.to-p.from-.82)<1e-8);
});

test('the window bays and bathroom follow a common slope and the camera stays inside',()=>{
  const rise=deck.lintel-deck.sill;
  assert.equal(deck.recess,.6096);
  assert.ok(deck.windowAngle>=30&&deck.windowAngle<=40);
  const runPerRise=Math.hypot(1,deck.rake);
  const top=deck.windowCenter+deck.windowLength/2;
  const bottom=deck.windowCenter-deck.windowLength/2;
  assert.ok(Math.abs(rise*runPerRise-top-.18)<1e-8);
  assert.ok(Math.abs(deck.sill+bottom/runPerRise-1.12)<1e-8);
  assert.ok(Math.abs(rise*deck.rake-2.942)<1e-8);
  assert.ok(Math.abs(deck.windowLength-(deck.windowTop-deck.windowBottom)*runPerRise)<1e-8);
  for(const {ports,left,right} of deck.bays){
    const center=(left+right)/2,yaw=hullYaw(center);
    assert.equal(frontZ(center,deck.sill),hullZ(center));
    for(const x of ports.length?ports:[center]){
      const run=frontZ(x,deck.lintel)-frontZ(x,deck.sill);
      assert.ok(Math.abs(Math.atan2(rise,run*Math.cos(yaw))*180/Math.PI-deck.windowAngle)<1e-8);
      assert.ok(x-deck.windowWidth/2>left&&x+deck.windowWidth/2<right);
      for(const y of [.58,1.51,cameraRules[1][2]]){
        const view=[x,y,0,0,45,55];
        walk(view,0,0,-6);
        const gap=view[2]-frontZ(x,y);
        assert.ok(gap>.2);
        if(ports.length)assert.ok(gap<.23);
        else assert.ok(view[2]>washroomPlan.shower.face);
      }
    }
  }
});

test('every lamp has a level base and tracks the rake and the arch up to the same tip',()=>{
  for(const {left,right,ports} of deck.bays){
    if(!ports.length)continue;
    for(const [x,sign] of [[left,1],[right,-1]]){
      const p=coveProfile(x,sign);
      assert.ok(p.top>p.bottom+.8&&p.top<deck.height);
      assert.ok(Math.abs(p.diagonal(p.top)-p.curve(p.top))<1e-6);
      assert.ok(p.curve(p.bottom)-p.diagonal(p.bottom)>1);
      for(let i=0;i<32;i++){
        const y=p.bottom+(p.top-p.bottom)*i/32;
        const wall=frontZ(x+sign*p.face,y)-p.z;
        assert.ok(Math.abs(p.diagonal(y)-wall-.236)<1e-7);
        assert.ok(Math.abs(p.arch(y)-p.curve(y)-.145)<1e-7);
        assert.ok(p.diagonal(y)<p.curve(y));
      }
    }
  }
});

test('the bathroom has six feet between wall faces and a recessed vanity a foot from the corner',()=>{
  const {vanity,shower,head,endThickness,left,right,insideFace}=washroomPlan;
  const door=deck.passages.at(-1);
  assert.ok(Math.abs(right-left-6*.3048)<1e-8);
  assert.ok(Math.abs(left-door.x-deck.partition/2-deck.bevel)<1e-8);
  assert.ok(Math.abs(rightEnd-right-endThickness/2)<1e-8);
  assert.ok(vanity.width>deck.opening&&vanity.width<1);
  assert.equal(vanity.height,door.height);
  assert.ok(Math.abs(insideFace-vanity.z-vanity.width/2-.3048)<1e-8);
  assert.ok(Math.abs(vanity.x-vanity.depth-right)<1e-8);
  assert.equal(vanity.depth,endThickness);
  assert.equal(vanity.counter,vanity.height/2);
  assert.deepEqual(vanity.drawers,[1,1,2,2,1]);
  assert.ok(vanity.mirrorWidth>vanity.mirrorHeight&&vanity.mirrorWidth<vanity.mirrorHeight*1.15);
  assert.ok(right-shower.right>.75);
  const toiletFront=head.z+head.bowlOffset+head.bowlDepth;
  assert.ok(vanity.z-vanity.width/2-toiletFront>.9);
});

test('the shower and bowl share a centerline behind a continuous partition',()=>{
  const {shower,head}=washroomPlan,bath=deck.bays.at(-1);
  assert.ok(Math.abs(shower.z-(head.z+head.bowlOffset))<1e-8);
  assert.equal(shower.face,.435);
  assert.ok(shower.face<deck.passages.at(-1).from-.4);
  assert.ok(shower.z+shower.radius<shower.face);
  assert.ok(Math.abs(2*shower.radius-3*.3048)<1e-8);
  assert.ok(shower.x-shower.radius>washroomPlan.left);
  assert.ok(shower.x+shower.radius<shower.right);
  assert.ok(shower.opening/2<shower.liner&&shower.liner<shower.radius);
  assert.equal(head.x,(shower.right+washroomPlan.right)/2);
  assert.ok(head.x-shower.right>.37&&head.wall<shower.z);
  const toiletFront=head.z+head.bowlOffset+head.bowlDepth;
  assert.ok(Math.abs(shower.face-toiletFront-.3048)<1e-8);
  for(let i=0;i<=tourDuration*30;i++){
    const [x,,z]=tourPose(i/30);
    if(x>bath.left-.1&&x<shower.right+.1)assert.ok(z>shower.face+.15);
  }
});

test('the shower has a level ceiling and the curved liner fits under the hull',()=>{
  const {shower}=washroomPlan;
  assert.equal(shower.ceiling,deck.doorHeight);
  assert.ok(shower.ceiling>shower.screenTop&&shower.screenTop-shower.base>1.95);
  for(let i=0;i<96;i++){
    const a=i*Math.PI/48,x=shower.x+shower.liner*Math.cos(a),z=shower.liner*Math.sin(a);
    for(let j=0;j<=24;j++){
      const y=shower.ceiling*j/24,depth=shower.liningZ(z,y);
      assert.ok(shower.z+depth>frontZ(x,y)+.05);
      if(y<1.24||z>=0)assert.equal(depth,z);
    }
  }
});

test('the shower can be entered through the opening and the camera stays clear of its walls',()=>{
  const {shower,head}=washroomPlan;
  const v=[shower.x,1.5,1,0,0,62];
  walk(v,0,0,-2.7);
  assert.ok(v[2]<shower.z&&v[2]>shower.z-shower.liner);
  walk(v,2,1,0);
  assert.ok(v[0]<shower.x+shower.opening/2&&v[1]<shower.ceiling&&v[2]<shower.face);
  walk(v,0,0,2);
  assert.ok(v[2]>shower.face);
  const wall=[shower.right-.13,1.4,1,0,0,62];
  walk(wall,0,0,-3);
  assert.ok(wall[2]>shower.face);
  const alcove=[head.x,1.4,1,0,0,62];
  walk(alcove,0,0,-3);
  walk(alcove,-2,0,0);
  assert.ok(alcove[0]>shower.right&&alcove[2]>head.wall&&alcove[2]<shower.z);
});

test('all cameras fit inside the shell and the continuous tour crosses all four passages', () => {
  const rooms=new Set();
  function check(pose) {
    const sample=[...pose];
    placeCamera(sample);
    assert.deepEqual(sample,pose);
    assert.deepEqual(layoutFor([],{crusher:1,view:pose}).view,pose);
  }
  for(const [,v] of views)check(v);
  let previous=views[0][1];
  for(let i=0;i<=tourDuration*30;i++) {
    const v=tourPose(i/30);
    check(v);rooms.add(roomName(v[0]));
    assert.ok(Math.hypot(v[0]-deskChair.x,v[2]-deskChair.z)>.45);
    assert.ok(Math.hypot(v[0]-previous[0],v[2]-previous[2])<.06);
    previous=v;
  }
  assert.deepEqual([...rooms],['Living room','Bedroom 2','Bathroom','Sitting room','Bedroom 1']);
  assert.deepEqual(tourPose(tourDuration),views.find(([n])=>n==='Bed windows')[1]);
});

test('walking slides along walls and cannot overshoot a closed partition or the inclined glazing', () => {
  const path=[rightEnd-.6,1.5,1,270,0,50];
  walk(path,-16,0,0);
  assert.equal(roomName(path[0]),'Bedroom 1');
  walk(path,0,0,-8);
  assert.ok(path[2]>frontZ(path[0],path[1]));
  walk(path,0,1,0);
  assert.ok(path[2]>frontZ(path[0],path[1]));
  walk(path,0,0,9);assert.ok(path[2]<innerZ(path[0]));
  const barrier=[3.12,1.42,-1.1,0,0,50];
  walk(barrier,-6,0,0);assert.equal(roomName(barrier[0]),'Living room');
  walk(barrier,0,0,2);walk(barrier,-2,0,0);
  assert.equal(roomName(barrier[0]),'Sitting room');
});

test('each passage blocks the camera above its lintel and admits a walk at eye level',()=>{
  for(const {x,from,to,height} of deck.passages){
    const standing=[x,1.78,(from+to)/2,90,0,60];
    walk(standing,0,.8,0);
    assert.equal(standing[0],x);
    assert.ok(standing[1]<height);
    walk(standing,0,0,-.75);
    assert.equal(standing[0],x);
    assert.ok(standing[2]>from);
    const camera=[x-.4,height+.04,(from+to)/2,90,0,60];
    walk(camera,.9,0,0);
    assert.ok(camera[0]<x);
    walk(camera,0,-.7,0);
    walk(camera,.9,0,0);
    assert.ok(camera[0]>x);
  }
  const v=[leftEnd+.6,1.45,1,90,0,58];
  walk(v,28,0,0);
  assert.ok(v[0]<rightEnd&&roomName(v[0])==='Bathroom');
  walk(v,-28,0,0);
  assert.ok(v[0]>leftEnd&&roomName(v[0])==='Bedroom 1');
});

test('legacy eye heights fit below the lowered rim and both light controls default to 25%',()=>{
  const v1={crusher:1,doors:{main:true,closet:false},view:[-6.47,1.15,.48,65,-10,52]};
  const data=layoutFor([],v1);
  assert.deepEqual(data.doors,{main:true,sitting:false,shower:true});
  assert.equal(data.lights.light,25);
  assert.equal(data.lights.cove,25);
  const high=layoutFor([],{crusher:1,view:[0,2.48,0,0,0,58]});
  assert.equal(high.view[1],cameraRules[1][2]);
  assert.ok(high.view[1]<deck.height-.15);
  assert.ok(data.view[0]>leftEnd);
  data.view=[...views.find(([name])=>name==='Vanity')[1]];
  data.doors.shower=false;
  assert.deepEqual(layoutFor([],JSON.parse(JSON.stringify(data))),data);
});

test('lighting, doors, camera and moved furniture round-trip and bad layouts are rejected', () => {
  const layout=layoutFor(['Sofa']);
  layout.lights.cove=38;layout.doors.main=true;
  layout.objects.Sofa.x=-2.31;layout.objects.Sofa.hidden=true;
  layout.view=[...views[6][1]];
  const loaded=layoutFor(['Sofa','Table'],JSON.parse(JSON.stringify(layout)));
  assert.deepEqual(loaded.objects.Table,layoutFor(['Table']).objects.Table);
  assert.deepEqual(layoutFor(['Sofa'],loaded),layout);
  assert.throws(()=>layoutFor([],{risa:1}));
  assert.throws(()=>layoutFor([],{crusher:1,view:[Infinity,1,1,0,0,45]}));
  assert.throws(()=>layoutFor([],{crusher:1,doors:{main:'yes'}}));
  assert.throws(()=>layoutFor(['Sofa'],{crusher:1,objects:{Sofa:{size:0}}}));
});
