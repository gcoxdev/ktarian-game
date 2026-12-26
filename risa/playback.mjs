import { makeRisaRoom } from './room.mjs';
import { makeRisaHeadset } from './headset.mjs';
import { readRoomLayout, headsetPose } from './settings.mjs';
import { openingPose, headsetStart } from './opening.mjs';
import { aimRisaCamera, fitHeadset } from './views.mjs';

// The opening owns neither the game clock nor the playfield camera. Its
// last frame becomes a static background, refreshed only on a resize.
export function createRisaPlayback(T, renderer, disposeObject) {
  const room=makeRisaRoom(T);
  const layout=readRoomLayout([...room.objects.keys()]);
  room.apply(layout);
  const camera=new T.PerspectiveCamera(50,1,.017,80);
  const lens=new T.PerspectiveCamera(40,1,1,1500);
  const canvas=renderer.domElement;
  const duration=headsetStart+layout.headset.duration;
  let device, backdrop, shadowsReady=false;

  function drawRoom(view,veil,time,target=null) {
    aimRisaCamera(camera,view,canvas.width/canvas.height);
    room.setOpening(veil,time,layout.room.fan);
    const shadows=renderer.shadowMap;
    const {autoUpdate,type}=shadows;
    const tone=renderer.toneMapping;
    try {
      renderer.toneMapping=T.NoToneMapping;
      shadows.type=T.PCFShadowMap;
      shadows.autoUpdate=false;
      shadows.needsUpdate=!shadowsReady;
      renderer.setRenderTarget(target);
      renderer.render(room.scene,camera);
      shadowsReady=true;
    } finally {
      renderer.setRenderTarget(null);
      renderer.toneMapping=tone;
      shadows.autoUpdate=autoUpdate;
      shadows.type=type;
    }
  }

  function lastFrame() {
    if(!backdrop || backdrop.width!==canvas.width || backdrop.height!==canvas.height) {
      backdrop?.dispose();
      backdrop=new T.WebGLRenderTarget(canvas.width,canvas.height,{samples:4});
      backdrop.texture.colorSpace=T.SRGBColorSpace;
      drawRoom(layout.introView,100,headsetStart,backdrop);
    }
    return backdrop.texture;
  }

  function draw(seconds) {
    const take=openingPose(seconds,layout.introView);
    if(!take.headset) {
      drawRoom(take.view,take.veil,seconds);
    } else {
      device ??= makeRisaHeadset(T);
      device.scene.background=lastFrame();
      const pose=headsetPose((seconds-headsetStart)/layout.headset.duration);
      lens.aspect=canvas.width/canvas.height;
      fitHeadset(device,lens,pose);
      lens.updateProjectionMatrix();
      device.update(layout.headset,pose,lens);
      const tone=renderer.toneMapping;
      renderer.toneMapping=T.NoToneMapping;
      try { renderer.render(device.scene,lens); }
      finally { renderer.toneMapping=tone; }
    }
    return take.fade;
  }

  // Dissolve from the full-brightness bed shot into the field over a
  // dimmed copy of that same shot, without moving the playfield camera.
  const overlay=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({
    transparent:true, depthTest:false, depthWrite:false, toneMapped:false
  }));
  const ortho=new T.OrthographicCamera(-1,1,1,-1,0,2);
  ortho.position.z=1;
  function dissolve(opacity) {
    overlay.material.map=lastFrame();
    overlay.material.opacity=opacity;
    const clear=renderer.autoClear;
    renderer.autoClear=false;
    try { renderer.render(overlay,ortho); }
    finally { renderer.autoClear=clear; }
  }

  function dispose() {
    const maps=new Set();
    for(const scene of [room.scene,device?.scene]) {
      if(!scene) continue;
      scene.traverse(o=>{ if(o.material?.map) maps.add(o.material.map); });
      disposeObject(scene);
    }
    for(const map of maps) map.dispose();
    disposeObject(overlay);
    backdrop?.dispose();
  }
  return {draw,duration,lastFrame,dissolve,dispose};
}
