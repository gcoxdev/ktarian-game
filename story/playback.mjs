import { makeStudio } from '../crusher/studio.mjs';
import { buildCabin } from '../crusher/interior.mjs';
import { furnishCabin } from '../crusher/furnishings.mjs';
import { makeReadyRoom } from '../picard/room.mjs';
import { makeLounge } from '../ten-forward/room.mjs';
import { makeRisaHeadset } from '../risa/headset.mjs';
import { fitHeadset } from '../risa/views.mjs';
import { readRoomLayout,headsetPose } from '../risa/settings.mjs';
import { visitPose,storyLens } from './sequence.mjs';
import { disposeGameObject } from '../game-support.mjs';

function buildVisit(T,id,windowSky){
  if(id==='quarters'){
    const studio=makeStudio(T),cabin=buildCabin(studio,windowSky);
    furnishCabin(studio);
    cabin.cutaway(false);
    cabin.slide('shower',1);
    cabin.illuminate({light:25,cove:25,stars:100});
    return {scene:studio.scene,dispose:cabin.dispose,prepare(p,renderer,camera){
      cabin.slide('main',p.door);
      cabin.reflect(renderer,camera);
    }};
  }
  if(id==='lounge'){
    const lounge=makeLounge(T,true);
    lounge.prepare(false,.15,.86);
    return {scene:lounge.scene,prepare:p=>lounge.slideDoor(p.door)};
  }
  const office=id==='office',room=makeReadyRoom(T,office);
  room.lighting(office?.15:.85,office?.86:1);
  return {scene:room.scene,dispose:room.dispose,prepare(p,renderer,camera){
    room.prepare(p.eye,false,0);
    if(office){
      room.pickup(camera,p);
      room.reflect(renderer,camera,true,false);
    }else room.slideLift(p.door);
  }};
}

// Use a separate camera and colour target. The board's projection, aim and
// simulation never inherit the wearer's field of view or head movement.
export function createVisitPlayback(T,renderer,visit,captureStars){
  const {id,stop}=visit;
  // The ports project a snapshot of the actual game stars along each
  // view ray. At full zoom the final lens maps every texel to itself.
  let sky;
  if(id==='quarters'){
    sky=new T.WebGLRenderTarget(1,1,{depthBuffer:false,generateMipmaps:true,
      minFilter:T.LinearMipmapLinearFilter,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping});
    sky.texture.colorSpace=T.SRGBColorSpace;
  }
  const windowSky=sky&&{texture:sky.texture,projection:new T.Matrix4()};
  let room,skyTime=-1;
  const camera=new T.PerspectiveCamera(65,1,.009,140);
  const lens=new T.PerspectiveCamera(55,1,1,1500);
  const controls=readRoomLayout([]).headset;
  let target,last=-1,device,shadow=true;
  function draw(t,gameTime,review){
    const {width,height}=renderer.domElement;
    const aspect=width/height;
    if(sky && (sky.width!==width || sky.height!==height || skyTime<0)){
      sky.setSize(width,height);
      captureStars(sky);
      skyTime=gameTime;
      const end=visitPose(id,stop,aspect);
      camera.aspect=aspect;camera.fov=storyLens(end.fov,aspect);
      camera.rotation.set(end.pitch*Math.PI/180,-end.yaw*Math.PI/180,0,'YXZ');
      camera.updateProjectionMatrix();camera.updateMatrixWorld();
      windowSky.projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    }
    if(sky && t>=stop){
      // Continue sampling the same colour target, including its exposure
      // and point filtering. Only the slow star drift needs refreshing.
      if(!review && room)releaseRoom();
      if(gameTime-skyTime>=.1){
        captureStars(sky);
        skyTime=gameTime;
      }
      return {texture:sky.texture,flash:0};
    }
    room??=buildVisit(T,id,windowSky);
    const p=visitPose(id,t,aspect);
    if(!target||target.width!==width||target.height!==height){
      target?.dispose();
      target=new T.WebGLRenderTarget(width,height,{samples:2});
      target.texture.colorSpace=T.SRGBColorSpace;
      last=-1;
    }
    const fitting=p.headset>=0&&p.headset<=1;
    const sample=fitting?41:t;
    const map=renderer.shadowMap,{autoUpdate,type,needsUpdate}=map;
    const tone=renderer.toneMapping;
    try{
      renderer.toneMapping=T.NoToneMapping;
      map.type=T.PCFShadowMap;map.autoUpdate=false;map.needsUpdate=shadow;
      if(sample!==last){
        camera.position.set(...p.eye);
        camera.rotation.set(p.pitch*Math.PI/180,-p.yaw*Math.PI/180,0,'YXZ');
        camera.fov=storyLens(p.fov,aspect);
        camera.aspect=aspect;camera.updateProjectionMatrix();camera.updateMatrixWorld();
        room.prepare(p,renderer,camera);
        renderer.setRenderTarget(target);
        renderer.render(room.scene,camera);
        renderer.setRenderTarget(null);
        last=sample;shadow=false;
      }
      if(fitting){
        device??=makeRisaHeadset(T);
        device.scene.background=target.texture;
        const pose=headsetPose(p.headset);
        lens.aspect=aspect;
        fitHeadset(device,lens,pose);lens.updateProjectionMatrix();
        device.update(controls,pose,lens);
        renderer.render(device.scene,lens);
      }
      return {texture:target.texture,fitting,flash:p.flash||0};
    }finally{
      renderer.setRenderTarget(null);
      renderer.toneMapping=tone;
      Object.assign(map,{autoUpdate,type,needsUpdate});
    }
  }
  function releaseRoom(){
    const textures=new Set();
    for(const scene of [room?.scene,device?.scene]){
      if(!scene)continue;
      scene.traverse(o=>{
        if(!o.material)return;
        for(const m of [o.material].flat())for(const v of Object.values(m))
          if(v?.isTexture&&!v.isRenderTargetTexture)textures.add(v);
      });
      if(scene.background?.isTexture&&!scene.background.isRenderTargetTexture)textures.add(scene.background);
      disposeGameObject(scene);
    }
    for(const tex of textures)tex.dispose();
    target?.dispose();room?.dispose?.();
    target=room=device=null;
    renderer.renderLists.dispose();
  }
  function dispose(){
    releaseRoom();
    sky?.dispose();
  }
  return {draw,dispose};
}

// Feathered opposing lids cover the scene and playfield together. Keep
// navigation and dialogs above the lids so a closed-eye shot can be skipped.
export function paintEyes(layer,closed=0,red=0){
  layer.hidden=!closed&&!red;
  if(layer.hidden)return;
  const w=layer.width,h=layer.height,c=layer.getContext('2d');
  c.clearRect(0,0,w,h);
  if(red){
    c.fillStyle='rgba(255,9,12,'+red*.4+')';c.fillRect(0,0,w,h);
  }
  if(closed){
    c.fillStyle='#030208';
    if(closed>=.999)c.fillRect(0,0,w,h);
    else{
      const mid=h*(.49+.1*closed),gap=h*.77*(1-closed);
      c.shadowColor='#030208';c.shadowBlur=14;
      for(const side of [-1,1]){
        const edge=side<0?0:h,y=mid+side*gap*(1-.55*closed);
        c.beginPath();c.moveTo(0,edge);c.lineTo(0,y);
        c.quadraticCurveTo(w*.5,mid+side*gap*(1+.35*closed),w,y);
        c.lineTo(w,edge);c.fill();
      }
      c.shadowBlur=0;
    }
  }
}
