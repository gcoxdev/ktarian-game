import { surveys,panoramaRay,makePanorama } from './panorama.mjs';
import { makeReadyRoom } from './room.mjs';
import { views,chapters,duration,confine,pickupPose } from './plan.mjs';

const el=id=>document.getElementById(id),pressed=(node,v)=>node.setAttribute('aria-pressed',v);
const canvas=el('view'),stage=el('stage'),strip=el('filmstrip'),time=el('time');
const rad=Math.PI/180;
let renderer;
try{
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
}catch(error){
  el('loading').textContent='This workspace needs WebGL. Enable hardware acceleration and reload.';
  throw error;
}
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate=false;
renderer.shadowMap.needsUpdate=true;
const room=makeReadyRoom(THREE);
const camera=new THREE.PerspectiveCamera(55,1,.009,35);
const overhead=new THREE.OrthographicCamera(-4,4,3,-3,.1,20);
overhead.position.set(0,9,-.22);overhead.rotation.x=-Math.PI/2;
const held=new Set(),modes=document.querySelectorAll('[data-mode]');
let mode='walk',current=0,dirty=true,drag=null,t=0,playing=false;
const clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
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
const setHeight=slider('cameraSliders','height','Eye height',.35,2.52,.01,1.4,' m',y=>walk.eye[1]=y);
const setFov=slider('cameraSliders','fov','Field of view',32,87,1,55,'°',value=>walk.fov=value);
let level=85,trim=100;
const setLevel=slider('lightSliders','ambient','Room light',10,150,1,level,'%',v=>level=v);
const setTrim=slider('lightSliders','stripLights','Ceiling strips',0,125,1,trim,'%',v=>trim=v);
slider('doorSlider','open','Bridge door',0,100,1,0,'%',v=>room.doors(v/100));
el('reset').onclick=()=>{setLevel(level=85);setTrim(trim=100);el('mirror').checked=true;dirty=true};
el('mirror').onchange=()=>dirty=true;
function viewAt(i){
  const [,eye,target,fov]=views[i],d=target.map((n,k)=>n-eye[k]);
  return {eye:[...eye],yaw:Math.atan2(d[0],-d[2])/rad,pitch:Math.atan2(d[1],Math.hypot(d[0],d[2]))/rad,fov};
}
let walk=viewAt(0),panorama,station=0;
surveys.forEach((_,index)=>{
  const button=document.createElement('button');
  button.textContent=String(index).padStart(2,'0');
  button.title=views.find(v=>v[4]===button.textContent)[0];
  button.setAttribute('aria-label','Panorama '+button.textContent+' · '+button.title);
  button.onclick=()=>{station=index;setMode('pano')};
  el('panoramas').append(button);
});
el('return').onclick=()=>setMode('walk');
function setMode(next){
  closeGame();
  playing=false;mode=next;held.clear();drag=null;dirty=true;
  const film=mode==='pickup',plan=mode==='plan';
  const pano=mode==='pano';
  stage.classList.toggle('pano',pano);
  el('compare').hidden=plan||film;
  el('panHelp').hidden=el('return').hidden=!pano;
  Array.from(el('panoramas').children).forEach((b,i)=>pressed(b,pano&&i===station));
  stage.classList.toggle('plan',plan);stage.classList.toggle('cinematic',film);
  for(const button of modes)pressed(button,button.dataset.mode===(pano?'walk':next));
  el('cameras').hidden=film;el('navHelp').hidden=film||pano;
  for(const id of ['framing','movement'])el(id).hidden=mode!=='walk';
  for(const id of ['pickup','transport'])el(id).hidden=!film;
  el('cutaway').hidden=!plan;
  el('navHelp').innerHTML=plan?'Click the floor to explore':'Drag to look &nbsp; · &nbsp; <b>W A S D</b> move &nbsp; · &nbsp; <b>Q E</b> height';
}
for(const button of modes)button.onclick=()=>setMode(button.dataset.mode);
function choose(index){
  current=(index+views.length)%views.length;walk=viewAt(current);
  setMode('walk');setFov(walk.fov);setHeight(walk.eye[1]);
  el('count').textContent=(current+1)+' / '+views.length;
  Array.from(strip.children).forEach((b,i)=>pressed(b,i===current));
  const b=strip.children[current];
  strip.scrollLeft+=b.getBoundingClientRect().left-strip.getBoundingClientRect().left-(strip.clientWidth-b.clientWidth)/2;
}
views.forEach(([name],i)=>{
  const button=document.createElement('button'),label=document.createElement('span'),img=document.createElement('canvas');
  button.className='shot';label.textContent=name;
  img.width=216;img.height=142;button.append(img,label);
  button.onclick=()=>choose(i);strip.append(button);
});
el('prev').onclick=()=>choose(current-1);
el('next').onclick=()=>choose(current+1);
el('recenter').onclick=()=>choose(current);
time.max=duration;
function seek(seconds,run=false){
  closeGame();
  t=clamp(seconds,0,duration);playing=run&&t<duration;dirty=true;
}
// Reaching the end during playback starts the board. Scrubbing to the
// same frame leaves the view available for lighting and camera checks.
let gameTimeout;
function closeGame(){
  clearTimeout(gameTimeout);
  el('gameFrame')?.remove();
  stage.classList.remove('gaming');
  el('gameButton').textContent='Skip to game';
  el('gameError').hidden=true;
}
function playGame(){
  const layer=document.createElement('iframe');
  layer.id='gameFrame';
  layer.title='Ktarian Game · Level 32 practice';
  layer.dataset.previewLevel='32';
  layer.addEventListener('gameready',()=>{
    if(!layer.isConnected)return;
    clearTimeout(gameTimeout);
    stage.classList.add('gaming');
    layer.classList.add('ready');
    layer.focus();
  });
  layer.addEventListener('gameexit',()=>{
    if(!layer.isConnected)return;
    closeGame();
    el('play').focus({preventScroll:true});
  });
  gameTimeout=setTimeout(()=>{
    closeGame();
    el('gameError').hidden=false;
  },30000);
  el('gameButton').textContent='Return to handoff';
  layer.srcdoc=JSON.parse(el('gameSource').textContent);
  stage.append(layer);
}
el('gameButton').onclick=()=>{
  if(el('gameFrame'))return closeGame();
  seek(duration);
  draw();
  playGame();
};
chapters.forEach(([name,start])=>{
  const b=document.createElement('button'),small=document.createElement('small');
  b.textContent=name;small.textContent=start.toFixed(1);b.append(small);
  b.onclick=()=>seek(start);el('chapters').append(b);
});
function toggle(){seek(t>=duration?0:t,!playing)}
el('preview').onclick=()=>{setMode('pickup');seek(0,true)};
el('play').onclick=toggle;
el('rewind').onclick=()=>seek(0);
time.oninput=()=>seek(+time.value);
function focus(){
  document.body.classList.toggle('focus');canvas.focus({preventScroll:true});
}
el('focus').onclick=focus;
function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(1.65,devicePixelRatio);
  renderer.setSize(Math.max(1,Math.round(w*dpr)),Math.max(1,Math.round(h*dpr)),false);
  const aspect=w/Math.max(1,h),span=Math.max(2.98,3.46/aspect);
  Object.assign(overhead,{top:span,bottom:-span,left:-span*aspect,right:span*aspect});
  overhead.updateProjectionMatrix();dirty=true;
}
new ResizeObserver(resize).observe(stage);
const mapKey=k=>({arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d'})[k]||k;
window.onkeydown=e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  const k=mapKey(e.key.toLowerCase());
  if(k==='escape'){document.body.classList.remove('focus');return}
  if(k==='f'&&!e.repeat){focus();return}
  if(e.target.matches('input')||e.key===' '&&e.target.matches('button'))return;
  if(e.key===' '&&mode==='pickup'&&!e.repeat){toggle();e.preventDefault()}
  if(['w','a','s','d','q','e'].includes(k)&&mode==='walk'){held.add(k);e.preventDefault()}
};
window.onkeyup=e=>held.delete(mapKey(e.key.toLowerCase()));
window.onblur=()=>{held.clear();drag=null};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)seek(t)});
for(const b of document.querySelectorAll('[data-key]')){
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);held.add(b.dataset.key)};
  b.onlostpointercapture=()=>held.delete(b.dataset.key);
}
canvas.onpointerdown=e=>{
  canvas.focus({preventScroll:true});
  if(mode==='pano'){
    const pose=panoramaRay(station,e.offsetX/canvas.clientWidth,e.offsetY/canvas.clientHeight,camera.aspect);
    if(pose){
      choose(views.findIndex(v=>v[4]===String(station).padStart(2,'0')));
      walk=pose;setHeight(walk.eye[1]);setFov(walk.fov);
    }
  }else if(mode==='plan'){
    const [x,z]=confine((2*e.offsetX/canvas.clientWidth-1)*overhead.right,
      overhead.position.z+(2*e.offsetY/canvas.clientHeight-1)*overhead.top);
    walk.eye=[x,1.55,z];walk.yaw=Math.atan2(-x,z)/rad;walk.pitch=-9;
    setHeight(1.55);setMode('walk');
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
  const [x,y,z]=walk.eye,a=walk.yaw*rad,step=dt*1.32/Math.max(1,Math.hypot(f,r));
  const [u,v]=confine(x+step*(Math.sin(a)*f+Math.cos(a)*r),z+step*(-Math.cos(a)*f+Math.sin(a)*r));
  walk.eye=[u,clamp(y+h*dt,.35,2.52),v];setHeight(walk.eye[1]);dirty=true;
}
const transitions=Array.from(el('transition').children);
let transition=0;
transitions.forEach((b,i)=>b.onclick=()=>{
  transition=i;transitions.forEach((node,j)=>pressed(node,i===j));
  seek(0,true);
});
function lids(blink,flash,ray){
  if(transition===2)blink=0;
  const layer=el('lids');
  layer.hidden=!blink&&!flash&&!ray;
  if(layer.hidden)return;
  const c=layer.getContext('2d'),w=layer.width,h=layer.height;
  c.clearRect(0,0,w,h);
  // The beam travels toward the viewer. Bloom at the projected lens tips
  // before the red wash reaches the edges of the field of view.
  if(ray){
    const [x,y]=room.lensPosition(camera);
    for(const sign of [-1,1]){
      const u=w*(.5+sign*x/2.12),v=h*(.5-y/2.12),r=h*(.038+.175*ray);
      c.save();
      c.translate(u,v);c.scale(w/h/camera.aspect,1);
      const bloom=c.createRadialGradient(0,0,0,0,0,r);
      bloom.addColorStop(0,'#fff7de');bloom.addColorStop(.06,'#ff8162');
      bloom.addColorStop(.23,'#ff1816a1');bloom.addColorStop(1,'#ff040000');
      c.globalAlpha=ray;c.fillStyle=bloom;c.fillRect(-r,-r,2*r,2*r);
      c.restore();
    }
  }
  if(flash){c.fillStyle='rgba(244,13,20,'+flash*.4+')';c.fillRect(0,0,w,h)}
  if(!blink)return;
  if(transition===1){c.fillStyle='rgba(6,4,8,'+blink+')';c.fillRect(0,0,w,h);return}
  // Two feathered arcs meet below the pupil. Leave a full black frame
  // across the cut even on tall windows.
  c.fillStyle='#060408';
  for(const sign of [-1,1]){
    const edge=(.66-sign*.015)*blink+(sign<0?-.15:1.15)*(1-blink);
    const y=h*(edge-sign*.33*blink*(1-blink));
    c.beginPath();c.moveTo(0,sign<0?0:h);c.lineTo(0,y);
    c.quadraticCurveTo(w/2,y+sign*h*.92*blink*(1-blink),w,y);c.lineTo(w,sign<0?0:h);c.fill();
  }
  if(blink>.88){c.fillStyle='rgba(6,4,8,'+(blink-.88)/.12+')';c.fillRect(0,0,w,h)}
}
function frame(pose,aspect){
  camera.position.set(...pose.eye);camera.rotation.set(pose.pitch*rad,-pose.yaw*rad,0,'YXZ');
  // Keep both emitters and the minerals beside the headset in view on phones.
  const filmFov=2*Math.atan(Math.tan(pose.fov*rad/2)*Math.max(1,1.28/aspect))/rad;
  camera.fov=mode==='pickup'&&t>=.21?Math.min(filmFov,108):pose.fov;
  camera.aspect=aspect;camera.updateProjectionMatrix();
}
function draw(){
  const film=mode==='pickup',plan=mode==='plan',pose=film?pickupPose(t):null;
  const pano=mode==='pano';
  const view=pano?panoramaRay(station,.5,.5,1):film&&t>=.21?pose:walk;
  frame(view,canvas.width/canvas.height);
  room.ceiling.visible=!plan;
  room.lighting(level/100,trim/100);
  room.pickup(camera,film&&t>=.21?pose:null,pano&&station===4);
  room.reflect(renderer,camera,!plan&&el('mirror').checked,pano);
  if(pano){
    panorama??=makePanorama(THREE);
    panorama(renderer,room.scene,station,camera.aspect);
  }else renderer.render(room.scene,plan?overhead:camera);
  lids(pose?.blink,pose?.flash,pose&&pose.ray*pose.opacity);
  let label=plan?'Floor plan':views[current][0];
  if(film){
    const i=chapters.findLastIndex(([,start])=>start<=t);
    label=chapters[i][0];
    Array.from(el('chapters').children).forEach((b,j)=>pressed(b,i===j));
    time.value=t;time.style.setProperty('--fill',100*t/duration+'%');
    el('elapsed').value=t.toFixed(2)+' / '+duration.toFixed(1)+' s';
    el('play').textContent=playing?'Pause':t>=duration?'Replay':'Play';
  }
  el('name').textContent=pano?'Panorama '+String(station).padStart(2,'0'):label;
  el('bearing').textContent=plan?'Overhead':pano?'360°':((Math.round(view.yaw)%360+360)%360)+'°';
  el('loading').hidden=true;dirty=false;
}
// Render one small view per idle frame, leaving the live canvas intact.
const mini=new THREE.WebGLRenderTarget(216,142,{colorSpace:THREE.SRGBColorSpace});
let nextThumb=0;
function thumbnail(i){
  const target=strip.children[i].querySelector('canvas'),{width:w,height:h}=target;
  frame(viewAt(i),w/h);room.pickup(camera,null);room.reflect(renderer,camera,el('mirror').checked);
  renderer.setRenderTarget(mini);renderer.render(room.scene,camera);
  const ctx=target.getContext('2d'),img=ctx.createImageData(w,h),row=w*4;
  const data=new Uint8Array(row*h);
  renderer.readRenderTargetPixels(mini,0,0,w,h,data);renderer.setRenderTarget(null);
  for(let y=0;y<h;y++)img.data.set(data.subarray(row*y,row*(y+1)),row*(h-y-1));
  ctx.putImageData(img,0,0);
  if(i===views.length-1)mini.dispose();
}
let last=performance.now();
function animate(now){
  const dt=Math.max(0,(now-last)/1000);last=now;
  const advancing=playing;
  if(playing){
    t=Math.min(duration,t+Math.min(.1,dt));playing=t<duration;dirty=true;
  }
  if(held.size)move(Math.min(dt,.08));
  if(dirty)draw();
  else if((mode==='walk'||mode==='pano')&&nextThumb<views.length&&!drag)thumbnail(nextThumb++);
  if(advancing&&!playing)playGame();
  requestAnimationFrame(animate);
}
choose(0);resize();requestAnimationFrame(animate);
