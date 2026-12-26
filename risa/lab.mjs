import { roomViews, roomControls, deviceControls, objectControls, roomXLimit, readRoomLayout, readControls, headsetPose } from './settings.mjs';
import { makeRisaRoom } from './room.mjs';
import { makeRisaHeadset } from './headset.mjs';
import { openingPose, chapters, fadeInEnd, headsetStart } from './opening.mjs';
import { aimRisaCamera, fitHeadset } from './views.mjs';

const el = id => document.getElementById(id);
const canvas = el('view');
const renderer = new THREE.WebGLRenderer({ canvas, alpha:true, antialias:true });
renderer.autoClear=false;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate=false;
const room=makeRisaRoom(THREE);
const device=makeRisaHeadset(THREE);
const camera=new THREE.PerspectiveCamera(50,1,.017,80);
const lens=new THREE.PerspectiveCamera(40,1,1,1500);
const rad=Math.PI/180;
const names=[...room.objects.keys()].sort();
const shots=Object.keys(roomViews);
const clamp=THREE.MathUtils.clamp;
let settings=readRoomLayout(names);
let mode='room', current=0, dirty=true, reveal=null;
let angle, tilt, distance, detail, beams=true;
const deviceCenter=new THREE.Vector3(0,48,28), templeCenter=new THREE.Vector3(83,9,54);
let playing=false, time=0, backdrop=null;
const duration=()=>headsetStart+settings.headset.duration;
const down=new Set();
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
let animateFan=!reduced;
const message=(text)=>{
  clearTimeout(message.timer);
  el('toast').textContent=text;
  el('toast').hidden=false;
  message.timer=setTimeout(()=>el('toast').hidden=true,3600);
};
const percent = input => input.style.setProperty('--fill',100*(input.value-input.min)/(input.max-input.min)+'%');
const pressed = (node,value) => node.setAttribute('aria-pressed',String(value));
function sliders(id,rules,get,change) {
  const sync=[];
  for(const [key,[label,min,max,step,,unit]] of Object.entries(rules)) {
    const row=document.createElement('label'), value=document.createElement('output');
    row.className='slider';
    const input=document.createElement('input');
    Object.assign(input,{id:id+'-'+key,type:'range',min,max,step});
    input.setAttribute('aria-label',label);
    row.append(label,value,input);
    el(id).append(row);
    const refresh=()=>{
      input.value=get()[key];
      value.textContent=Number(input.value).toFixed(step===.01?2:step===.1?1:0)+unit;
      percent(input);
    };
    input.oninput=()=>{
      const previous=get()[key];
      get()[key]=Number(input.value);
      change(key,previous);
      refresh();
    };
    sync.push(refresh);
  }
  return ()=>sync.forEach(fn=>fn());
}

function applyRoom(shadows=false) {
  room.apply(settings);
  if(shadows) renderer.shadowMap.needsUpdate=true;
  dirty=true;
}
const syncRoom=sliders('roomSliders',roomControls,()=>settings.room,key=>{
  if(key==='veil') stopReveal();
  if(key==='fan') animateFan=true;
  applyRoom();
});
function deviceChanged(key,previous) {
  if(key==='duration' && time>headsetStart) {
    const fraction=(time-headsetStart)/previous;
    time=headsetStart+clamp(fraction,0,1)*settings.headset.duration;
  }
  dirty=true;
}
const syncDevice=sliders('deviceSliders',deviceControls,()=>settings.headset,deviceChanged);
const syncObj=sliders('objSliders',objectControls,()=>settings.objects[el('item').value],()=>applyRoom(true));
const syncCam=sliders('camSliders',{1:['Eye height',.4,3.12,.01,1.4,' m'],5:['Field of view',25,95,1,50,'°']},
  ()=>settings.view,()=>{dirty=true;});
el('item').append(...names.map(n=>new Option(n,n)));
el('item').value='Round table';
el('item').onchange=syncObj;
el('resetObj').onclick=()=>{
  settings.objects[el('item').value]=readControls(objectControls);
  syncObj();applyRoom(true);
};
el('resetRoom').onclick=()=>{
  stopReveal();
  settings.room=readControls(roomControls);
  syncRoom();applyRoom();
};
el('resetDevice').onclick=()=>{
  const previous=settings.headset.duration;
  settings.headset=readControls(deviceControls);
  syncDevice();deviceChanged('duration',previous);
};
function editingObjects(edit) {
  pressed(el('edit').firstElementChild,!edit);
  pressed(el('edit').lastElementChild,edit);
  el('objectTab').hidden=!edit;el('sceneTab').hidden=edit;
}
el('edit').firstElementChild.onclick=()=>editingObjects(false);
el('edit').lastElementChild.onclick=()=>editingObjects(true);

