import { deck,leftEnd,rightEnd,hullZ,innerZ,roomName,views,doors,lights,cameraRules,placement,controls,layoutFor,clamp,walk,placeCamera,tourDuration,tourPose,seatedView } from './plan.mjs';
import { makeStudio } from './studio.mjs';
import { buildCabin } from './interior.mjs';
import { furnishCabin } from './furnishings.mjs';

const el=id=>document.getElementById(id),pressed=(node,value)=>node.setAttribute('aria-pressed',value);
const canvas=el('view'),stage=el('stage'),map=el('map'),strip=el('filmstrip');
const rad=Math.PI/180,reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const camera=new THREE.PerspectiveCamera(46,1,.018,140);
const overhead=new THREE.OrthographicCamera(-9,9,4,-4,.05,90);
const planX=(leftEnd+rightEnd-.66)/2;
overhead.position.set(planX,20,-.012);
overhead.rotation.x=-Math.PI/2;
let renderer;
try {
  renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
} catch(error) {
  el('load').textContent='This workspace needs WebGL. Enable hardware acceleration and reload.';
  throw error;
}
// Only furnishings cast shadows. Reuse the same map as the camera moves.
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate=false;
const studio=makeStudio(THREE), cabin=buildCabin(studio);
furnishCabin(studio);
const names=[...studio.items.keys()].sort();
let layout=layoutFor(names),mode='walk',current=0,dirty=true,playing=false,time=0;
let drag,edit=false,selected='Living · Glass table',userView=false;
const opened={},held=new Set();
const message=text=>{
  clearTimeout(message.timer);
  el('toast').textContent=text;
  el('toast').hidden=false;
  message.timer=setTimeout(()=>el('toast').hidden=true,3400);
};
function sliders(id,rules,get,change) {
  const sync=[];
  for(const [key,[label,min,max,step,,unit]] of Object.entries(rules)) {
    const row=document.createElement('label'), value=document.createElement('output');
    row.className='slider';
    const input=document.createElement('input');
    Object.assign(input,{id:id+'-'+key,type:'range',min,max,step});
    input.setAttribute('aria-label',label);
    row.append(label,value,input);el(id).append(row);
    const refresh=()=>{
      input.value=get()[key];
      value.textContent=Number(input.value).toFixed(step===.01?2:0)+unit;
      input.style.setProperty('--fill',100*(input.value-min)/(max-min)+'%');
    };
    input.oninput=()=>{
      get()[key]=Number(input.value);
      change();refresh();
    };
    sync.push(refresh);
  }
  return ()=>sync.forEach(fn=>fn());
}
function applyLight(){cabin.illuminate(layout.lights);dirty=true;}
function arrange(name=selected) {
  const {root,home,yaw}=studio.items.get(name);
  const {x,y,z,turn,size,hidden}=layout.objects[name];
  root.position.copy(home).add(studio.v(x,y,z));
  root.rotation.y=yaw-turn*rad;
  root.scale.setScalar(size/100);root.visible=!hidden;
  renderer.shadowMap.needsUpdate=true;
  dirty=true;
}
function changedView(){
  userView=true;dirty=true;
  for(const b of strip.children)pressed(b,false);
  el('count').textContent='Custom';
}
const syncCam=sliders('camSliders',cameraRules,()=>layout.view,()=>{
  placeCamera(layout.view);changedView();
});
const syncLight=sliders('roomSliders',lights,()=>layout.lights,applyLight);
const syncPosition=sliders('objSliders',placement,()=>layout.objects[selected],()=>arrange());
const placementHelp=el('placementHelp').textContent;
function syncObject(){
  el('item').value=selected;
  el('hidden').checked=layout.objects[selected].hidden;
  el('placementHelp').textContent=selected==='Living · Flower arrangement'?
    'The arrangement moves with the glass table. These controls adjust its position on the tabletop.':placementHelp;
  syncPosition();
}
function editing(state) {
  edit=state;
  pressed(el('edit').firstElementChild,!state);pressed(el('edit').lastElementChild,state);
  el('objectTab').hidden=!state;el('sceneTab').hidden=state;
  updateHelp();
}
el('edit').firstElementChild.onclick=()=>editing(false);
el('edit').lastElementChild.onclick=()=>editing(true);
el('item').append(...names.map(n=>new Option(n,n)));
el('item').onchange=e=>{selected=e.target.value;syncObject();};
el('resetObj').onclick=()=>{
  layout.objects[selected]={...controls(placement),hidden:false};
  syncObject();arrange();
};
el('hidden').onchange=e=>{layout.objects[selected].hidden=e.target.checked;arrange();};
function setLighting(values) {
  layout.lights=controls(lights,values);
  applyLight();syncLight();
}
el('resetRoom').onclick=()=>setLighting();
el('dimRoom').onclick=()=>setLighting({light:13,cove:16,stars:75});
function syncDoors(reset=false) {
  for(const key of Object.keys(doors)) {
    const on=layout.doors[key],button=el('door-'+key);
    pressed(button,on);
    button.lastElementChild.textContent=on?'Open':'Closed';
    if(reset||reduced) {
      opened[key]=Number(on);
      cabin.slide(key,opened[key]);
    }
  }
  dirty=true;
}
for(const [key,label] of Object.entries(doors)) {
  const b=document.createElement('button');
  b.append(label,document.createElement('span'));
  b.id='door-'+key;b.onclick=()=>{layout.doors[key]=!layout.doors[key];syncDoors();};
  el('doors').append(b);
}
el('resetDoors').onclick=()=>{layout.doors=layoutFor([]).doors;syncDoors();};
function applyAll(){
  applyLight();names.forEach(name=>arrange(name));
  syncDoors(true);syncObject();syncLight();syncCam();
}

