import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { inlineModules, risaModules } from '../scripts/embed.mjs';
import { buildRisaLab } from '../scripts/embed-risa.mjs';
import { roomPlan, roomViews, roomXLimit, readRoomLayout, headsetPose } from '../scene-lab/src/risa/settings.mjs';
import { chapters, headsetStart, openingPose } from '../scene-lab/src/risa/opening.mjs';
import { tileFloor } from '../scene-lab/src/risa/materials.mjs';
import { openingVeilZ, pillarFrameProfile } from '../scene-lab/src/risa/room.mjs';

test('game and lab share the offline Risa opening, and only the lab embeds a game layer', async () => {
  const lab = await readFile(new URL('../scene-lab/risa-lab.html', import.meta.url), 'utf8');
  const game = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(lab === buildRisaLab(), 'Run node scripts/embed-risa.mjs');
  const external=/<script[^>]*\bsrc=|^\s*import\s/m;
  assert.ok(!external.test(lab));
  assert.ok(lab.includes('var THREE='));
  assert.ok(game.includes('function makeRisaRoom') && game.includes('function createRisaPlayback'));
  assert.ok(game.includes('id="skipIntro"'));
  assert.ok(!game.includes('risa-lab.html') && !game.includes('id="gameSource"'));
  assert.ok(!external.test(game));
  const layer=JSON.parse(lab.split('<script id="gameSource" type="application/json">')[1].split('</script>')[0]);
  assert.ok(!external.test(layer));
  assert.ok(layer.includes('<html lang="en" data-game-layer>'));
  assert.ok(game.includes('<html lang="en">'));
  assert.ok(layer.includes('var THREE=parent.THREE'));
  assert.ok(layer.includes('if (gameLayer) startGame()'));
});

test('Risa bed panels add adjustable fill independently of the center light and twilight', async () => {
  // Use the bundled renderer's actual scene graph, skipping texture painting.
  const html = await readFile(new URL('../index.html',import.meta.url),'utf8');
  const three = html.match(/<!-- BEGIN embedded Three.js -->\s*<script>([\s\S]+?)<\/script>/)[1];
  const code = inlineModules(risaModules,'risa/').replace(/^export /gm,'');
  const gradient = () => ({addColorStop(){}});
  const ctx = {
    canvas:{}, createLinearGradient:gradient, createRadialGradient:gradient,
    getImageData:()=>({data:[]}), putImageData(){}, fillRect(){}, strokeRect(){},
    beginPath(){}, closePath(){}, moveTo(){}, lineTo(){}, ellipse(){}, roundRect(){},
    quadraticCurveTo(){}, bezierCurveTo(){}, fill(){}, stroke(){}, save(){}, restore(){}, rotate(){}, translate(){}
  };
  const document = {createElement:()=>({getContext:()=>ctx})};
  const room = runInNewContext(three+'\n'+code+'\nmakeRisaRoom(THREE)',{document});
  const layout = readRoomLayout([...room.objects.keys()]);
  const lights = room.scene.getObjectsByProperty('isLight',true);
  assert.equal(lights.length,1);
  const [light] = lights;
  assert.ok(light.isSpotLight && light.castShadow && light.penumbra>0);
  assert.ok(light.position.x===0 && light.position.z===0 && light.position.y>3.18);
  const direction = light.target.position.clone().sub(light.position).normalize();
  assert.ok(direction.y < -.99999);
  const cornerRadius = Math.hypot(roomPlan.halfWidth,roomPlan.depth/2);
  assert.ok(Math.tan(light.angle)*light.position.y>cornerRadius);
  const shader = {uniforms:{},vertexShader:'',fragmentShader:''};
  room.scene.getObjectByProperty('receiveShadow',true).material.onBeforeCompile(shader);
  const panels = shader.uniforms.risaPanels.value;
  const exposure = shader.uniforms.risaLevels.value;
  const bedRatio = shader.uniforms.risaBedRatio;
  const meshes = room.scene.getObjectsByProperty('isMesh',true);
  const sheet = meshes.find(mesh=>mesh.material.name==='Ceiling diffuser').material;
  const bedSheet = meshes.find(mesh=>mesh.material.name==='Bed diffuser').material;
  const pillar = room.objects.get('Northeast pillar').home;
  assert.equal(panels.length,8);
  for (const side of [-1,1]) for (const end of [-1,1]) {
    const pair = panels.filter(p=>p.x*side>0 && p.z*end>0);
    assert.equal(pair.length,2);
    assert.ok(pair.every(p=>p.w>0 && p.y>light.position.y && Math.abs(p.z)<Math.abs(pillar.z)));
    assert.ok(Math.abs(pair[0].x)<pillar.x && Math.abs(pair[1].x)>pillar.x);
  }
  const defaultBedLight = layout.room.bedLight;
  function levels(lighting,dusk,bedLight=defaultBedLight) {
    Object.assign(layout.room,{lighting,dusk,bedLight});
    room.apply(layout);
    assert.equal(exposure.x,lighting/100);
    assert.equal(exposure.y,dusk/100);
    assert.equal(bedRatio.value,bedLight/100);
    return lights.map(l=>l.intensity);
  }
  const regular = levels(70,60);
  const paper = sheet.color.g;
  const fill = bedSheet.emissiveIntensity;
  assert.ok(fill>0 && fill*exposure.x<paper);
  assert.deepEqual(levels(70,0),regular);
  assert.equal(bedSheet.emissiveIntensity,fill);
  assert.deepEqual(levels(70,60,0),regular);
  assert.equal(bedSheet.emissiveIntensity,0);
  assert.equal(sheet.color.g,paper);
  assert.ok(levels(35,60).every((value,i)=>value>0 && value===regular[i]/2));
  assert.ok(sheet.color.g>0 && sheet.color.g<paper/2);
  levels(160,60);
  assert.ok(sheet.color.g>paper && sheet.color.g<1);
});