function aim(view,aspect) {
  aimRisaCamera(camera,view,aspect);
}
function bearing(view) {
  const degrees=(view[3]+360)%360;
  const dir=['N','NE','E','SE','S','SW','W','NW'][Math.round(degrees/45)%8];
  el('compass').style.transform='rotate('+(-degrees)+'deg)';
  el('bearing').textContent=dir+'  '+(Math.round(degrees)%360)+'°';
}
function releaseBackdrop() {
  device.scene.background=null;
  backdrop?.dispose();
  backdrop=null;
}
function draw() {
  const aspect=canvas.width/canvas.height;
  const intro=mode==='intro';
  const opening=intro?openingPose(time,settings.introView):null;
  if(intro) {
    room.setOpening(opening.veil,Math.min(time,headsetStart),settings.room.fan);
    el('openingFade').style.opacity=opening.fade;
    el('time').max=duration();
    el('time').value=time;
    percent(el('time'));
    el('elapsed').value=time.toFixed(2)+' / '+duration().toFixed(1)+' s';
    el('name').textContent=opening.location;
    for(const [i,b] of Array.from(el('chapters').children).entries()) pressed(b,i===opening.chapter);
  }
  renderer.clear();
  if(mode!=='headset') {
    const view=opening?.view??settings.view;
    aim(view,aspect);
    bearing(view);
    if(!opening?.headset) {
      if(backdrop) releaseBackdrop();
      renderer.render(room.scene,camera);
      if(!intro) el('name').textContent=current>=0?shots[current]:'Saved view';
    } else if(!backdrop) {
      // Cache the room only once the camera settles for the headset shot.
      backdrop=new THREE.WebGLRenderTarget(canvas.width,canvas.height,{samples:4});
      backdrop.texture.colorSpace=THREE.SRGBColorSpace;
      renderer.setRenderTarget(backdrop);
      renderer.clear();
      renderer.render(room.scene,camera);
      renderer.setRenderTarget(null);
      device.scene.background=backdrop.texture;
    }
  }
  if(mode==='headset'||opening?.headset) {
    renderer.clearDepth();
    const progress=intro?(time-headsetStart)/settings.headset.duration:(beams ? .66 : .42);
    const pose=headsetPose(progress);
    lens.aspect=aspect;
    if(intro) {
      fitHeadset(device,lens,pose);
      const title=isWest()?'West bed':'Custom view';
      el('name').textContent=progress<.04?title:progress<.47?'Fitting':progress<.51?'Power on':progress<.72?'Beams':progress<.94?'Fade':title;
    } else {
      device.mount.position.set(0,0,0);
      device.mount.rotation.set(0,0,0);
      lens.fov=Math.max(41,2*Math.atan(.41/aspect)/rad);
      const center=detail?templeCenter:deviceCenter;
      lens.position.set(distance*Math.cos(tilt*rad)*Math.sin(angle*rad),distance*Math.sin(tilt*rad),
        -distance*Math.cos(tilt*rad)*Math.cos(angle*rad)).add(center);
      lens.lookAt(center);
      el('name').textContent='Headset';
      el('bearing').textContent=Math.round(angle)+'°';
      for (const b of el('turntable').children)
        pressed(b,detail===b.hasAttribute('data-detail') && angle===Number(b.dataset.angle));
    }
    lens.updateProjectionMatrix();
    device.update(settings.headset,pose,intro?lens:null);
    renderer.render(device.scene,lens);
  }
  dirty=false;
}
function resize() {
  releaseBackdrop();
  const scale=Math.min(window.devicePixelRatio||1,1.7);
  renderer.setSize(Math.max(1,Math.round(canvas.clientWidth*scale)),Math.max(1,Math.round(canvas.clientHeight*scale)),false);
  dirty=true;
}
new ResizeObserver(resize).observe(el('stage'));