function aim(v,aspect) {
  camera.position.set(v[0],v[1],v[2]);
  camera.rotation.set(v[4]*rad,-v[3]*rad,0,'YXZ');
  camera.aspect=aspect;
  camera.fov=Math.max(v[5],Math.min(104,2*Math.atan(Math.tan(v[5]*rad/2)*1.19/aspect)/rad));
  camera.updateProjectionMatrix();
}
const labels=[...deck.bays.map(b=>[b.name,(b.left+b.right)/2,hullZ((b.left+b.right)/2)-.58]),
  ['Main entry',deck.entrances.main,innerZ(deck.entrances.main)+.61],
  ['Second entry',deck.entrances.sitting,innerZ(deck.entrances.sitting)+.61]];
for(const [text,,z] of labels) {
  const label=document.createElement('span');
  if(z>0)label.className='doorTag';
  label.textContent=text;el('planLabels').append(label);
}
function resize() {
  const dpr=Math.min(1.65,devicePixelRatio||1);
  renderer.setSize(Math.max(1,Math.round(canvas.clientWidth*dpr)),Math.max(1,Math.round(canvas.clientHeight*dpr)),false);
  const aspect=canvas.width/canvas.height;
  const width=Math.max(8.38,4.89*aspect);
  Object.assign(overhead,{left:-width,right:width,top:width/aspect,bottom:-width/aspect});
  overhead.updateProjectionMatrix();
  overhead.updateMatrixWorld();
  labels.forEach(([,x,z],i)=>{
    const label=el('planLabels').children[i];
    const pt=studio.v(x,0,z).project(overhead);
    label.style.left=(1+pt.x)*50+'%';
    label.style.top=(1-pt.y)*50+'%';
  });
  dirty=true;
}
new ResizeObserver(resize).observe(stage);

