import { cameras, shots, walkPose, walkDuration, confine, deck, beats } from './plan.mjs';
import { makeLounge } from './room.mjs';
import { makePanorama, panoramaRay } from '../picard/panorama.mjs';

const el=id=>document.getElementById(id),pressed=(node,v)=>node.setAttribute('aria-pressed',v);
const canvas=el('view'),stage=el('stage'),strip=el('filmstrip'),time=el('time');
const rad=Math.PI/180,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const held=new Set(),modes=document.querySelectorAll('[data-mode]');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let renderer;
try{
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
}catch(error){
  el('loading').textContent='This workspace needs WebGL. Enable hardware acceleration and reload.';
  throw error;
}
// The light direction and furniture are fixed, even while walking.
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate=false;
renderer.shadowMap.needsUpdate=true;
const room=makeLounge(THREE),camera=new THREE.PerspectiveCamera(68,1,.012,42);
const overhead=new THREE.OrthographicCamera(-8,8,8,-8,.1,19);
overhead.position.set(0,10,-.37);overhead.up.set(1,0,0);overhead.lookAt(0,0,-.37);
overhead.updateMatrixWorld();
let mode='walk',current=0,walk,panorama,drag,dirty=true,t=0,playing=false,game,timeout;
function button(parent,title,click){
  const b=document.createElement('button');
  b.textContent=title;b.onclick=click;el(parent).append(b);return b;
}
function slider(parent,id,title,min,max,step,initial,unit,onChange){
  const label=document.createElement('label');
  label.className='slider';label.textContent=title;
  const out=document.createElement('output'),input=document.createElement('input');
  Object.assign(input,{type:'range',id,min,max,step,value:initial});
  label.append(out,input);el(parent).append(label);
  function set(value){
    input.value=value;out.value=(step<1?Number(value).toFixed(2):Math.round(value))+unit;
    input.style.setProperty('--fill',100*(input.value-min)/(max-min)+'%');
  }
  input.oninput=()=>{set(+input.value);onChange(+input.value);dirty=true};
  set(initial);return set;
}
const height=slider('cameraSliders','height','Eye height',.38,2.84,.01,1.5,' m',v=>walk.eye[1]=v);
const fov=slider('cameraSliders','fov','Field of view',32,96,1,68,'°',v=>walk.fov=v);
const roomLevel=slider('lightSliders','ambient','Room light',15,140,1,100,'%',()=>{});
const strips=slider('lightSliders','strips','Light panels',0,140,1,100,'%',()=>{});
el('reset').onclick=()=>{roomLevel(100);strips(100);dirty=true};
function viewAt(i){
  const [,eye,yaw,pitch,fov]=shots[i];return {eye:[...eye],yaw,pitch,fov};
}
const pins=cameras.map((_,i)=>{
  const title=String(i).padStart(2,'0'),label='Panorama '+title+' · '+shots[i][0];
  const open=()=>choose(i,'pano');
  const pin=button('mapPins','',open),station=button('panoramas',title,open);
  for(const b of [pin,station]){b.title=label;b.setAttribute('aria-label',label)}
  return pin;
});
function showPins(){el('mapPins').hidden=mode!=='plan'||!el('showPins').checked}
el('showPins').onchange=showPins;
function setMode(next){
  if(game)closeGame();
  mode=next;playing=false;held.clear();drag=null;dirty=true;
  const film=mode==='route',plan=mode==='plan',pano=mode==='pano';
  stage.classList.toggle('plan',plan);stage.classList.toggle('pano',pano);
  stage.classList.toggle('cinematic',film);
  for(const b of modes)pressed(b,b.dataset.mode===(pano?'walk':mode));
  for(const id of ['movement','framing'])el(id).hidden=mode!=='walk';
  for(const id of ['route','transport'])el(id).hidden=!film;
  el('cutaway').hidden=!plan;el('cameras').hidden=film;el('compare').hidden=film||plan;
  el('navHelp').hidden=film||pano;el('panHelp').hidden=el('return').hidden=!pano;
  el('navHelp').innerHTML=plan?'Click the floor to explore':'Drag to look &nbsp; · &nbsp; <b>W A S D</b> move &nbsp; · &nbsp; <b>Q E</b> height';
  Array.from(el('panoramas').children).forEach((b,i)=>pressed(b,pano&&i===current));
  showPins();
}
for(const b of modes)b.onclick=()=>{
  setMode(b.dataset.mode);
  if(mode==='route')seek(0,!reduced.matches);
};
function choose(index,next='walk'){
  current=(index+shots.length)%shots.length;
  walk=viewAt(current);setMode(next);height(walk.eye[1]);fov(walk.fov);
  el('count').textContent=(current+1)+' / '+shots.length;
  Array.from(strip.children).forEach((b,i)=>pressed(b,i===current));
  const b=strip.children[current];
  strip.scrollLeft+=b.getBoundingClientRect().left-strip.getBoundingClientRect().left-(strip.clientWidth-b.clientWidth)/2;
}
shots.forEach(([name],i)=>{
  const b=button('filmstrip','',()=>choose(i));
  const label=document.createElement('span'),img=document.createElement('canvas');
  b.className='shot';label.textContent=name;
  img.width=216;img.height=142;b.append(img,label);
});
for(const name of ['Bar','Window seat','Bench curve','Board games']){
  button('shortcuts',name,()=>choose(shots.findIndex(([title])=>title===name)));
}
el('prev').onclick=()=>choose(current-1);
el('next').onclick=()=>choose(current+1);
el('recenter').onclick=()=>choose(current);
el('return').onclick=()=>setMode('walk');
time.max=walkDuration;
function seek(seconds,run=false){
  t=clamp(seconds,0,walkDuration);playing=run&&t<walkDuration;dirty=true;
}
beats.forEach(([name,start])=>{
  const b=button('chapters',name,()=>seek(start)),small=document.createElement('small');
  small.textContent=start.toFixed(1);b.append(small);
});
function toggle(){seek(t>=walkDuration?0:t,!playing)}
el('play').onclick=toggle;
el('rewind').onclick=()=>seek(0);
el('skip').onclick=()=>seek(walkDuration);
time.oninput=()=>seek(+time.value);