const thumbnails=[];
for(const [i,name] of shots.entries()) {
  const button=document.createElement('button');
  button.className='shot';
  const span=document.createElement('span');
  span.textContent=name;
  const thumb=document.createElement('canvas');
  thumb.width=240;thumb.height=148;
  thumbnails.push(thumb);
  button.append(thumb,span);
  button.onclick=()=>choose(i);
  el('filmstrip').append(button);
}
function renderThumbnail(i) {
  const thumb=thumbnails[i];
  const w=canvas.width,h=canvas.height;
  renderer.setSize(thumb.width,thumb.height,false);
  renderer.clear();
  aim(roomViews[shots[i]],thumb.width/thumb.height);
  renderer.render(room.scene,camera);
  thumb.getContext('2d').drawImage(canvas,0,0);
  renderer.setSize(w,h,false);
  dirty=true;
}
function selectShot(i) {
  current=i;
  el('count').textContent=i<0?'Custom':String(i+1).padStart(2,'0')+' / '+String(shots.length).padStart(2,'0');
  const strip=el('filmstrip');
  Array.from(strip.children).forEach((b,k)=>pressed(b,i===k));
  if(i>=0) strip.children[i].scrollIntoView({inline:'nearest',block:'nearest'});
  syncCam(); dirty=true;
}
function choose(i) {
  stopReveal();
  const k=(i+shots.length)%shots.length;
  settings.view=[...roomViews[shots[k]]];
  selectShot(k);
}
el('next').onclick=()=>choose(current+1);
el('prev').onclick=()=>choose(current<0?shots.length-1:current-1);
el('resetCam').onclick=()=>choose(Math.max(current,0));
function stopReveal() {
  reveal=null;
  el('reveal').textContent='Play veil opening';
}
el('reveal').onclick=()=>{
  if(reveal!==null) return stopReveal();
  choose(0);
  reveal=0;
  el('reveal').textContent='Stop veil opening';
};

function closeGame() {
  el('gameFrame')?.remove();
  el('stage').classList.remove('gaming');
  el('gameButton').textContent='Skip to game';
}
function playGame() {
  // The lab carries its own copy of the playable game. Load it only after
  // the headset fade, leaving the final room render visible underneath.
  seek(duration());
  const layer=document.createElement('iframe');
  layer.id='gameFrame';
  layer.title='Ktarian Game';
  layer.addEventListener('gameready',()=>{
    el('stage').classList.add('gaming');
    layer.classList.add('ready');
    layer.focus();
  });
  layer.addEventListener('gameexit',()=>{
    closeGame();
    el('play').focus();
  });
  // The iframe load event can precede the game's asynchronous font setup.
  // Wait for its first rendered frame before revealing the board.
  setTimeout(()=>{
    if(layer.isConnected&&!layer.classList.contains('ready')) {
      closeGame();
      message('Could not start the game. Try again or check WebGL support.');
    }
  },20000);
  el('gameButton').textContent='Return to opening';
  layer.srcdoc=JSON.parse(el('gameSource').textContent);
  el('stage').append(layer);
}
el('gameButton').onclick=()=>el('gameFrame')?closeGame():playGame();