// The small locator uses the same bulkheads and door positions as the model.
const scale=42, mapX=(leftEnd+rightEnd)/2, mx=x=>map.width/2+(x-mapX)*scale,mz=z=>map.height/2+(z-.23)*scale;
function locator([x,,z,yaw]) {
  const c=map.getContext('2d');
  c.clearRect(0,0,map.width,map.height);
  const vertex=(u,v)=>c.lineTo(mx(u),mz(v));
  c.beginPath();c.moveTo(mx(leftEnd),mz(hullZ(leftEnd)));
  for(let x=leftEnd;x<=rightEnd;x+=.2)vertex(x,hullZ(x));
  vertex(rightEnd,hullZ(rightEnd));
  for(const p of [...deck.inside].reverse())vertex(...p);
  c.closePath();c.lineWidth=5;c.strokeStyle='#847d94';c.fillStyle='#33303f';c.fill();c.stroke();
  c.save();c.clip();
  const zone=deck.bays.find(b=>x<b.right)??deck.bays.at(-1);
  c.fillStyle='#5b4550';c.fillRect(mx(zone.left),0,(zone.right-zone.left)*scale,map.height);
  c.beginPath();c.moveTo(mx(x),mz(z));c.arc(mx(x),mz(z),110,(yaw-128)*rad,(yaw-52)*rad);c.closePath();
  c.fillStyle='#ffbe983f';c.fill();c.restore();
  c.strokeStyle='#91899c';c.beginPath();
  for(const p of deck.passages) {
    c.moveTo(mx(p.x),mz(hullZ(p.x)));vertex(p.x,p.from);
    c.moveTo(mx(p.x),mz(p.to));vertex(p.x,innerZ(p.x));
  }
  c.stroke();c.lineWidth=9;c.lineCap='round';c.strokeStyle='#b2c5f2';
  for(const port of deck.bays.flatMap(b=>b.ports)){
    c.beginPath();c.moveTo(mx(port-.38),mz(hullZ(port-.38)));vertex(port+.38,hullZ(port+.38));c.stroke();
  }
  c.strokeStyle='#f0b29e';
  for(const u of Object.values(deck.entrances)){
    c.beginPath();c.moveTo(mx(u-deck.opening/2),mz(innerZ(u-deck.opening/2)));vertex(u+deck.opening/2,innerZ(u+deck.opening/2));c.stroke();
  }
  c.font='600 30px Rajdhani, sans-serif';c.textAlign='center';c.fillStyle='#f2ebf4';
  const labels=['Bed 1','Sitting','Living','Bed 2','Bath'];
  deck.bays.forEach(({left,right},i)=>c.fillText(labels[i],mx((left+right)/2),mz(-.22)));
  c.save();c.translate(mx(x),mz(z));c.rotate(yaw*rad);
  c.beginPath();c.moveTo(0,-23);c.lineTo(-14,14);c.lineTo(0,9);c.lineTo(14,14);c.closePath();
  c.strokeStyle='#302732';c.lineWidth=6;c.stroke();c.fillStyle='#ffb396';c.fill();c.restore();
  el('zone').textContent=roomName(x);
}
function draw() {
  const v=mode==='tour'?tourPose(time):layout.view;
  aim(v,canvas.width/canvas.height);
  const plan=mode==='plan';
  cabin.cutaway(plan);
  if(!plan)cabin.reflect(renderer,camera);
  renderer.render(studio.scene,plan?overhead:camera);
  const heading=Math.round(v[3]+360)%360;
  el('name').textContent=plan?'Floor plan':mode==='tour'||userView?roomName(v[0]):views[current][0];
  el('compass').style.transform='rotate('+(plan?0:-heading)+'deg)';
  el('bearing').textContent=plan?'Top view':heading+'°';
  locator(v);
  dirty=false;
}
const thumbs=[];
for(const [i,[name]] of views.entries()) {
  const b=document.createElement('button'),title=document.createElement('span'),thumb=document.createElement('canvas');
  b.className='shot';title.textContent=name;thumb.width=228;thumb.height=148;
  thumbs.push(thumb);b.append(thumb,title);b.onclick=()=>choose(i);strip.append(b);
}
// Build previews when idle without repeatedly reallocating the full-size canvas.
const mini=new THREE.WebGLRenderTarget(228,148);
mini.texture.colorSpace=THREE.SRGBColorSpace;
const pixels=new Uint8Array(228*148*4);
function thumbnail(i){
  const thumb=thumbs[i],{width:w,height:h}=thumb;
  aim(views[i][1],w/h);
  cabin.reflect(renderer,camera);
  renderer.setRenderTarget(mini);renderer.render(studio.scene,camera);
  renderer.readRenderTargetPixels(mini,0,0,w,h,pixels);renderer.setRenderTarget(null);
  const c=thumb.getContext('2d'),bitmap=c.createImageData(w,h),stride=w*4;
  for(let j=0;j<h;j++) bitmap.data.set(pixels.subarray(j*stride,(j+1)*stride),(h-j-1)*stride);
  c.putImageData(bitmap,0,0);
  if(i===thumbs.length-1)mini.dispose();
  aim(layout.view,canvas.width/canvas.height);camera.updateMatrixWorld();
}
function choose(index) {
  current=(index+views.length)%views.length;
  layout.view=views[current][0]==='Chair view'?
    seatedView(layout.objects['Living · High-backed chair']):[...views[current][1]];
  placeCamera(layout.view);
  userView=false;modeSwitch('walk',false);
  el('count').textContent=String(current+1).padStart(2,'0')+' / '+views.length;
  Array.from(strip.children).forEach((b,i)=>pressed(b,i===current));
  const view=strip.children[current].getBoundingClientRect(),area=strip.getBoundingClientRect();
  if(view.left<area.left||view.right>area.right)
    strip.scrollLeft+=view.left-area.left-(area.width-view.width)/2;
  if(!el('reference').hidden&&!customURL)showStill(views[current][2]);
  syncCam();dirty=true;
}
el('next').onclick=()=>choose(current+1);el('prev').onclick=()=>choose(current-1);
el('resetCam').onclick=()=>choose(current);
function jump(x,z){
  modeSwitch('walk');
  layout.view[0]=x;layout.view[2]=z;
  placeCamera(layout.view);syncCam();changedView();
}
map.onclick=e=>{
  const r=map.getBoundingClientRect();
  const x=((e.clientX-r.left)/r.width-.5)*map.width/scale+mapX;
  const z=((e.clientY-r.top)/r.height-.5)*map.height/scale+.23;
  jump(x,z);
};
function updateHelp(){
  el('navHelp').innerHTML=mode==='walk'?'Drag to look &nbsp; · &nbsp; <b>W A S D</b> move &nbsp; · &nbsp; <b>Q E</b> height':
    mode==='plan'?(edit?'Drag furniture to move it':'Click a spot to explore from there'):'<b>Space</b> play / pause';
}
function playback(play) {
  playing=play;
  el('play').textContent=play?'Pause':time>=tourDuration?'Replay':'Play';
}
function seek(t,play=false) {
  time=clamp(t,0,tourDuration);
  el('time').value=time;
  el('time').style.setProperty('--fill',100*time/tourDuration+'%');
  el('elapsed').textContent=time.toFixed(1)+' / '+tourDuration+' s';
  playback(play);dirty=true;
}
function modeSwitch(next,keepView=true){
  if(mode==='tour'&&keepView&&next!=='tour'){
    layout.view=tourPose(time);changedView();syncCam();
  }
  held.clear();drag=null;
  mode=next;
  if(!ref.hidden&&!customURL&&next==='plan')showStill('layout');
  stage.classList.toggle('tour',mode==='tour');stage.classList.toggle('plan',mode==='plan');
  el('planLabels').hidden=mode!=='plan';
  for(const b of el('modes').children)pressed(b,b.dataset.mode===mode);
  el('jump').textContent=mode==='plan'?'Explore ↗':'Floor plan ↗';
  el('movement').hidden=el('cameraSection').hidden=mode!=='walk';
  el('planSection').hidden=mode!=='plan';
  el('transport').hidden=mode!=='tour';el('cameras').hidden=mode==='tour';
  if(mode==='tour')seek(0,!reduced);else playback(false);
  updateHelp();dirty=true;
}
for(const b of el('modes').children)b.onclick=()=>modeSwitch(b.dataset.mode);
el('jump').onclick=()=>modeSwitch(mode==='plan'?'walk':'plan');
el('time').max=tourDuration;
el('time').oninput=e=>seek(Number(e.target.value));
el('rewind').onclick=()=>seek(0);
el('play').onclick=()=>seek(time>=tourDuration?0:time,!playing);