// The practice board owns its own camera and pointer. Start walking only
// after its first frame, and pause the route with the game's dialogs.
const preview=el('preview'),playLabel=el('playLabel');
function closeGame(){
  clearTimeout(timeout);game?.remove();game=null;
  stage.classList.remove('gaming');playing=false;dirty=true;
  playLabel.textContent='Play level 38';el('actions').hidden=false;
  el('chapters').hidden=false;el('gameError').hidden=true;
  el('practiceHelp').hidden=true;el('routeHelp').hidden=false;
}
function practice(seated){
  if(game){closeGame();return}
  setMode('route');
  seek(seated||reduced.matches?walkDuration:0);
  const layer=document.createElement('iframe');
  game=layer;layer.id='gameFrame';layer.title='Ten-Forward · Level 38 practice';
  layer.dataset.previewLevel=38;
  playLabel.textContent='Return to lab';el('actions').hidden=true;el('chapters').hidden=true;
  el('practiceHelp').hidden=false;el('routeHelp').hidden=true;
  stage.classList.add('gaming');
  layer.addEventListener('gameready',()=>{
    if(game!==layer)return;
    clearTimeout(timeout);layer.classList.add('ready');layer.focus();
    seek(t,true);last=performance.now();
  });
  layer.addEventListener('gameexit',()=>{
    if(game===layer){closeGame();preview.focus({preventScroll:true})}
  });
  timeout=setTimeout(()=>{closeGame();el('gameError').hidden=false},45000);
  layer.srcdoc=JSON.parse(el('gameSource').textContent);
  stage.append(layer);
}
preview.onclick=()=>practice(false);
el('practice').onclick=()=>practice(true);
function focus(){
  document.body.classList.toggle('focus');canvas.focus({preventScroll:true});
}
el('focus').onclick=focus;
function resize(){
  const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight),dpr=Math.min(1.6,devicePixelRatio);
  renderer.setSize(Math.round(w*dpr),Math.round(h*dpr),false);
  const aspect=w/h,span=Math.max(7.63,6.6/aspect);
  Object.assign(overhead,{top:span,bottom:-span,left:-span*aspect,right:span*aspect});
  overhead.updateProjectionMatrix();
  pins.forEach((pin,i)=>{
    const p=new THREE.Vector3(...cameras[i][0]).project(overhead);
    pin.style.left=(1+p.x)*50+'%';pin.style.top=(1-p.y)*50+'%';
  });
  dirty=true;
}
new ResizeObserver(resize).observe(stage);
const mapKey=k=>({arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d'})[k]||k;
window.onkeydown=e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||game)return;
  const k=mapKey(e.key.toLowerCase());
  if(k==='escape'){document.body.classList.remove('focus');return}
  if(k==='f'&&!e.repeat){focus();return}
  if(e.target.matches('input')||e.key===' '&&e.target.matches('button'))return;
  if(e.key===' '&&mode==='route'&&!e.repeat){toggle();e.preventDefault()}
  if(['w','a','s','d','q','e'].includes(k)&&mode==='walk'){held.add(k);e.preventDefault()}
};
window.onkeyup=e=>held.delete(mapKey(e.key.toLowerCase()));
window.onblur=()=>{held.clear();drag=null};
document.addEventListener('visibilitychange',()=>last=performance.now());
for(const b of document.querySelectorAll('[data-key]')){
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);held.add(b.dataset.key)};
  b.onlostpointercapture=()=>held.delete(b.dataset.key);
}
canvas.onpointerdown=e=>{
  canvas.focus({preventScroll:true});
  if(mode==='pano'){
    const pose=panoramaRay(current,e.offsetX/canvas.clientWidth,e.offsetY/canvas.clientHeight,camera.aspect,cameras);
    if(pose){walk=pose;setMode('walk');height(walk.eye[1]);fov(walk.fov)}
  }else if(mode==='plan'){
    const target=new THREE.Vector3(2*e.offsetX/canvas.clientWidth-1,1-2*e.offsetY/canvas.clientHeight,0).unproject(overhead);
    const [x,z]=confine(target.x,target.z);
    walk={eye:[x,1.53+deck(x,z),z],yaw:Math.atan2(-x,z)/rad,pitch:-9,fov:69};
    height(walk.eye[1]);fov(walk.fov);setMode('walk');
    pressed(strip.children[current],false);
  }else if(mode==='walk'){
    canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,walk.yaw,walk.pitch];
  }
};
canvas.onpointermove=e=>{
  if(!drag)return;
  const sensitivity=walk.fov/canvas.clientHeight;
  walk.yaw=drag[2]-(e.clientX-drag[0])*sensitivity;
  walk.pitch=clamp(drag[3]+(e.clientY-drag[1])*sensitivity,-87,87);
  dirty=true;
};
canvas.onlostpointercapture=()=>drag=null;
function move(dt){
  const f=+held.has('w')-held.has('s'),r=+held.has('d')-held.has('a'),h=+held.has('e')-held.has('q');
  const [x,y,z]=walk.eye,a=walk.yaw*rad,step=dt*1.48/Math.max(1,Math.hypot(f,r));
  const [u,v]=confine(x+step*(Math.sin(a)*f+Math.cos(a)*r),z+step*(-Math.cos(a)*f+Math.sin(a)*r));
  walk.eye=[u,clamp(y+h*dt+deck(u,v)-deck(x,z),.38+deck(u,v),2.84),v];
  height(walk.eye[1]);dirty=true;
}
function frame(pose,aspect){
  camera.position.set(...pose.eye);camera.rotation.set(pose.pitch*rad,-pose.yaw*rad,0,'YXZ');
  camera.fov=pose.fov;camera.aspect=aspect;camera.updateProjectionMatrix();
}
function draw(){
  const plan=mode==='plan',pano=mode==='pano',film=mode==='route';
  const pose=film?walkPose(t):walk;
  frame(pose,canvas.width/canvas.height);
  room.prepare(plan,el('ambient').value/100,el('strips').value/100);
  if(pano){
    panorama??=makePanorama(THREE);
    panorama(renderer,room.scene,current,camera.aspect,cameras);
  }else renderer.render(room.scene,plan?overhead:camera);
  let name=strip.children[current].getAttribute('aria-pressed')==='true'?shots[current][0]:'Ten-Forward';
  if(film){
    const i=beats.findLastIndex(([,start])=>start<=t);
    name=beats[i][0];
    Array.from(el('chapters').children).forEach((b,j)=>pressed(b,i===j));
    time.value=t;time.style.setProperty('--fill',100*t/walkDuration+'%');
    el('elapsed').value=t.toFixed(2)+' / '+walkDuration.toFixed(1)+' s';
    el('play').textContent=playing?'Pause':t>=walkDuration?'Replay':'Play';
    el('skip').disabled=t===walkDuration;
  }
  el('name').textContent=plan?'Deck ten':pano?'Panorama '+String(current).padStart(2,'0'):name;
  el('bearing').textContent=plan?'Overhead':pano?'360°':((Math.round(pose.yaw)%360+360)%360)+'°';
  el('loading').hidden=true;dirty=false;
}
// Render one small view per idle frame, leaving the live canvas intact.
const mini=new THREE.WebGLRenderTarget(216,142,{colorSpace:THREE.SRGBColorSpace});