function setPlaying(value) {
  playing=value;
  el('play').textContent=playing?'Pause':time>=duration()?'Replay':'Play';
  dirty=true;
}
function seek(seconds,play=false) {
  closeGame();
  time=seconds;
  setPlaying(play);
}
function toggleIntro() {
  seek(time>=duration()?0:time,!playing);
}
el('play').onclick=toggleIntro;
el('time').oninput=e=>seek(Number(e.target.value));
el('rewind').onclick=()=>seek(0);
for(const [label,seconds] of chapters) {
  const b=document.createElement('button'), stamp=document.createElement('small');
  stamp.textContent=seconds+' s';
  b.append(label,stamp);
  b.onclick=()=>seek(seconds,playing);
  el('chapters').append(b);
}
el('beamSwitch').onclick=()=>{
  beams=!beams;pressed(el('beamSwitch'),beams);
  el('beamSwitch').textContent=beams?'Switch beams off':'Switch beams on';
  dirty=true;
};
function inspect(b) {
  detail=b.hasAttribute('data-detail');
  angle=Number(b.dataset.angle);
  tilt=Number(b.dataset.tilt || 0);
  distance=detail?116:322;
  dirty=true;
}
for(const b of el('turntable').children) b.onclick=()=>inspect(b);
inspect(el('turntable').firstElementChild);
const isWest=()=>roomViews['West bed'].every((n,i)=>settings.introView[i]===n);
el('setIntro').onclick=()=>{
  settings.introView=[...settings.view];
  message('Final view set. Choose Intro to preview the approach.');
};
el('west').onclick=()=>{
  settings.introView=[...roomViews['West bed']];
  workspace('intro',headsetStart);
};
function workspace(next,from=0) {
  releaseBackdrop();
  down.clear();stopReveal();
  if(mode==='intro') {
    el('openingFade').style.opacity=0;
    room.apply(settings);
  }
  mode=next;
  const intro=next==='intro', model=next==='headset';
  el('stage').classList.toggle('cinematic',intro);
  for(const b of el('modes').children) pressed(b,b.dataset.mode===mode);
  for(const id of ['cameras','movement','roomPanel']) el(id).hidden=intro||model;
  el('devicePanel').hidden=!(intro||model);
  el('transport').hidden=el('openingPanel').hidden=!intro;
  el('navHelp').hidden=intro;
  el('compass').style.display=model?'none':'';
  el('beamSwitch').hidden=el('turntable').hidden=!model;
  el('navHelp').innerHTML=model?'Drag to orbit &nbsp; · &nbsp; Scroll to zoom':'Drag to look &nbsp; · &nbsp; <b>W A S D</b> move &nbsp; · &nbsp; <b>Q E</b> height';
  el('deviceTitle').textContent=model?'Inspection':'First-person preview';
  el('west').hidden=!intro||isWest();
  el('deviceInfo').textContent=model?'Drag to turn the model. Scroll to zoom. Adjustments carry over to the intro.':
    (isWest()?'The camera settles on the west bed. ':'The camera settles at your saved view. ')+'Level 1 starts when playback ends.';
  el('swap').textContent=model?'Preview headset':'Inspect headset';
  seek(intro&&reduced&&!from?fadeInEnd:from,intro&&!reduced);
}
el('swap').onclick=()=>mode==='intro'?workspace('headset'):workspace('intro',headsetStart);
for(const b of el('modes').children) b.onclick=()=>workspace(b.dataset.mode);

function move(forward,right,up) {
  const v=settings.view, yaw=v[3]*rad;
  v[0]=clamp(v[0]+Math.sin(yaw)*forward+Math.cos(yaw)*right,-roomXLimit,roomXLimit);
  v[2]=clamp(v[2]-Math.cos(yaw)*forward+Math.sin(yaw)*right,-4.49,4.41);
  v[1]=clamp(v[1]+up,.4,3.12);
  syncCam();dirty=true;
}
let drag;
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);
  drag={x:e.clientX,y:e.clientY,moved:false};
};
canvas.onpointermove=e=>{
  if(!drag) return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.moved&&Math.hypot(dx,dy)<4) return;
  drag={x:e.clientX,y:e.clientY,moved:true};
  if(mode==='room') {
    settings.view[3]=(settings.view[3]-dx*.205+360)%360;
    settings.view[4]=clamp(settings.view[4]+dy*.205,-88,88);
  } else if(mode==='headset') {
    angle=(angle-dx*.38+360)%360;tilt=clamp(tilt+dy*.38,-88,88);
  }
  dirty=true;
};
canvas.onpointerup=e=>{
  if(drag&&!drag.moved&&mode==='room') {
    const rect=canvas.getBoundingClientRect();
    const ray=new THREE.Raycaster();
    ray.setFromCamera({x:(e.clientX-rect.left)/rect.width*2-1,y:1-(e.clientY-rect.top)/rect.height*2},camera);
    const hit=ray.intersectObject(room.scene,true).find(h=>!h.object.material?.transparent);
    let object=hit?.object;
    while(object&&!room.objects.has(object.name)) object=object.parent;
    if(object) {
      el('item').value=object.name;
      editingObjects(true);syncObj();
    }
  }
  drag=null;
};
canvas.onpointercancel=()=>{drag=null;};
canvas.onwheel=e=>{
  if(mode==='intro') return;
  e.preventDefault();
  const delta=clamp(e.deltaY,-130,130);
  if(mode==='headset') distance=clamp(distance*Math.exp(delta*.0013),detail?45:127,710);
  else move(-delta*.003,0,0);
  dirty=true;
};
function focusView(on) {
  document.body.classList.toggle('focus',on);
  if(on && mode==='intro') canvas.focus({preventScroll:true});
  el('focus').title=on?'Restore panels (Esc)':'Expand view (F)';
  el('focus').setAttribute('aria-label',el('focus').title);
}
el('focus').onclick=()=>focusView(!document.body.classList.contains('focus'));
window.onkeydown=e=>{
  if(e.key==='Escape') return focusView(false);
  if(e.target.matches('input,select') || e.ctrlKey || e.metaKey || e.altKey) return;
  const k=e.key.toLowerCase();
  if(k==='f'&&!e.repeat) el('focus').click();
  if(k===' '&&mode==='intro'&&!e.target.matches('button')) {
    e.preventDefault();
    if(!e.repeat) toggleIntro();
  }
  if(mode==='room'&&['w','a','s','d','q','e','arrowup','arrowdown','arrowleft','arrowright'].includes(k)) {
    e.preventDefault(); down.add(k);
  }
};
window.onkeyup=e=>down.delete(e.key.toLowerCase());
window.onblur=()=>down.clear();
for(const b of el('movement').children) {
  function step() {
    const k=b.dataset.key;
    move(k==='w' ? .12 : k==='s' ? -.12 : 0, k==='a' ? -.12 : k==='d' ? .12 : 0, 0);
  }
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);step();down.add(b.dataset.key);};
  b.onlostpointercapture=()=>down.delete(b.dataset.key);
  b.onclick=e=>{ if(e.detail===0) step(); };
}

