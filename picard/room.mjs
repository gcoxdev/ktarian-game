import { makeBridge } from './bridge.mjs';
import { onBridge, toOffice, bridgeOrigin, bridgeYaw, aftRise, threshold } from './bridge-plan.mjs';
import { makeSceneStudio } from '../scene-lab/studio.mjs';
import { makeRisaHeadset,headsetView } from '../risa/headset.mjs';
import { bridgeX,wallByName,seat,headsetRest,credenza,privacyOpening } from './plan.mjs';
import { buildOfficeShell } from './shell.mjs';
import { makeDecor } from './decor.mjs';

export function makeReadyRoom(T,officeOnly=false){
  // Soft falloff near the floor and ceiling. Add a grazing reflection of
  // the overhead ribbon to metals and a slight nap to the upholstery.
  const stripLevel={value:1};
  function finish(shader){
    shader.uniforms.stripLevel=stripLevel;
    shader.vertexShader='varying vec3 roomPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\nroomPoint=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader='uniform float stripLevel; varying vec3 roomPoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float y=roomPoint.y;
      float rim=1.-max(dot(normalize(vViewPosition),normal),0.);
      outgoingLight*=.68+.32*smoothstep(0.,.52,min(abs(y),abs(2.927-y)));
      // Follow the common wall around the port ramp, as in onBridge().
      if(roomPoint.z < ${threshold}+.713*max(0.,roomPoint.x-${bridgeX+.65})){
        vec2 local=roomPoint.xz-vec2(${bridgeOrigin[0]},${bridgeOrigin[2]});
        float port=abs(dot(local,vec2(${Math.cos(bridgeYaw)},${-Math.sin(bridgeYaw)})));
        float aft=dot(local,vec2(${Math.sin(bridgeYaw)},${Math.cos(bridgeYaw)}));
        float edgeLight=smoothstep(3.4,4.15,port);
        outgoingLight*=.87+.22*smoothstep(.18,1.26,y);
        outgoingLight+=stripLevel*diffuse*vec3(.27,.32,.41)*edgeLight*exp(-5.*abs(y-2.43));
        // Local spill from the warm cove at the top of the science bank.
        float cove=smoothstep(9.92,10.25,aft)*(1.-smoothstep(2.23,2.72,port));
        float aboveDeck=y-${aftRise};
        outgoingLight+=stripLevel*diffuse*vec3(.92,.82,.56)*cove*exp(-9.*abs(aboveDeck-2.246));
        float landing=smoothstep(8.2,9.1,aft)*smoothstep(2.94,3.64,port);
        outgoingLight+=stripLevel*diffuse*vec3(.43,.38,.29)*landing*exp(-1.21*abs(y-2.68));
        // Warm bounce from the diffuser on the inward roll of the vault.
        float roll=smoothstep(2.54,2.85,y)*(1.-smoothstep(2.9,3.,y));
        outgoingLight+=stripLevel*diffuse*vec3(.146,.112,.078)*roll;
        // Spread the reflected strip light over the length of the beam.
        float beam=smoothstep(2.97,3.05,y)*(1.-smoothstep(3.15,4.9,aft));
        outgoingLight+=stripLevel*diffuse*vec3(.13,.121,.096)*beam;
        // Contact shadow underneath the counter and at the deck edge.
        outgoingLight*=1.-cove*(.43*exp(-15.*abs(aboveDeck-.804))+.36*exp(-10.*abs(aboveDeck)));
      }
      if(roughness>.85)outgoingLight+=.065*sqrt(diffuse)*rim*rim;
      if(roughness<.57){
        vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        float lightBand=smoothstep(.23,.66,r.y)+1.4*exp(-56.*abs(.5-r.y));
        float shine=(.57-roughness)*(.12+.57*metalness+.51*rim*rim);
        outgoingLight+=shine*(vec3(.9,.74,.72)*lightBand+vec3(.23,.35,.51)*abs(r.z));
      }
      #include <opaque_fragment>`);
  }
  const s=makeSceneStudio(T,finish);
  const {scene,group,mesh,mat,basic,textile,texture,gradient,grain,random,box,plane,ball,rod,
    cylinder,lathe,rounded,extrude,shadow,glow,batch,pi,palette:m}=s;
  const decor=makeDecor(s);
  const ceiling=group(scene),furniture=group(scene);
  const ambient=new T.HemisphereLight(0xffebd6,0xbd7473,1);
  const key=new T.DirectionalLight(0xffe7c7,1.2);
  key.position.set(.42,5,.21);
  key.castShadow=true;key.shadow.mapSize.set(1536,1536);
  Object.assign(key.shadow.camera,{left:-3.8,right:3.8,bottom:-3.8,top:3.8,near:.3,far:11});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias=-.00036;key.shadow.normalBias=.009;key.shadow.radius=3;
  scene.add(ambient,key);
  const lamps=[];
  function lamp(x,y,z,color,strength){
    const bulb=new T.PointLight(color,strength,5,1.7);
    bulb.position.set(x,y,z);scene.add(bulb);lamps.push({bulb,strength});
  }
  lamp(.22,2.65,.3,0xffecd8,3.52);
  lamp(-1.41,2.51,-1.31,0xffdbb5,3.1);
  lamp(1.67,2.13,-.68,0xffdebb,1.63);
  lamp(.94,2.13,1.68,0xb4ceff,1.18);
  const panelMap=texture(256,512,(c,w,h)=>{
    gradient(c,w,h,[[0,'#aa9396'],[.1,'#fff5ef'],[.44,'#f4eced'],[.85,'#e1d7d8'],[1,'#aa8e95']]);
    grain(c,w,h,14,6);
  });
  const walnut=mat(0xffffff,.29,texture(512,256,(c,w,h)=>{
    gradient(c,w,h,[[0,'#582f14'],[.6,'#865127'],[1,'#703712']]);
    for(let i=0;i<540;i++){
      const y=random()*h;
      c.beginPath();c.moveTo(0,y);c.bezierCurveTo(120,y+12,330,y-14,w,y);
      c.strokeStyle=i%2?'#551e154c':'#fcc18132';c.stroke();
    }
    grain(c,w,h,14);
  }));
  const rose=mat(0xbc8c76,.74,panelMap),trim=mat(0x513339,.52);
  const fabric=textile(0xeabd96),oat=textile(0xf0dfc4),piping=textile(0xd7c7b9);
  const strip=basic(0xe2f6ff),black=mat(0x1a1720,.44);
  const materials={rose,trim,black,strip,panelMap,walnut,fabric};
  const connector=group(scene);
  const doors=buildOfficeShell(s,decor,materials,ceiling,connector);
  const dock=({x,z,yaw})=>group(furniture,x,0,z,yaw);
  decor.aquarium(dock(wallByName.tank));
  decor.model(dock(wallByName.model),.13,.345);
  decor.lounge(dock(wallByName.lounge),materials);
  decor.shelf(furniture,materials);

  const upholstery={black,oat,piping};
  const swivel=decor.chair(furniture,seat[0],seat[2],pi,upholstery,true);
  decor.chair(furniture,.542,.232,-.296,upholstery);
  decor.chair(furniture,-.337,.117,.167,upholstery);

  // The return is flush with the angled wall. The inside edge sweeps
  // around the chair before widening into the rounded end by the window.
  function desktop(d){
    const p=new T.Shape();
    p.moveTo(-1.996+d*3.04,-1.143+d*.95);
    p.lineTo(-1.112+d*.42,-2.027+d*3.91);
    p.lineTo(-.751-d,-1.315+d);
    p.bezierCurveTo(-.61,-1.074+d,-.421,-1.14+d,-.18,-1.13+d);
    p.bezierCurveTo(.28,-1.123+d,.679,-1.267+d,.955-d,-1.128+d);
    p.bezierCurveTo(1.266-d,-.972,1.156-d,-.619-d,.798,-.575-d);
    p.lineTo(-.71,-.391-d);
    p.quadraticCurveTo(-1.037,-.347-d,-1.308,-.565-d);
    p.closePath();
    return p;
  }
  shadow(furniture,-.343,.007,.816,3.661,1.571,.87,true);
  for(const x of [-.995,.797]){
    const support=group(furniture,x,0,x<0?.882:.863,x<0?.477:0);
    box(support,black,0,.03,0,.071,.056,.483,.011);
    for(const j of [-1,1])
      box(support,black,0,.352,j*.217,.058,.692,.061,.009).rotation.x=j*.066;
  }
  const anchor=dock(wallByName.desk);
  box(anchor,trim,0,.356,.126,1.027,.711,.238,.017);
  for(const [material,y,h,inset] of [[black,.664,.035,.023],[walnut,.702,.047,0]]){
    const slab=extrude(furniture,material,desktop(inset),h,0,.005);
    slab.rotation.x=-pi/2;slab.position.y=y;
  }
  // Off-axis projection in the plane of the lacquer. Only the area over
  // the desk is rendered, and the near plane clips everything below it.
  const gloss=new T.WebGLRenderTarget(1024,528);
  const glass=basic(0x434150,gloss.texture),matte=basic(0x17131d);
  const face=new T.ShapeGeometry(desktop(.068),32);
  const {position,uv}=face.attributes;
  face.computeBoundingBox();
  const {min,max}=face.boundingBox;
  const x1=min.x,x2=max.x,z1=-max.y,z2=-min.y;
  for(let i=0;i<position.count;i++)
    uv.setXY(i,(position.getX(i)-x1)/(x2-x1),(-position.getY(i)-z1)/(z2-z1));
  const deskHeight=.754;
  const surface=mesh(scene,face,glass,0,deskHeight+.001,0);
  surface.rotation.x=-pi/2;
  const bounce=new T.PerspectiveCamera();
  bounce.rotation.x=pi/2;
  const deskArea=new T.Box3(s.v(x1,.75,z1),s.v(x2,.76,z2));
  const frustum=new T.Frustum(),clip=new T.Matrix4();
  function reflect(renderer,camera,enabled,allDirections=false){
    if(!office.visible)return;
    const {x,y,z}=camera.position,near=y-surface.position.y;
    surface.material=enabled&&near>=.01?glass:matte;
    if(!enabled||near<.01)return;
    camera.updateMatrixWorld();
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    if(!allDirections&&!frustum.setFromProjectionMatrix(clip).intersectsBox(deskArea))return;
    bounce.position.set(x,surface.position.y-near,z);
    bounce.projectionMatrix.makePerspective(x1-x,x2-x,z2-z,z1-z,near,60);
    bounce.projectionMatrixInverse.copy(bounce.projectionMatrix).invert();
    surface.visible=false;
    const saved=renderer.getRenderTarget();
    renderer.setRenderTarget(gloss);renderer.render(scene,bounce);renderer.setRenderTarget(saved);
    surface.visible=true;
  }
  const top=group(furniture,0,deskHeight+.002,0);
  decor.terminal(top,-.47,0,.824);
  const amber=mat(0xf76f2d,.13,null,{opacity:.38,transparent:true,depthWrite:false});
  const stand=group(top,.714,0,.983,-.401);
  box(stand,m.pewter,0,.01,0,.266,.02,.138,.005);
  for(const j of [-1,1])box(stand,amber,0,.077,j*.064,.298,.154,.009,.004);
  for(let j=0;j<4;j++){
    const file=group(stand,(j-1.5)*.009,.092+j*.008,-.041+j*.027);
    file.rotation.x=.125;
    box(file,j%2?m.plum:m.groove,0,0,0,.246,.135,.006,.002);
    box(file,m.gold,0,.064,.003,.241,.003,.001);
    for(let k=0;k<4;k++)box(file,k?m.bronze:m.cream,-.047,.051-k*.009,.003,.112-k*.013,.003,.001);
    box(file,m.black,.077,.029,.003,.062,.042,.001);
  }
  const gem=group(top,.874,.029,.76,-.61);
  const quartz=mat(0xc9e6ef,.08,null,{flatShading:true,transparent:true,opacity:.43,side:T.DoubleSide});
  for(const j of [-1,1]){
    mesh(gem,new T.CylinderGeometry(.028,.031,.052,6),quartz,.026*j,0,0).rotation.z=-j*pi/2;
    mesh(gem,new T.ConeGeometry(.028,.039,6),quartz,.0715*j,0,0).rotation.z=-j*pi/2;
  }
  batch(ceiling);
  // Keep the swivel chair and doors independent of the stationary furnishings.
  scene.attach(swivel);batch(furniture);batch(swivel);
  furniture.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.castShadow=true});
  const rig=makeRisaHeadset(T),headset=rig.mount;
  const controls={separation:72,elevation:8,power:40};
  rig.update(controls,{ray:0,light:.1,glow:0,opacity:1,red:0});
  scene.add(headset);
  headset.scale.setScalar(.001);
  const start=s.v(...headsetRest);
  start.y+=.0005-new T.Box3().setFromObject(headset).min.y;
  const contact=group(scene,start.x,credenza.top+.001,start.z,credenza.yaw);
  const pool=shadow(contact,0,0,.025,.334,.295,.39);
  const shade=pool.material=pool.material.clone();
  for(const j of [-1,1])shadow(contact,j*.081,0,.055,.064,.166).material=shade;
  const initial=new T.Quaternion().setFromEuler(new T.Euler(0,credenza.yaw,0));
  const carry=new T.Quaternion(),rotation=new T.Euler(),point=new T.Vector3();
  function pickup(camera,pose,hideChair=false){
    swivel.visible=!hideChair;
    const {lift=0,fit=0,opacity=1,light=0,ray=0,yaw=0,chairYaw=0}=pose||{};
    const seated=Math.hypot(camera.position.x-seat[0],camera.position.z-seat[2])<.17;
    swivel.rotation.set(0,pi+(pose?-chairYaw*pi/180:seated?camera.rotation.y:0),0);
    // Lift clear of the wood first. Carry the device below the gaze as the
    // chair swivels. Only the last movement aligns it with the eyes.
    const lag=(chairYaw-yaw)*pi/180;
    carry.setFromEuler(rotation.set(0,-yaw*pi/180-lag*.32,0,'YXZ'));
    point.set(.062,-.168,-.351).applyQuaternion(carry).add(camera.position);
    headset.position.copy(start).lerp(point,lift);
    headset.position.y+=.084*Math.sin(lift*pi);
    if(fit){
      const {distance,fov}=headsetView(camera.aspect);
      point.set(0,0,-distance*.001).applyQuaternion(camera.quaternion).add(camera.position);
      headset.position.lerp(point,fit);
      camera.fov+=(fov-camera.fov)*fit*opacity;
      camera.updateProjectionMatrix();
    }
    carry.setFromEuler(rotation.set(-.194,rotation.y-.094,-.063+.22*lag,'YXZ'));
    headset.quaternion.copy(initial).slerp(carry,lift).slerp(camera.quaternion,fit);
    shade.opacity=.42*Math.max(0,1-lift*5);
    contact.visible=lift<.2;
    rig.update(controls,{ray,glow:ray*opacity,light,opacity,red:0});
  }
  function lensPosition(camera){
    // Millimetres in the headset rig. The two arms are mirror images.
    const lens=s.v(controls.separation/2,controls.elevation,-61);
    lens.lerp(s.v(31.5,0,0),.068);
    return headset.localToWorld(lens).project(camera).toArray();
  }
  // The two spaces share a doorway, the camera and the renderer. Cull the
  // unoccupied room behind closed doors, including the desk reflection pass.
  const office=group(scene);
  for(const child of [...scene.children]){
    if(child!==office&&child!==connector&&!child.isLight)office.add(child);
  }
  const bridge=officeOnly?null:makeBridge(s,walnut.clone());
  const fill=lamps.length;
  lamp(...toOffice(0,3.52,2.32),0xfff6e2,8.1);
  lamp(...toOffice(0,3.2,6.85),0xfff6e8,8.8);
  lamp(...toOffice(.24,2.91,9.48),0xfff3d9,4.05);
  for(const sign of [-1,1])lamp(...toOffice(3.83*sign,2.16,2.363),0xfff4dc,1.27);
  function prepare([x,,z],plan,opening){
    const aboard=onBridge(x,z);
    const showOffice=plan||!aboard||opening>0;
    const updateShadows=showOffice&&!office.visible;
    office.visible=showOffice;
    if(bridge){
      bridge.root.visible=plan||aboard||opening>0;
      bridge.ceiling.visible=!plan;
    }
    ceiling.visible=!plan;
    lamps.forEach(({bulb},i)=>bulb.visible=i<fill?office.visible:!!bridge?.root.visible);
    doors(opening,plan?1:privacyOpening(x,z));
    return updateShadows;
  }
  function lighting(intensity,accent){
    stripLevel.value=accent;
    bridge?.lighting(accent);
    ambient.intensity=1.22*intensity;key.intensity=1.16*intensity;
    for(const {bulb,strength} of lamps)bulb.intensity=strength*intensity;
    strip.color.set(0xe3f6ff).multiplyScalar(accent);
  }
  return {scene,prepare,reflect,lighting,pickup,lensPosition,slideLift:bridge?.slideLift,dispose:()=>gloss.dispose()};
}
