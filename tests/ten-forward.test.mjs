import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Script } from 'node:vm';
import { buildTenForwardLab } from '../scripts/embed-ten-forward.mjs';
import { panoramaRay } from '../scene-lab/src/picard/panorama.mjs';
import { geometryStudio } from './scene-studio.mjs';
import { loungeLights } from '../scene-lab/src/ten-forward/room.mjs';
import { furnishLounge } from '../scene-lab/src/ten-forward/seating.mjs';
import { visitPose } from '../scene-lab/src/story/sequence.mjs';
import { buildBar } from '../scene-lab/src/ten-forward/bar.mjs';
import { cameras, shots, beats, walkPose, windowSeat, walkDuration, deck, rise, confine,
  sill, stepEdge, benchWall, wallLength, bayWidth, outerBeamX, doorCanopy,
  backdrop, barCanopy, barLightRow, trayWidth } from '../scene-lab/src/ten-forward/plan.mjs';

test('Ten-Forward ships offline with a playable practice board and all local assets',async()=>{
  const file=await readFile(new URL('../scene-lab/ten-forward-lab.html',import.meta.url),'utf8');
  assert.ok(file===buildTenForwardLab(),'Run node scripts/embed-ten-forward.mjs');
  const code=file.split('<script type="module">')[1].split('</script>')[0];
  new Script('(async()=>{'+code.replace(/^export /gm,'')+'})()');
  const game=JSON.parse(file.split('<script id="gameSource" type="application/json">')[1].split('</script>')[0]);
  assert.ok(file.includes('var THREE=')&&game.includes('var THREE=parent.THREE'));
  assert.ok(game.includes('state.scoreEligible = startLevel === 1'));
  assert.ok(code.includes('layer.dataset.previewLevel=38'));
  assert.ok(game.includes('[32, 38, 48].includes(previewLevel)'));
  assert.ok(!/<script[^>]*\bsrc=|^\s*import\s/m.test(file+game));
  assert.ok(!/\bfetch\s*\(/.test(code));
});

test('the floor plan and thirteen panoramas share reachable camera positions',()=>{
  assert.equal(cameras.length,13);
  for(const [name,[x,y,z]] of shots){
    assert.deepEqual(confine(x,z),[x,z],name);
    assert.ok(y>deck(x,z)&&y<2.85,name);
  }
  for(const [i,[eye,yaw]] of cameras.entries()){
    const ray=panoramaRay(i,.5,.5,3.25,cameras);
    assert.deepEqual(ray.eye,shots[i][1]);
    assert.equal(ray.yaw,yaw);
    assert.deepEqual(ray.eye,eye);
    assert.equal(ray.pitch,0);
    assert.equal(panoramaRay(i,.5,0,1,cameras),null);
  }
  // Corresponding entrance, window, and bar views on the supplied plan.
  for(const [a,b] of [[1,3],[2,12],[4,5],[8,7]]){
    assert.ok(cameras[a][0][0]<0&&cameras[b][0][0]>0);
  }
  assert.ok(cameras[10][0][1]>2.6&&cameras[11][0][1]<1.5);
  assert.ok(cameras[9][0][2]>3.75);
});

test('the bench returns keep a constant depth and bound both sides of the floor plan',()=>{
  for(let i=0;i<=90;i++){
    const d=i*wallLength/90,[x,z]=benchWall(d),[u,v]=benchWall(d,.638);
    assert.ok(Math.abs(Math.hypot(x-u,z-v)-.638)<1e-8);
    for(const side of [-1,1]){
      assert.notDeepEqual(confine(side*x,z),[side*x,z]);
      if(d<wallLength-.22)assert.deepEqual(confine(side*u,v),[side*u,v]);
    }
    if(i){
      const [a,b]=benchWall(d-wallLength/90);
      assert.ok(Math.abs(Math.hypot(x-a,z-b)-wallLength/90)<.00002);
    }
  }
});

test('the bar wings reach the reed walls and the door canopies turn 135° clear of the inner beams',()=>{
  const [[frontX,frontZ],corner]=barCanopy;
  assert.ok(Math.abs(barLightRow-trayWidth/2-frontZ-.3048)<.01);
  assert.deepEqual(corner,backdrop[1]);
  assert.ok(frontX<bayWidth/2&&bayWidth/2<corner[0]);
  const [[a,b],[x,z],[c,d]]=doorCanopy;
  const angle=Math.atan2(b-z,a-x)-Math.atan2(d-z,c-x);
  assert.ok(Math.abs(angle*180/Math.PI-135)<1);
  assert.ok(doorCanopy.every(([u])=>u>bayWidth/2+.3));
  assert.ok(outerBeamX>x&&outerBeamX<c);
});

async function studio(){
  const s=await geometryStudio();
  const {scene,group,palette:m}=s;
  const mats={wall:m.cream,cream:m.cream,trim:m.trim,edge:m.groove,steel:m.steel,
    ivory:m.lamp,light:m.lamp,warm:m.lamp,emerald:m.lamp,tableLight:m.lamp,
    opal:m.lamp,well:m.lamp,pile:m.carpet.map};
  return {s,parts:{shell:group(scene),furniture:group(scene),roof:group(scene),mats}};
}

function span(root,axis){
  const point=axis.clone();
  let min=Infinity,max=-Infinity;
  function visit(node){
    if(node!==root&&node.name)return;
    if(node.isMesh&&!node.userData.pass){
      const p=node.geometry.attributes.position;
      for(let i=0;i<p.count;i++){
        const d=point.fromBufferAttribute(p,i).applyMatrix4(node.matrixWorld).dot(axis);
        min=Math.min(min,d);max=Math.max(max,d);
      }
    }
    for(const child of node.children)visit(child);
  }
  visit(root);
  return {min,max};
}

test('both entrances have square reveals, rounded inner corners and two-rod stands clear of the lights',async()=>{
  const {s,parts}=await studio();
  const {T,scene}=s;
  buildBar({...s,texture:()=>null},parts);
  scene.updateMatrixWorld(true);
  const doors=scene.getObjectsByProperty('name','Door recess');
  assert.equal(doors.length,2);
  for(const door of doors){
    const inward=new T.Vector3(0,0,-1).transformDirection(door.matrixWorld);
    function depth(x,y){
      const start=door.localToWorld(new T.Vector3(x,y,.5));
      const [hit]=new T.Raycaster(start,inward,0,1).intersectObject(door,true);
      assert.ok(hit);
      return hit.distance;
    }
    const wall=depth(0,2.37),leaf=depth(.37,1.72);
    assert.ok(leaf-wall>.12&&leaf-wall<.21);
    for(const side of [-1,1]){
      assert.ok(Math.abs(depth(side*.8,1)-wall)<1e-5);
      const frame=depth(side*.647,2.191);
      assert.ok(frame>wall+.1&&frame<leaf);
      assert.ok(Math.abs(depth(side*.647,2)-leaf)<1e-5);
    }
  }
  const stands=scene.getObjectsByProperty('name','Reed stand');
  assert.equal(stands.length,2);
  for(const base of stands){
    const rods=base.children.filter(o=>o.geometry?.type==='CylinderGeometry'&&o.geometry.parameters.height>.6);
    assert.equal(rods.length,2);
    assert.ok(rods.every(o=>o.position.x===0)&&rods[0].position.z===-rods[1].position.z);
    const top=base.children.find(o=>o.geometry?.type==='BoxGeometry').geometry.parameters;
    assert.ok(top.width<.31&&top.depth<.31);
    const reeds=base.parent,wall=reeds.parent,lights=wall.getObjectByName('Pyramid lights');
    const axis=new T.Vector3(Math.sign(reeds.position.x),0,0).transformDirection(wall.matrixWorld);
    const {min,max}=span(lights,axis);
    assert.ok(Math.abs((min+max)/2-wall.getWorldPosition(new T.Vector3()).dot(axis))<.001);
    assert.ok(span(reeds,axis).min-max>.1);
  }
});

test('the ceiling lights sit in their bays and dim together with their pools of light',async()=>{
  const {s,parts}=await studio();
  buildBar({...s,texture:()=>null},parts);
  const setLights=loungeLights(s.T,s.scene);
  const bulbs=s.scene.children.filter(o=>o.isPointLight);
  const wells=parts.roof.children.filter(o=>o.name==='Recessed light');
  assert.equal(bulbs.length,5);
  assert.equal(new Set(bulbs.map(o=>o.position.toArray().join(','))).size,5);
  for(const {position:{x,y,z}} of bulbs){
    assert.ok(y>2.45&&y<3.55);
    if(z<0)assert.ok(Math.abs(x)>bayWidth/2&&Math.abs(x)<outerBeamX);
    else assert.ok(wells.some(o=>Math.hypot(x-o.position.x,z-o.position.z)<.01));
  }
  const glows=[];
  s.scene.traverse(o=>{
    if(o.userData.pass&&o.material.blending===s.T.AdditiveBlending)glows.push(o.material);
  });
  assert.ok(glows.length>0);
  const levels=()=>[...bulbs.map(o=>o.intensity),...glows.map(m=>m.opacity)];
  const full=levels();
  setLights(1,0);
  assert.ok(levels().every(n=>n===0));
  setLights(.5,1);
  assert.deepEqual(levels(),full);
});

test('each bar stool has three rear rods and a continuous raised back',async()=>{
  const {s,parts}=await studio();
  buildBar({...s,texture:()=>null},parts);
  const stools=parts.furniture.children.filter(node=>node.name==='Bar stool');
  assert.equal(stools.length,7);
  for(const stool of stools){
    const rods=stool.children.filter(o=>o.geometry?.type==='CylinderGeometry'&&o.position.z>0);
    assert.equal(rods.length,3);
    const bounds=new s.T.Box3().setFromObject(stool);
    assert.ok(Number.isFinite(bounds.max.y)&&bounds.max.y>1);
  }
});

test('each playing piece sits on a separate raised square of the tabletop games',async()=>{
  const {s,parts}=await studio();
  furnishLounge(s,parts);
  s.scene.updateMatrixWorld(true);
  const boards=[];
  s.scene.traverse(o=>{if(o.name==='Stepped board')boards.push(o)});
  assert.equal(boards.length,2);
  for(const board of boards){
    const occupied=new Set();
    const tiles=board.children.filter(o=>o.geometry?.type==='BoxGeometry');
    for(const piece of board.children.filter(o=>o.name==='Playing piece')){
      const {x,y,z}=piece.position;
      const tile=tiles.find(o=>o.position.x===x&&o.position.z===z);
      assert.ok(tile&&!occupied.has(tile));
      occupied.add(tile);
      const surface=tile.position.y+tile.geometry.parameters.height/2;
      assert.ok(y>surface&&y-piece.scale.y<=surface);
      assert.ok(piece.scale.x<tile.geometry.parameters.width/2);
    }
    assert.ok(occupied.size>=12);
  }
});

test('the four square tables line up with the aisle and the seats clear their tabletops',async()=>{
  const {s,parts}=await studio();
  const {T,scene}=s;
  furnishLounge(s,parts);
  scene.updateMatrixWorld(true);
  const tables=[];
  scene.traverse(node=>{if(node.name==='Square table')tables.push(node)});
  tables.sort((a,b)=>a.position.x-b.position.x);
  assert.equal(tables.length,4);
  assert.equal(scene.getObjectByName('Window chess').parent.name,'Window table');
  assert.ok(tables[3].getObjectByName('Stepped board'));
  const pitch=tables[1].position.x-tables[0].position.x;
  for(const [i,table] of tables.entries()){
    assert.equal(table.rotation.y,0);
    assert.equal(table.position.z,tables[0].position.z);
    assert.ok(Math.abs(table.position.x-(i-1.5)*pitch)<1e-6);
  }
  // Project onto each seat's front-to-back axis. A bounding box for the
  // quarter-circle top would include the empty corners beside the seats.
  let count=0;
  const posts=[];
  const aisle=Array.from({length:142},(_,i)=>visitPose('lounge',21+i/34).eye);
  scene.traverse(chair=>{
    if(chair.name==='Post table'){
      const side=Math.sign(chair.position.x);
      const {min,max}=span(chair,new T.Vector3(side,0,0));
      assert.ok(max<bayWidth/2-.11&&min>bayWidth/2-.7);
      assert.ok(max-min>.48);
      posts.push(side);
    }
    if(!chair.name.endsWith('chair'))return;
    const axis=new T.Vector3(0,0,1).transformDirection(chair.matrixWorld);
    const gap=span(chair,axis).min-span(chair.parent,axis).max;
    assert.ok(Number.isFinite(gap)&&gap>.025,chair.parent.name+' clearance '+gap);
    // Check the window-side route up to the approach to the chess seat.
    const armchair=chair.name==='Window armchair';
    const point=new T.Vector3();
    for(const eye of aisle){
      const {x,z}=chair.worldToLocal(point.fromArray(eye));
      const clearance=Math.hypot(Math.max(0,Math.abs(x)-(armchair?.258:.227)),Math.max(0,Math.abs(z)-.35));
      assert.ok(clearance>.14,chair.parent.name+' aisle clearance '+clearance);
    }
    // The walk must pass the chair back before veering toward the window.
    if(chair.parent.name==='Square table'){
      const local=new T.Vector3();
      for(let i=0;i<=120;i++){
        const {x,z}=chair.worldToLocal(local.fromArray(walkPose(i*walkDuration/120).eye));
        assert.ok(Math.hypot(Math.max(0,Math.abs(x)-.227),Math.max(0,Math.abs(z)-.354))>.15);
      }
    }
    count++;
  });
  assert.equal(count,26);
  assert.deepEqual(posts.sort(),[-1,1]);
});

test('walking stays inside the hull and the two treads follow the sides of the lounge',()=>{
  for(let x=-6;x<=6;x+=.1){
    const [u,v]=confine(x,-8);
    assert.ok(v>sill(u));
    const z=stepEdge(x);
    assert.equal(deck(x,z-.15),rise);
    assert.equal(deck(x,z+.137),rise/2);
    assert.equal(deck(x,z+.46),0);
    assert.equal(z,stepEdge(-x));
  }
  assert.ok(confine(5,2.7)[0]<4.7);
  assert.ok(confine(8,.3)[0]>6);
  assert.ok(confine(0,7)[1]<5.33);
});

test('the level 38 walk climbs the steps between tables then holds the window seat',()=>{
  assert.equal(beats.at(-1)[1],walkDuration);
  assert.deepEqual(walkPose(-1),walkPose(0));
  let previous=walkPose(0);
  for(let i=1;i<=640;i++){
    const pose=walkPose(i/100),[x,y,z]=pose.eye;
    assert.deepEqual(confine(x,z),[x,z]);
    assert.ok(Math.hypot(...pose.eye.map((p,j)=>p-previous.eye[j]))<.021);
    assert.ok(Math.abs(pose.yaw-previous.yaw)<.37);
    assert.ok(y>1.14+deck(x,z));
    if(z<.2&&z>-2.53)assert.ok(Math.abs(x)<1);
    if(z<-2.51)assert.ok(x<-.55);
    if(i<518)assert.ok(y>=previous.eye[1]);
    else assert.ok(y<=previous.eye[1]);
    previous=pose;
  }
  assert.deepEqual(walkPose(90),previous);
  assert.deepEqual(previous.eye,windowSeat);
  assert.deepEqual(shots.at(-1).slice(1),[windowSeat,previous.yaw,previous.pitch,previous.fov]);
});