test('the opening holds on the closed veil before entering through the opening', () => {
  assert.equal(openingPose(0).fade, 1);
  assert.ok(openingPose(.5).fade > 0 && openingPose(.5).fade < 1);
  for (const t of [1.15,3.15]) {
    const pose=openingPose(t);
    assert.deepEqual(pose.view,roomViews['North terrace']);
    assert.equal(pose.fade,0);
    assert.equal(pose.veil,0);
  }
  assert.ok(openingPose(4.5).veil > 0 && openingPose(4.5).veil < 100);
  assert.equal(openingPose(5.9).veil,100);
  assert.ok(openingPose(5.9).view[2] > openingVeilZ);
  assert.ok(openingPose(7).view[2] < openingVeilZ);
});

test('the lab starts with the entrance clear and can preview the veil independently of the intro', () => {
  const layout=readRoomLayout([]);
  assert.equal(layout.room.veil,100);
  layout.room.veil=45;
  assert.equal(readRoomLayout([],layout).room.veil,45);
  assert.equal(openingPose(0).veil,0);
  assert.equal(openingPose(headsetStart).veil,100);
});

test('twelve square diamonds fit tip to tip between the rug and bedspread', () => {
  const vector=()=>({set(x,y){this.x=x;this.y=y;}});
  const map={repeat:vector(),offset:vector()};
  const {halfWidth,depth,rugWidth,eastBedInset,footRoll,coverRadius}=roomPlan;
  const width=2*halfWidth, rug=rugWidth/2, bed=halfWidth-eastBedInset-footRoll-coverRadius;
  tileFloor(map,width,depth,rug,bed);
  // The texture has six diamonds in both directions, centered at integers.
  const row=x=>6*(map.offset.x+map.repeat.x*(.5+x/width));
  assert.ok(Math.abs(row(rug)-.5)<1e-10);
  assert.ok(Math.abs(row(bed)-12.5)<1e-10);
  assert.ok(Math.abs(map.offset.y+map.repeat.y/2)<1e-10);
  assert.ok(Math.abs(width/map.repeat.x-depth/map.repeat.y)<1e-10);
  assert.ok((bed-rug)/12 > .12);
});

test('the west headset shot and walk limits follow the widened walls', () => {
  assert.equal(roomPlan.halfWidth+roomViews['West bed'][0],2.365);
  for(const side of [-1,1]) {
    const layout=readRoomLayout([]);
    layout.view[0]=side*roomXLimit;
    assert.deepEqual(readRoomLayout([],layout).view,layout.view);
    layout.view[0]=side*roomPlan.halfWidth;
    assert.throws(()=>readRoomLayout([],layout));
  }
});

test('both pillar spans have an 18-inch lintel with 12-inch returns inside the opening', () => {
  for(const half of [2.29-.357, 2.83-.357]) {
    const outline=pillarFrameProfile(half);
    const heights=x=>outline.flatMap(([a,y],i)=>{
      const [b]=outline[(i+1)%outline.length];
      return x>Math.min(a,b) && x<Math.max(a,b) ? [Math.round(y/.0254)] : [];
    }).sort((a,b)=>a-b);
    assert.deepEqual(heights(0),[0,18]);
    for(const side of [-1,1]) {
      assert.deepEqual(heights(side*(half-.305)),[0,18]);
      assert.deepEqual(heights(side*(half-.304)),[-12,18]);
      assert.deepEqual(heights(side*(half+.001)),[]);
    }
  }
});

test('the camera holds the southeast bearing while returning to center and pans through north to west', () => {
  const [,se,center,north,west,headset]=chapters.map(([,t],i)=>{
    const pose=openingPose(t);
    assert.equal(pose.chapter,i);
    return pose.view;
  });
  assert.ok(se[0] > 1 && se[3] > 90 && se[3] < 135);
  assert.ok(Math.abs(center[3]-se[3]) < .01);
  assert.ok(Math.hypot(center[0],center[2]) < .4);
  assert.ok(Math.abs(north[3]) < .1);
  assert.equal(west[3],-90);
  assert.ok(west[0] > -.1 && headset[0] < -3);
  for(let t=16;t<26;t+=.1) assert.ok(openingPose(t+.1).view[3]<openingPose(t).view[3]);
  assert.deepEqual(headset,roomViews['West bed']);
});