function thumbnail(i){
  const target=strip.children[i].querySelector('canvas'),{width:w,height:h}=target;
  frame(viewAt(i),w/h);
  renderer.setRenderTarget(mini);renderer.render(room.scene,camera);
  const ctx=target.getContext('2d'),img=ctx.createImageData(w,h),row=w*4;
  const data=new Uint8Array(row*h);
  renderer.readRenderTargetPixels(mini,0,0,w,h,data);renderer.setRenderTarget(null);
  for(let y=0;y<h;y++)img.data.set(data.subarray(row*y,row*(y+1)),row*(h-y-1));
  ctx.putImageData(img,0,0);
}
let last=performance.now();
let next=0;
function animate(now){
  const dt=Math.max(0,(now-last)/1000);last=now;
  if(!document.hidden){
    const paused=playing&&game?.contentDocument?.querySelector('#settingsPanel:not([hidden]),#actionConfirm:not([hidden]),#endOverlay:not([hidden])');
    if(playing&&!paused)seek(t+Math.min(dt,.12),true);
    if(held.size)move(Math.min(dt,.08));
    if(dirty)draw();
    else if(mode==='walk'&&!drag&&next<shots.length)thumbnail(next++);
  }
  requestAnimationFrame(animate);
}
choose(1);resize();requestAnimationFrame(animate);