el('save').onclick=()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(settings,null,2)],{type:'application/json'}));
  a.download='risa-layout.json';a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
el('open').onclick=()=>el('layout').click();
el('layout').onchange=async e=>{
  const [file]=e.target.files;
  if(!file) return;
  e.target.value='';
  try {
    settings=readRoomLayout(names,JSON.parse(await file.text()));
    workspace('room');selectShot(-1);
    applyRoom(true);syncObj();syncRoom();syncDevice();
    message('Loaded '+file.name);
  } catch(err) {message('Kept your layout. '+err.message);}
};
const ref=el('reference'), img=ref.querySelector('img');
function clearRef() {
  if(img.src) URL.revokeObjectURL(img.src);
  img.removeAttribute('src');ref.hidden=true;
}
el('compare').onclick=()=>el('picture').click();
el('picture').onchange=e=>{
  const [file]=e.target.files;
  if(!file) return;
  e.target.value=''; clearRef();
  img.src=URL.createObjectURL(file);ref.hidden=false;
};
img.onerror=()=>{clearRef();message('Choose a readable image file.');};
ref.querySelector('button').onclick=clearRef;

let last=performance.now(), thumbnail=0;
function frame(now) {
  const elapsed=Math.max(0,(now-last)/1000);
  const dt=Math.min(.1,elapsed);
  last=now;
  if(mode==='room') {
    if(reveal!==null) {
      reveal=Math.min(1,reveal+dt/3.7);
      settings.room.veil=100*THREE.MathUtils.smoothstep(reveal,.13,.95);
      applyRoom();syncRoom();
      if(reveal>=1) stopReveal();
    }
    if(down.size) {
      const held=(...keys)=>Number(keys.some(k=>down.has(k)));
      move((held('w','arrowup')-held('s','arrowdown'))*dt*1.96,(held('d','arrowright')-held('a','arrowleft'))*dt*1.96,
        (held('e')-held('q'))*dt);
    }
    if(settings.room.fan && animateFan && room.tick(dt,settings.room.fan,camera)) dirty=true;
  }
  if(playing) {
    time=Math.min(duration(),time+Math.min(.25,elapsed));
    if(time>=duration()) playGame();
    dirty=true;
  }
  if(thumbnail<thumbnails.length&&mode==='room'&&!drag&&!down.size&&reveal===null) renderThumbnail(thumbnail++);
  if(dirty) draw();
  requestAnimationFrame(frame);
}
applyRoom(true);
syncObj();syncRoom();syncDevice();
resize();choose(0);workspace('room');draw();
requestAnimationFrame(frame);