test('the approach settles before fitting and seeking keeps custom endpoints independent', () => {
  const target=[...roomViews['East window']];
  const original=openingPose(28,target);
  assert.equal(openingPose(headsetStart-.25).headset,false);
  assert.deepEqual(openingPose(headsetStart-.25,target).view,target);
  assert.equal(openingPose(headsetStart).headset,true);
  assert.deepEqual(openingPose(headsetStart+5,target).view,target);
  assert.deepEqual(openingPose(28,target),original);
  assert.deepEqual(target,roomViews['East window']);
});

test('the opening and intro view use independent cameras in the specified directions', () => {
  const data = readRoomLayout([]);
  assert.deepEqual(data.view, roomViews['North terrace']);
  assert.ok(data.view[2] > 0 && data.view[3] === 0);
  assert.ok(data.introView[0] < 0 && data.introView[3] === 270);
  data.view[3] = 140;
  assert.equal(data.introView[3], 270);
  assert.equal(readRoomLayout([]).view[3], 0);
  for (const view of Object.values(roomViews)) {
    assert.deepEqual(readRoomLayout([], { ...data, view }).view, view);
  }
});

test('room layout, object edits, headset fit and custom intro survive a round trip', () => {
  const names = ['West bed', 'Ceiling fan'];
  const layout = readRoomLayout(names);
  assert.equal(layout.headset.power, 40);
  assert.equal(layout.room.lighting, 70);
  assert.equal(layout.room.bedLight, 70);
  assert.equal(layout.room.dusk, 60);
  assert.equal(layout.room.fan, 90);
  layout.room.lighting = 100;
  layout.room.bedLight = 32;
  layout.room.dusk = 100;
  layout.headset.power = 65;
  layout.objects['West bed'].z = .6;
  layout.room.fan = 0;
  layout.headset.separation = 82;
  layout.introView = [...roomViews['East bed']];
  assert.deepEqual(readRoomLayout(names, JSON.parse(JSON.stringify(layout))), layout);
  for (const patch of [
    {risa: 2}, {view: [1,2]}, {introView: [0,0,0,0,0,0]},
    {objects: {'West bed': {x: NaN}}}, {headset: {power: -1}}, {room: {fan: '32'}}, {room:{bedLight:101}}
  ]) assert.throws(() => readRoomLayout(names, {...layout, ...patch}));
});

test('older layouts keep the southeast seat and light setting when the northeast seat is added', () => {
  const old=readRoomLayout(['Southeast sculptural seat']);
  old.room.lighting=85;
  delete old.room.bedLight;
  old.objects['Southeast sculptural seat'].z=-.15;
  const upgraded=readRoomLayout(['Southeast sculptural seat','Northeast sculptural seat'],old);
  assert.equal(upgraded.room.lighting,85);
  assert.equal(upgraded.room.bedLight,70);
  assert.equal(upgraded.objects['Southeast sculptural seat'].z,-.15);
  assert.equal(upgraded.objects['Northeast sculptural seat'].z,0);
});

test('the band settles before firing and both beams extinguish before the fade completes', () => {
  assert.ok(headsetPose(0).height > 200);
  assert.ok(headsetPose(.21).approach > 250);
  const fit = headsetPose(.5);
  assert.equal(fit.approach, 0);
  assert.equal(fit.light, 1);
  assert.equal(fit.ray, 0);
  assert.ok(headsetPose(.55).ray > 0 && headsetPose(.55).ray < 1);
  assert.equal(headsetPose(.66).ray, 1);
  assert.equal(headsetPose(.66).glow, 1);
  assert.equal(headsetPose(.89).glow, 0);
  assert.equal(headsetPose(1).opacity, 0);
  assert.deepEqual(headsetPose(.5), fit);
});

test('the red field expands at eye contact and fades evenly with the headset', () => {
  const contact = headsetPose(.59);
  assert.equal(contact.ray, 1);
  assert.equal(contact.red, 0);
  assert.equal(contact.spread, 0);
  const bloom = headsetPose(.61);
  assert.ok(bloom.red > 0 && bloom.red < 1);
  assert.ok(bloom.spread > 0 && bloom.spread < 1);
  assert.equal(headsetPose(.66).spread, 1);
  assert.equal(headsetPose(.66).red, 1);
  const fade = headsetPose(.81);
  assert.equal(fade.spread, 1);
  assert.ok(fade.red > 0 && fade.red < 1);
  assert.equal(fade.opacity, 0);
  assert.equal(fade.glow, 0);
  assert.equal(headsetPose(.95).red, 0);
  assert.deepEqual(headsetPose(.61), bloom);
});