function move(forward,right,up) {
  const yaw=layout.view[3]*rad;
  walk(layout.view,Math.sin(yaw)*forward+Math.cos(yaw)*right,up,-Math.cos(yaw)*forward+Math.sin(yaw)*right);
  syncCam();changedView();
}
function pointerRay(e) {
  const rect=canvas.getBoundingClientRect(),ray=new THREE.Raycaster();
  const cursor={x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height};
  ray.setFromCamera(cursor,mode==='plan'?overhead:camera);
  return ray;
}
function planPoint(ray) {
  return studio.items.get(selected).root.parent.worldToLocal(ray.ray.origin.clone());
}
function selectAt(e) {
  const ray=pointerRay(e);
  if(mode==='plan'&&!edit) {
    const {x,z}=ray.ray.origin;
    if(x>=leftEnd&&x<=rightEnd&&z<innerZ(x)&&z>hullZ(x)) jump(x,z);
    return;
  }
  const roots=studio.scene.children.filter(root=>root.visible&&(mode!=='plan'||studio.items.has(root.name)));
  const hit=ray.intersectObjects(roots,true).find(({object:o})=>{
    if(!o.isMesh||o.userData.pass)return false;
    for(let p=o;p;p=p.parent)if(!p.visible)return false;
    return true;
  });
  let object=hit?.object;
  while(object&&!studio.items.has(object.name))object=object.parent;
  if(object){
    selected=object.name;editing(true);syncObject();
    if(mode==='plan'){
      const {x,z}=layout.objects[selected];
      const point=planPoint(ray);
      drag.offset={x:x-point.x,z:z-point.z};
    } else {
      if(document.body.classList.contains('focus'))expand(false);
      message(selected);
    }
  }
}
canvas.onpointerdown=e=>{
  if(drag||e.button!==0||mode==='tour')return;
  canvas.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
  if(mode==='plan'&&edit)selectAt(e);
};
canvas.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.moved&&Math.hypot(dx,dy)<4)return;
  Object.assign(drag,{x:e.clientX,y:e.clientY,moved:true});
  if(drag.offset) {
    const point=planPoint(pointerRay(e));
    for(const key of ['x','z']) {
      const [,lo,hi]=placement[key];
      layout.objects[selected][key]=clamp(Math.round((point[key]+drag.offset[key])*100)/100,lo,hi);
    }
    arrange();syncPosition();
  }
  if(mode==='walk'){
    layout.view[3]=(layout.view[3]-dx*.205+360)%360;
    layout.view[4]=clamp(layout.view[4]+dy*.205,-88,88);
    changedView();
  }
};
canvas.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return;
  if(!drag.moved&&!(mode==='plan'&&edit))selectAt(e);
  drag=null;
};
canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(drag?.id===e.pointerId)drag=null;};
canvas.onwheel=e=>{
  if(mode!=='walk')return;
  e.preventDefault();move(-clamp(e.deltaY,-130,130)*.003,0,0);
};
function expand(on){
  document.body.classList.toggle('focus',on);
  el('focus').title=on?'Restore panels (Esc)':'Expand view (F)';
  el('focus').setAttribute('aria-label',el('focus').title);
  canvas.focus({preventScroll:true});
}
el('focus').onclick=()=>expand(!document.body.classList.contains('focus'));
window.onkeydown=e=>{
  if(e.key==='Escape')return expand(false);
  if(e.ctrlKey||e.metaKey||e.altKey||e.target.matches('input,select'))return;
  const k=e.key.toLowerCase();
  if(k==='f'&&!e.repeat)el('focus').click();
  if(mode==='tour'&&k===' '&&!e.target.matches('button')){
    e.preventDefault();if(!e.repeat)el('play').click();
  }
  if(mode==='walk'&&['w','a','s','d','q','e','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){
    e.preventDefault();held.add(k);
  }
};
window.onkeyup=e=>held.delete(e.key.toLowerCase());
window.onblur=()=>{held.clear();drag=null;};
for(const b of el('movement').children) {
  const k=b.dataset.key;
  const step=()=>move(k==='w'?.13:k==='s'?-.13:0,k==='a'?-.13:k==='d'?.13:0,0);
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);step();held.add(k);};
  b.onlostpointercapture=()=>held.delete(k);
  b.onclick=e=>{if(e.detail===0)step();};
}

el('save').onclick=()=>{
  const data={...layout,view:mode==='tour'?tourPose(time):layout.view};
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  a.download='crusher-layout.json';a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
el('open').onclick=()=>el('layout').click();
el('layout').onchange=async e=>{
  const [file]=e.target.files;
  if(!file)return;
  e.target.value='';
  try {
    layout=layoutFor(names,JSON.parse(await file.text()));
    modeSwitch('walk',false);applyAll();changedView();
    message('Loaded '+file.name);
  } catch(err) {message('Kept your layout. '+err.message);}
};

// Only request a local reference on demand. The portable page also accepts
// a manually selected image when the reference folder is elsewhere.
const ref=el('reference'),img=ref.querySelector('img'),still=el('still');
const stills=['layout','bedroom1-1','bedroom1-2','bedroom1-3','bedroom1-4','midroom1','midroom2',
  'bedroom2-1','bedroom2-2','bedroom2-3','bedroom2-4','window','wall','wall2','room'];
for(let i=2;i<=21;i++) {
  const suffix=i===10?'-entrance':[11,12,16,17,18].includes(i)?'-bed':i>=13?'-sitting':'';
  stills.push('room'+i+suffix);
}
for(const name of stills)still.add(new Option('crusher-'+name,name));
let customURL=null;
function closeStill(){
  if(customURL)URL.revokeObjectURL(customURL);
  customURL=null;
  img.removeAttribute('src');ref.hidden=true;
}
function showStill(name) {
  closeStill();still.value=name;img.alt='crusher-'+name;
  img.src='../reference/crusher-'+name+'.png';ref.hidden=false;
}
el('remove').onclick=closeStill;
el('swap').onclick=()=>ref.classList.toggle('left');
el('compare').onclick=()=>ref.hidden?showStill(mode==='plan'?'layout':views[current][2]):closeStill();
still.onchange=()=>showStill(still.value);
el('refBack').onclick=()=>showStill(stills[(still.selectedIndex+stills.length-1)%stills.length]);
el('refNext').onclick=()=>showStill(stills[(still.selectedIndex+1)%stills.length]);
el('browse').onclick=()=>el('picture').click();
img.onerror=()=>{img.alt='Use Browse to select a local still.';};
el('picture').onchange=e=>{
  const [file]=e.target.files;
  if(!file)return;
  e.target.value='';closeStill();customURL=URL.createObjectURL(file);
  img.src=customURL;img.alt=file.name;still.selectedIndex=-1;ref.hidden=false;
};

let last=performance.now(),nextThumb=0;
function frame(now){
  const dt=Math.min(.1,Math.max(0,(now-last)/1000));last=now;
  if(!document.hidden) {
    if(mode==='walk'&&held.size) {
      const down=(...keys)=>Number(keys.some(k=>held.has(k)));
      const f=down('w','arrowup')-down('s','arrowdown'),r=down('d','arrowright')-down('a','arrowleft');
      const speed=dt*1.84/Math.max(1,Math.hypot(f,r));
      move(f*speed,r*speed,dt*(down('e')-down('q')));
    }
    if(playing)seek(time+dt,time+dt<tourDuration);
    for(const key of Object.keys(doors)){
      const t=Number(layout.doors[key]);
      if(t===opened[key])continue;
      opened[key]+=clamp(t-opened[key],-dt*1.25,dt*1.25);
      const u=opened[key];cabin.slide(key,u*u*(3-2*u));dirty=true;
    }
    if(dirty)draw();
    else if(mode==='walk'&&nextThumb<thumbs.length&&!drag&&!held.size)thumbnail(nextThumb++);
  }
  requestAnimationFrame(frame);
}
applyAll();resize();choose(0);draw();
el('load').hidden=true;
document.fonts.ready.then(()=>dirty=true);
requestAnimationFrame(frame);
