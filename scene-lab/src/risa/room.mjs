import { makeRisaTable } from './table.mjs';
import { makeTerrace } from './terrace.mjs';
import { risaMaterials, tileFloor } from './materials.mjs';
import { roomPlan } from './settings.mjs';

export const openingVeilZ=2.94;
const foot=.3048;
const headerHeight=1.5*foot;

// Section between the two inside post faces. Y=0 is the underside
// of the lintel. Only its last foot at either end drops below it.
export function pillarFrameProfile(halfSpan) {
  const opening=halfSpan-foot;
  return [
    [-halfSpan,headerHeight], [halfSpan,headerHeight],
    [halfSpan,-foot], [opening,-foot], [opening,0],
    [-opening,0], [-opening,-foot], [-halfSpan,-foot]
  ];
}

export function makeRisaRoom(T) {
  const scene = new T.Scene();
  const m = risaMaterials(T);
  const { random, mat, plaster, ivory, bronze, walnut, teak, cane } = m;
  const pi = Math.PI, tau = 2*pi;
  const V = (x,y,z) => new T.Vector3(x,y,z);
  const objects = new Map();
  function group(parent, x=0, y=0, z=0, heading=0) {
    const g = new T.Group();
    g.position.set(x,y,z);
    g.rotation.y = heading;
    parent.add(g);
    return g;
  }
  function item(name, x, y, z, heading=0) {
    const root = group(scene,x,y,z,heading);
    root.name = name;
    objects.set(name, {root, home:root.position.clone(), heading});
    return root;
  }
  const colors = new Map();
  function mesh(parent, geo, material, x=0,y=0,z=0) {
    if (typeof material === 'number') {
      if (!colors.has(material)) colors.set(material,mat(material));
      material = colors.get(material);
    }
    const obj = new T.Mesh(geo, material);
    obj.position.set(x,y,z);
    obj.receiveShadow = !material.isMeshBasicMaterial;
    obj.castShadow = obj.receiveShadow && !material.transparent;
    parent.add(obj);
    return obj;
  }
  function box(g,m,x,y,z,w,h,d) {
    const geo=new T.BoxGeometry(w,h,d);
    // Keep plaster grain at a constant scale across walls and narrow beams.
    if(m===plaster || m===ivory) {
      const {normal,uv}=geo.attributes;
      for(let i=0;i<uv.count;i++)
        uv.setXY(i,uv.getX(i)*(normal.getX(i)?d:w),uv.getY(i)*(normal.getY(i)?d:h));
    }
    return mesh(g,geo,m,x,y,z);
  }
  function ball(g,m,x,y,z,w,h=w,d=w) {
    const o=mesh(g,new T.SphereGeometry(1,20,12),m,x,y,z);
    o.scale.set(w,h,d);
    return o;
  }
  function cylinder(g,m,x,y,z,r,h,top=r,segments=32) {
    return mesh(g,new T.CylinderGeometry(top,r,h,segments),m,x,y,z);
  }
  function tube(g,m,r,points,n=14) {
    const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)));
    return mesh(g,new T.TubeGeometry(curve,n,r,7),m);
  }
  function turned(g,m,x,y,z,outline) {
    return mesh(g,new T.LatheGeometry(outline.map(p=>new T.Vector2(...p)),40),m,x,y,z);
  }
  function patch(g,m,cols,rows,point) {
    const geo=new T.PlaneGeometry(1,1,cols,rows);
    const p=geo.attributes.position, uv=geo.attributes.uv;
    for(let i=0;i<p.count;i++) p.setXYZ(i,...point(uv.getX(i),uv.getY(i)));
    geo.computeVertexNormals();
    return mesh(g,geo,m);
  }
  function plane(g,m,x,y,z,w,h) {
    return mesh(g,new T.PlaneGeometry(w,h),m,x,y,z);
  }
  function shadow(g,x,y,z,w,d,a=.62,map=m.spot) {
    const o = plane(g,new T.MeshBasicMaterial({map, color:0x1c0e20,transparent:true,opacity:a,depthWrite:false}),x,y,z,w,d);
    o.rotation.x = -pi/2;
    return o;
  }
  const exposure=new T.Vector2();
  const glows=[];
  function halo(g,x,y,z,w,h,opacity,color=0xffb164) {
    const glow=new T.MeshBasicMaterial({map:m.spot,color,blending:T.AdditiveBlending,transparent:true,depthWrite:false});
    glows.push({glow,opacity});
    return plane(g,glow,x,y,z,w,h);
  }

  const architecture=group(scene), roof=group(scene), outside=group(scene);
  const warm = new T.MeshBasicMaterial({color:0xfff5e2});
  const bright = new T.MeshBasicMaterial({color:0xfffdf7});
  const diffuser=m.texture(256,256,(c,w,h)=>{
    // Light scatters across the paper, falling away softly at the frame.
    c.fillStyle='#f8f9f7'; c.fillRect(0,0,w,h);
    for(const wash of [c.createLinearGradient(0,0,w,0),c.createLinearGradient(0,0,0,h)]) {
      for(const [t,alpha] of [[0,.15],[.06,.078],[.18,.026],[.4,0]]) {
        const tint='rgba(48,51,53,'+alpha+')';
        wash.addColorStop(t,tint);
        wash.addColorStop(1-t,tint);
      }
      c.fillStyle=wash; c.fillRect(0,0,w,h);
    }
    m.grain(c,11);
  });
  const {halfWidth:eastWall, depth, wallThickness, rugWidth, footRoll, coverRadius}=roomPlan;
  const eastBedX=eastWall-roomPlan.eastBedInset;
  const floor=plane(architecture,m.floor,0,0,0,2*eastWall,depth);
  const {width, height}=floor.geometry.parameters;
  tileFloor(m.floor.map,width,height,rugWidth/2,eastBedX-footRoll-coverRadius);
  floor.rotation.x=-pi/2;
  box(architecture,plaster,-eastWall-wallThickness/2,1.84,0,wallThickness,3.68,depth+2*wallThickness);

  // Matching terrace openings with low stepped screens flanking each passage.
  const screenZ=4.522+wallThickness/2;
  const bayStart=2.298, bayX=(eastWall+bayStart)/2, bayHalf=bayX-bayStart;
  const surround=new T.Shape();
  surround.moveTo(-bayHalf,0).lineTo(-.826,0).lineTo(-.826,2.336)
    .lineTo(-.6,2.336).lineTo(-.6,2.54).lineTo(.6,2.54)
    .lineTo(.6,2.336).lineTo(.826,2.336).lineTo(.826,0)
    .lineTo(bayHalf,0).lineTo(bayHalf,3.66).lineTo(-bayHalf,3.66).closePath();
  for(const side of [-1,1]) {
    box(architecture,plaster,-(eastWall+2.3)/2,1.84,side*(depth+wallThickness)/2,eastWall-2.3,3.68,wallThickness);
    const west=group(architecture,1-eastWall,0,side*3.6,Math.atan2(1,-side));
    box(west,plaster,0,1.84,-wallThickness/2,3.12,3.68,wallThickness);
    for(const dir of [-1,1]) {
      for(let i=0;i<4;i++) {
        const h=.434*(i+1);
        box(architecture,plaster,side*(.802+i*.43),h/2,dir*screenZ,.43,h,wallThickness);
        box(architecture,ivory,side*(.802+i*.43),h,dir*screenZ,.435,.024,wallThickness+.024);
      }
      box(architecture,plaster,side*2.213,2.368,dir*screenZ,.231,1.296,wallThickness);
    }
    // Straight walls across the ends of the east aisle. Local +Z faces
    // the room, with a short perpendicular return hidden behind the pillar.
    const bay=group(architecture,bayX,0,side*3.934,side<0?0:pi);
    box(bay,plaster,side*(bayX-2.216),1.834,-.412,.22,3.668,.804);
    mesh(bay,new T.ExtrudeGeometry(surround,{depth:wallThickness,bevelEnabled:false}),plaster,0,0,-wallThickness);
    const door=item(side<0?'Northeast portal':'Southeast portal',bayX,0,side*3.934,bay.rotation.y);
    for(const s of [-1,1]) {
      const leaf=box(door,m.portalWood,s*.409,1.284,-.399,.811,2.568,.073);
      const uv=leaf.geometry.attributes.uv;
      for(let i=0;i<uv.count;i++) {
        const u=uv.getX(i)*.5+(s<0?0:.5);
        uv.setXY(i,side<0?u:1-u,side<0?uv.getY(i):1-uv.getY(i));
      }
      box(door,m.shade,s*.819,1.171,-.338,.014,2.342,.024);
      // Soft occlusion at the sides of the deep jamb.
      const edge=shadow(door,s*.822,1.19,-.358,.438,4.03,.63);
      edge.rotation.x=0;
    }
    box(door,walnut,0,1.282,-.451,1.674,2.564,.041);
    const lintel=shadow(door,0,2.49,-.349,2.56,.71,.58);
    lintel.rotation.x=0;
    ball(door,bronze,0,2.738,.012,.098,.098,.036);
    ball(door,mat(0xc0d2b0,null,{roughness:.19}),0,2.738,.054,.091);
    shadow(door,0,.009,-.194,2.29,.73,.55);
  }

  // A single plaster reveal with two rises on either side of the rod.
  // Leave eight inches from the rod centreline to each first riser.
  const jamb=1.02, gap=.2032, tread=(jamb-gap)/2;
  const sill=1.39, rise=.32, shoulder=sill+2*rise, head=3.18;
  const wall=new T.Shape();
  wall.moveTo(-4.6,0).lineTo(-4.6,3.66).lineTo(4.6,3.66).lineTo(4.6,0).closePath();
  const opening=new T.Path();
  opening.moveTo(-jamb,head).lineTo(-jamb,shoulder);
  for(let i=2;i>0;i--)
    opening.lineTo(-gap-(i-1)*tread,sill+i*rise).lineTo(-gap-(i-1)*tread,sill+(i-1)*rise);
  opening.lineTo(gap,sill);
  for(let i=1;i<=2;i++)
    opening.lineTo(gap+(i-1)*tread,sill+i*rise).lineTo(gap+i*tread,sill+i*rise);
  opening.lineTo(jamb,head).closePath();
  wall.holes.push(opening);
  const bevelSize=.009;
  const reveal=new T.ExtrudeGeometry(wall,{depth:wallThickness-.02,bevelSize,bevelThickness:.01,bevelSegments:3});
  mesh(architecture,reveal,plaster,eastWall+wallThickness-.01,0,0).rotation.y=-pi/2;

  // The ceiling recess runs from the east pillar pair to the window wall.
  const pillarX=2.29, pillarZ=2.83, pillarHalf=.357;
  const beamBottom=head, ceilingY=beamBottom+headerHeight, beamWidth=.31;
  const clearX=pillarX-pillarHalf, clearZ=pillarZ-pillarHalf;
  const recessX=pillarX+pillarHalf, terraceZ=pillarZ+pillarHalf;
  const innerZ=1.486, recessHalf=innerZ-foot/2;

  // Extrude each divider and its overhead beam as a single profile.
  // The square is open through the full thickness of the partition.
  const divider=new T.Shape();
  divider.moveTo(0,0).lineTo(-foot,0);
  // The bevel adds plaster to the top of the window step. Align each
  // divider with that finished surface and space the other rises evenly.
  const firstStep=shoulder+bevelSize;
  for(let i=0;i<3;i++) {
    const y=firstStep+(beamBottom-firstStep)*i/3;
    divider.lineTo(-(i+1)*foot,y).lineTo(-(i+2)*foot,y);
  }
  divider.lineTo(-4*foot,beamBottom).lineTo(recessX-eastWall,beamBottom)
    .lineTo(recessX-eastWall,ceilingY).lineTo(0,ceilingY).closePath();
  const cutout=new T.Path();
  cutout.moveTo(-2*foot,head-foot).lineTo(-foot,head-foot)
    .lineTo(-foot,head).lineTo(-2*foot,head).closePath();
  divider.holes.push(cutout);
  for(const side of [-1,1]) for(const z of [innerZ,pillarZ]) {
    mesh(architecture,new T.ExtrudeGeometry(divider,{depth:foot,bevelEnabled:false}),
      plaster,eastWall,0,side*z-foot/2);
  }
  // The bottom of the stepped metal plate sits on the shoulder datum.
  const plateBottom=.4895, plateY=shoulder+plateBottom;
  const trim=item('East window ornament',eastWall+wallThickness-.09,plateY,0,-pi/2);
  const metal=mat(0xb4bbcc,null,{metalness:.38,roughness:.24});
  const patina=mat(0xa8aca9,m.stucco,{metalness:.6,roughness:.31});
  for(const s of [-1,1]) {
    const arm=jamb-.37;
    cylinder(trim,metal,s*(jamb-arm/2),0,0,.013,arm).rotation.z=pi/2;
    box(trim,patina,s*(jamb-.016),0,0,.035,.164,.128);
    box(trim,metal,s*.406,0,0,.047,.055,.049);
    for(const y of [-.056,.056]) ball(trim,metal,s*(jamb-.035),y,0,.006);
    box(trim,patina,s*.268,0,0,.235,.688,.049);
    box(trim,patina,0,s*.248,0,.301,.191,.049);
    box(trim,metal,s*.156,0,.03,.017,.319,.018);
    box(trim,metal,0,s*.152,.03,.302,.018,.015);
    box(trim,metal,0,s*.343,.023,.755,.006,.005);
    for(const y of [-.29,.29]) ball(trim,metal,s*.32,y,.028,.015);
  }
  box(trim,patina,0,-.414,0,.47,.151,.046);
  const glass=m.texture(128,128,(c,w,h)=>{
    const reflection=c.createLinearGradient(0,0,w,h);
    for(const [t,color] of [[0,'#676c89'],[.28,'#acb9d7'],[.31,'#dce7f3'],[.49,'#92a4c6'],[.86,'#596785'],[1,'#b6c1d6']])
      reflection.addColorStop(t,color);
    c.fillStyle=reflection; c.fillRect(0,0,w,h);
  });
  box(trim,mat(0xffffff,glass,{emissiveMap:glass,emissive:0x9aa4c0,metalness:.2,roughness:.33}),0,0,.008,.302,.306,.028);
  cylinder(trim,metal,0,-plateBottom-rise,0,.015,2*rise);
  box(trim,metal,0,-plateBottom-.024,0,.057,.049,.05);
  box(trim,patina,0,sill-plateY+.016,0,.164,.035,.128);
  for(const x of [-.056,.056]) ball(trim,metal,x,sill-plateY+.035,0,.006);

  // The sheets above the fan provide the main light. The bed panels
  // add diffuse fill, while the panels over the curtains stay unlit.
  const sheet = new T.MeshBasicMaterial({name:'Ceiling diffuser',map:diffuser});
  const lining = mat(0xfffdf9,diffuser);
  const bedSheet = mat(0xfffdf9,diffuser,{name:'Bed diffuser',emissive:0xffffff,emissiveMap:diffuser});
  const bedRatio = {value:0};
  const panels=[];
  // Share a single soft shadow projection from the centre of the bank.
  // Rays fan out toward the alcoves and taper off below the outer beams.
  const downlight=new T.SpotLight(0xffffff,1,0,pi*.43,.44,0);
  downlight.position.set(0,ceilingY-.09,0);
  downlight.castShadow=true;
  const projectionCamera=downlight.shadow.camera;
  projectionCamera.up.set(0,0,-1);
  Object.assign(projectionCamera,{near:.12,far:ceilingY});
  projectionCamera.updateProjectionMatrix();
  downlight.shadow.mapSize.set(1024,1024);
  downlight.shadow.normalBias=.012;
  downlight.shadow.radius=4;
  scene.add(downlight);
  box(roof,plaster,0,ceilingY+.11,0,2*(eastWall+wallThickness),.22,depth+2*wallThickness);
  const beam=(x,z,w,d)=>box(roof,plaster,x,beamBottom+headerHeight/2,z,w,headerHeight,d);
  const panelX=clearX-beamWidth/2, panelZ=clearZ-beamWidth/2;
  beam(0,0,2*clearX,beamWidth);
  for(const dir of [-1,1]) {
    const z=dir*(clearZ-panelZ/2);
    beam(0,z,beamWidth,panelZ);
    for(const side of [-1,1]) {
      const x=side*(clearX-panelX/2), y=ceilingY-.002;
      plane(roof,sheet,x,y,z,panelX,panelZ).rotation.x=pi/2;
      // An equal-area disc approximates each broad diffuser.
      panels.push(new T.Vector4(x,y,z,panelX*panelZ/pi));
    }
  }
  const centralCount=panels.length;
  function bedPanel(x,z,w,d) {
    const y=3.596, thickness=.06;
    box(roof,bedSheet,x,y,z,w,thickness,d);
    panels.push(new T.Vector4(x,y-thickness/2,z,w*d/pi));
  }
  const westSpan=eastWall-recessX;
  for(const z of [-pillarZ,0,pillarZ]) beam(-recessX-westSpan/2,z,westSpan,beamWidth);
  for(const dir of [-1,1]) {
    beam(.42-eastWall,dir*pillarZ/2,beamWidth,pillarZ-beamWidth);
    for(const x of [-1.14,0,1.14]) beam(x,dir*(terraceZ+4.47)/2,beamWidth,4.47-terraceZ);
    for(const x of [-1.71,-.57,.57,1.71])
      box(roof,lining,x,3.59,dir*(terraceZ+4.47)/2,.87,.045,4.47-terraceZ);
    for(const side of [-1,1]) box(roof,plaster,side*1.947,3.338,dir*4.37,.68,.619,.876);
    box(roof,plaster,0,3.472,dir*4.47,3.215,.458,.676);
    bedPanel(-(recessX+eastWall-.565)/2,dir*1.93,westSpan-.565,1.2);
    bedPanel((recessX+eastWall)/2,dir*2.158,westSpan,pillarZ-innerZ-foot);
  }
  box(roof,m.shade,(recessX+eastWall)/2,3.635,0,eastWall-recessX,.038,2*recessHalf);
  const enamel=mat(0xf6f4ee,null,{emissive:0x65605c,roughness:.5});
  const fan=item('Ceiling fan',0,beamBottom,0);
  const fanDrop=.49, bladeHalfWidth=.0815, tipRadius=.022;
  const bladeRoot=.308, bladeLength=.721;
  const bladeTip=bladeRoot-bladeHalfWidth+bladeLength;
  cylinder(fan,enamel,0,-fanDrop/2,0,.056,fanDrop);
  cylinder(fan,enamel,0,-.05,0,.104,.11,.175);
  cylinder(fan,enamel,0,-fanDrop+.096,0,.073,.043);
  // Leave the downrod visible between blades when the fan is stopped.
  const fanRest=pi/4;
  const rotor=group(fan,0,-fanDrop,0,fanRest);
  // Smooth, uninterrupted opal dome below the blade mounts.
  const opal=mat(0xfaf8f4,null,{emissive:0x797675,roughness:.34});
  turned(rotor,opal,0,0,0,[[0,-.179],[.04,-.175],[.079,-.164],[.113,-.145],
    [.141,-.119],[.161,-.088],[.172,-.052],[.174,-.025],[.166,.042],
    [.13,.076],[.074,.086],[0,.086]]);
  const paddle=new T.Shape();
  paddle.absarc(bladeRoot,0,bladeHalfWidth,pi/2,pi*1.5);
  paddle.absarc(bladeTip-tipRadius,tipRadius-bladeHalfWidth,tipRadius,-pi/2,0);
  paddle.absarc(bladeTip-tipRadius,bladeHalfWidth-tipRadius,tipRadius,0,pi/2);
  paddle.closePath();
  for(let i=0;i<4;i++) {
    // Pitch around the local span before rotating to the four compass
    // positions. Every blade centreline then sweeps the same level circle.
    const blade=group(rotor);
    blade.rotation.set(.14,i*pi/2,0,'YXZ');
    box(blade,enamel,.223,0,0,.247,.022,.073);
    const skin=new T.ExtrudeGeometry(paddle,{depth:.014,curveSegments:8,bevelSize:.0025,bevelThickness:.0025,bevelSegments:2});
    mesh(blade,skin,enamel,0,.007,0).rotation.x=pi/2;
    for(const x of [.29,.35]) cylinder(blade,m.shade,x,-.01,0,.009,.004);
  }

  const porcelain=mat(0xd2c6ae,m.stucco);
  // One continuous front with the bottom third solid. The five steps
  // rise toward the rim on either side of the opening.
  const lampFace=new T.Shape(), halfHeight=.158, notchBottom=-halfHeight/3;
  const stepHeight=(halfHeight-notchBottom)/5;
  lampFace.moveTo(-.242,-halfHeight).lineTo(.242,-halfHeight).lineTo(.242,halfHeight);
  for(let i=5;i>0;i--) {
    const x=.038*i;
    lampFace.lineTo(x,notchBottom+i*stepHeight).lineTo(x,notchBottom+(i-1)*stepHeight);
  }
  for(let i=1;i<=5;i++) {
    const x=-.038*i;
    lampFace.lineTo(x,notchBottom+(i-1)*stepHeight).lineTo(x,notchBottom+i*stepHeight);
  }
  lampFace.lineTo(-.242,halfHeight).closePath();
  function sconce(col,dir) {
    const g=group(col,0,2.318,-dir*.358,dir<0?0:pi);
    mesh(g,new T.ExtrudeGeometry(lampFace,{depth:.023,bevelEnabled:false}),porcelain,0,0,.1675);
    for(const s of [-1,1]) box(g,porcelain,s*.231,0,.089,.024,2*halfHeight,.178);
    box(g,warm,0,0,.038,.429,.296,.056);
    box(g,bright,0,.059,.084,.216,.174,.02);
    for(const s of [-1,1]) halo(g,0,s*.184,.004,.62,.4,s>0?.18:.12,0xffe2b9);
    halo(g,0,.056,.201,.382,.304,.13,0xffefd3);
  }
  const posts=[];
  const railHeight=2.728, bracketDepth=.118, railMounts=[];
  const railMetal=mat(0xc9cdcd,null,{metalness:.33,roughness:.32});
  for(const side of [-1,1]) for(const dir of [-1,1]) {
    const col=item((dir<0?'North':'South')+(side<0?'west':'east')+' pillar',pillarX*side,0,pillarZ*dir);
    posts.push(col);
    box(col,plaster,0,ceilingY/2,0,2*pillarHalf,ceilingY,2*pillarHalf);
    sconce(col,dir);
    if(dir>0) {
      // Both brackets project north from the face carrying the light.
      const socket=group(col,0,railHeight,-pillarHalf-bracketDepth);
      railMounts.push(socket);
      cylinder(socket,railMetal,0,0,bracketDepth-.012,.071,.024).rotation.x=pi/2;
      cylinder(socket,railMetal,0,0,bracketDepth/2,.031,bracketDepth).rotation.x=pi/2;
      ball(socket,railMetal,0,0,0,.042);
    }
    shadow(col,0,.007,0,1.1,1.1,.68,m.footprint);
  }

  // Each post belongs to two openings. Join only the facing surfaces
  // so the outer corners stay straight all the way to the ceiling.
  const [nw,sw,ne,se]=posts;
  const frames=[];
  function joinPosts(a,b,alongX) {
    const half=alongX?clearX:clearZ;
    const profile=new T.Shape(pillarFrameProfile(half).map(([x,y])=>new T.Vector2(x,y)));
    const lintel=new T.ExtrudeGeometry(profile,{depth:2*pillarHalf,bevelEnabled:false});
    lintel.translate(0,0,-pillarHalf);
    const frame=mesh(scene,lintel,plaster);
    frame.castShadow=false;
    const anchor=(post,offset)=>group(post,alongX?offset:0,beamBottom,alongX?0:offset);
    frames.push({frame,half,start:anchor(a,pillarHalf),end:anchor(b,-pillarHalf)});
  }
  joinPosts(nw,ne,true);
  joinPosts(sw,se,true);
  joinPosts(nw,sw,false);
  joinPosts(ne,se,false);

  // Refit the four frames and south rail after a lab layout edit.
  function spanBetween(member,half,start,end) {
    const a=start.getWorldPosition(V(0,0,0)), b=end.getWorldPosition(V(0,0,0));
    member.position.lerpVectors(a,b,.5);
    member.scale.x=a.distanceTo(b)/(2*half);
    member.quaternion.setFromUnitVectors(V(1,0,0),b.sub(a).normalize());
  }
  // Two inflated fabric panels meet at a piped, slightly drooping seam.
  const cord=mat(0x473030,m.weave);
  const sage=mat(0x98a6a5,m.weave,{bumpMap:m.weave,bumpScale:.0014});
  const olive=mat(0x787563,m.weave);
  function cushion(g,fabric,x,y,z,w,h,d,pitch=0,roll=0,trim=cord) {
    const p=group(g,x,y,z);
    p.rotation.x=pitch;
    p.rotation.z=roll;
    function point(u,v,side) {
      const a=u*2-1,b=1-v*2;
      const fullness=Math.max(0,(1-a*a)*(1-b*b));
      const wrinkles=.014*Math.sin(15*a+2*Math.sin(7*b))*Math.pow(b,6)
        + .018*Math.cos(14*b+2*a)*Math.pow(a,8);
      return [w*.5*a*(1-.08*b*b),h*(side*.5*Math.pow(fullness,.34)
        +.145*a*b+.044*Math.sin(a*6+b*3)+wrinkles),d*.5*b*(1-.068*a*a)];
    }
    sewPanels(p,fabric,trim,point);
    return p;
  }
  function sewPanels(p,fabric,trim,point) {
    patch(p,fabric,36,28,(u,v)=>point(u,v,1));
    patch(p,fabric,32,24,(u,v)=>point(u,1-v,-1));
    const seam=[];
    for(const [x,z,dx,dz] of [[0,0,1,0],[1,0,0,1],[1,1,-1,0],[0,1,0,-1]]) {
      for(let j=0;j<22;j++) seam.push(point(x+dx*j/22,z+dz*j/22,0));
    }
    tube(p,trim,.006,[...seam,seam[0]],120);
  }
  function bedPillow(bed,fabric,trim,x,y,z,w,h,d,pitch,roll,yaw) {
    const p=group(bed,x,y,z);
    // Lean the pillow back, then tilt its entire outline in the bed's frame.
    p.rotation.set(pitch,yaw,roll,'ZYX');
    const up=V(0,1,0).applyQuaternion(p.quaternion.clone().invert());
    sewPanels(p,fabric,trim,(u,v,side)=>{
      const a=2*u-1,b=1-2*v;
      // Carry the filling out to the corners, gathering the fabric at the piping.
      const fill=Math.pow((1-a**4)*(1-b**4),.4);
      const folds=(.044*Math.sin(23*a+4*b)*b**6+.035*Math.cos(17*b-3*a)*a**8
        +.019*Math.sin(38*a-5*b)*b**10+.021*Math.cos(31*b+a*4)*a**6)*(.22+fill);
      const point=V(
        w*.5*a*(1-.035*b**10),
        h*(.5*side*fill+.026*Math.sin(5*a+3*b)+folds),
        d*.5*b*(1-.055*a**10)
      );
      // Compress the underside against the cover, in bed coordinates.
      const height=y+point.dot(up);
      const surface=.673+coverRadius;
      if(height<surface) point.addScaledVector(up,(surface-height)*.9);
      return point.toArray();
    });
  }
  function hanging(g,i,x,y,z,w,h) {
    const panel=group(g,x,y,z);
    const fabric=m.tapestry[i];
    fabric.side=T.DoubleSide;
    const edge=(u,v)=>[(u-.5)*w,v*h-.028*Math.sin(pi*u),.018*Math.sin(15*u+2*v)+.019*Math.sin(6*u+4*v)];
    patch(panel,fabric,30,18,edge);
    cylinder(panel,teak,0,h,0,.012,w+.11).rotation.z=pi/2;
    for(let k=0;k<26;k++) {
      const [px,py,pz]=edge(k/25,0);
      const end=py-.136-random()*.072;
      tube(panel,k%4===1?olive:m.linen,.005,
        [[px,py,pz],[px+.01,py-.09,pz+.004],[px+random()*.036-.018,end,pz+.011]],4);
    }
    const ao=shadow(panel,0,h*.46,-.059,w*1.86,h*1.59,.39);
    ao.rotation.x=0;
  }
  const hangings=item('West tapestries',.063-eastWall,0,0,pi/2);
  for(const side of [-1,0,1]) hanging(hangings,side+1,side*.688,side?1.94:1.8,0,.447,1.03);
  const eastDecor=item('East tapestries',eastWall-.075,0,0,-pi/2);
  for(const side of [-1,1]) {
    hanging(eastDecor,side<0?0:3,side*2.158,1.64,0,.364,1.06);
    const x=side*2.158;
    halo(eastDecor,x,1.122,0,.68,.68,.19);
    box(eastDecor,bright,x,1.122,.034,.213,.213,.044).rotation.z=pi/4;
    for (let i=-1;i<=1;i++) {
      box(eastDecor,bronze,x+.047*i,1.122,.069,.012,.238,.015);
      box(eastDecor,bronze,x,1.122+.047*i,.069,.238,.012,.015);
    }
  }
  const grey=mat(0xd7dae0,m.weave,{bumpMap:m.weave,bumpScale:.0014});
  const piping=mat(0x797683,m.weave);
  function bolster(bed) {
    const roll=group(bed,0,1.268,.259);
    const halfLength=.736;
    // Gather the sleeve at each end. Flatten the underside against the pillows.
    patch(roll,grey,80,48,(u,v)=>{
      const t=2*u-1, a=tau*v, end=Math.pow(t,10);
      const r=.155+end*(.003*Math.cos(17*a+t)+.004*Math.sin(11*a)-.007);
      const y=r*Math.cos(a);
      return [halfLength*t,Math.max(y,y*.72-.026)-.015*(1-t*t),-r*Math.sin(a)];
    });
    for(const s of [-1,1]) {
      // Inset floral rosettes and cord around the circular end seams.
      ball(roll,m.floral,s*(halfLength-.01),0,0,.034,.145,.149);
      mesh(roll,new T.TorusGeometry(.145,.009,8,48),cord,s*(halfLength-.002),0,0).rotation.y=pi/2;
      ball(roll,cord,s*(halfLength+.026),0,0,.011,.026,.026);
    }
  }
  for(const west of [true,false]) {
    const g=item(west?'West bed':'East bed',west ? .03-eastWall : eastBedX,0,0,west?pi/2:-pi/2);
    shadow(g,0,.008,1.29,3.66,3.81,.88,m.footprint);
    box(g,walnut,0,.148,1.262,2.175,.29,2.18);
    box(g,olive,0,.331,1.304,2.289,.306,2.344);
    box(g,cane,0,.499,1.341,2.588,.104,2.581);
    box(g,m.linen,0,.668,1.333,2.464,.253,2.521);
    for(const side of [-1,1]) {
      cylinder(g,teak,1.27*side,.51,1.335,.063,2.575).rotation.x=pi/2;
      cylinder(g,m.linen,1.208*side,.673,1.33,.126,2.504).rotation.x=pi/2;
    }
    cylinder(g,m.linen,0,.669,footRoll,.126,2.425).rotation.z=pi/2;
    cylinder(g,cane,0,.506,2.612,.057,2.573).rotation.z=pi/2;
    // Wrap the cover around the mattress rolls, leaving room for wrinkles.
    const print=m.floral.clone(), length=west?2.14:2.72;
    print.map=print.map.clone(); print.map.repeat.set(2.62,length*.85); print.map.needsUpdate=true;
    print.side=T.DoubleSide;
    const cloth=(u,v)=>{
      const w=2*u-1, b=1-v, x=1.46*Math.abs(w), z=2.832-length*v;
      const ax=Math.max(0,x-1.208)/coverRadius, az=Math.max(0,z-footRoll)/coverRadius;
      const folds=.006*Math.sin(w*35+b*14)+.007*Math.cos(17*b+9*w)
        +.008*Math.sin(w*53+6*b)*b**5+.006*Math.cos(49*b-4*w)*w**8;
      return [Math.sign(w)*(Math.min(x,1.208)+coverRadius*Math.sin(ax)),
        .673+coverRadius*(Math.cos(ax)+Math.cos(az)-1)+folds,
        Math.min(z,footRoll)+coverRadius*Math.sin(az)];
    };
    patch(g,print,88,80,cloth);
    // The folded hem sits a few millimetres proud of the floral cover.
    tube(g,print,.012,Array.from({length:81},(_,j)=>cloth(j/80,.981)),112);
    for(const u of [0,1]) tube(g,cord,.006,Array.from({length:65},(_,j)=>cloth(u,j/64)),96);
    tube(g,cord,.006,Array.from({length:81},(_,j)=>cloth(j/80,0)),112);

    if(west) {
      // The three rectangular pillows overlap from the headboard to the near left.
      for(const [x,y,z,w,d,pitch,roll,yaw] of [
        [.829,1.13,.31,.992,.65,1.23,-.073,.06],
        [.432,1.071,.673,1.19,.59,1.07,-.198,.065],
        [-.52,1.049,.991,1.154,.61,1.01,-.178,-.175]
      ]) {
        shadow(g,x,.846,z+.16,w*1.76,1.22,.96);
        bedPillow(g,sage,cord,x,y,z,w,.275,d,pitch,roll,yaw);
      }
    } else {
      for(const side of [-1,1]) {
        shadow(g,side*.581,.846,.525,1.62,1.32,.84);
        bedPillow(g,grey,piping,side*.581,.995,.51,1.15,.319,.865,.171,-.022*side,0);
      }
      bolster(g);
      shadow(g,0,.848,1.02,1.04,.864,.79);
      cushion(g,m.floral,0,1.047,1.027,.524,.226,.537,.91,-.066).rotation.y=-.044;
    }
  }

  function chair(parent) {
    shadow(parent,0,.008,0,1.52,1.44);
    box(parent,teak,0,.241,0,.844,.134,.79);
    for(const side of [-1,1]) {
      const x=side*.423;
      for(const z of [-.302,.324]) {
        shadow(parent,x,.005,z*.926,.315,.316,.85);
        box(parent,teak,x,.287,z,.082,.568,.078).rotation.x=z*.26;
        box(parent,cane,x,.507,z,.09,.026,.087);
      }
      box(parent,teak,x,.576,0,.112,.085,.928);
      cylinder(parent,cane,x,.572,.452,.058,.084);
      box(parent,teak,x,.659,-.411,.073,.893,.08).rotation.x=-.18;
    }
    box(parent,teak,0,.734,-.42,.814,.722,.06).rotation.x=-.18;
    for(let i=0;i<24;i++) box(parent,cane,0,.46+.025*i,-.397-.00465*i,.836,.008,.012);
    box(parent,teak,0,1.091,-.492,.946,.059,.101);
    cushion(parent,m.floral,0,.374,.02,.903,.185,.898);
    cushion(parent,m.floral,0,.751,-.278,.872,.208,.827,1.38);
  }
  // Only the upper rails and a sloping woven panel show above the west bed.
  // Keep these pieces individually movable like the other chairs.
  function bedsideChair(parent) {
    shadow(parent,0,.009,0,1.47,1.6);
    const back=group(parent,0,.674,-.317);
    back.rotation.x=-.117;
    back.scale.y=1.075;
    box(back,walnut,0,.596,0,.759,1.067,.037);
    for(let j=0;j<64;j++)
      cylinder(back,cane,0,.07+.0165*j,.017,.007,.75,.007,8).rotation.z=pi/2;
    for(const h of [.054,1.139,1.285]) {
      cylinder(back,teak,0,h,0,.036,.875).rotation.z=pi/2;
      for(const s of [-1,1]) cylinder(back,walnut,s*.367,h,0,.04,.053).rotation.z=pi/2;
    }
    for(const s of [-1,1]) {
      const x=s*.39;
      for(const z of [-.318,.334]) shadow(parent,x,.005,z,.26,.26,.85);
      cylinder(back,teak,x,.633,0,.035,1.342);
      ball(back,walnut,x,1.297,0,.043);
      cylinder(parent,teak,x,.357,-.318,.031,.714,.039);
      cylinder(parent,teak,x,.525,.334,.03,1.05,.038);
      cylinder(parent,walnut,x,1.045,.334,.047,.061);
      cylinder(parent,teak,x,1.077,.028,.036,.882).rotation.x=pi/2;
      ball(parent,teak,x,1.077,.469,.036);
    }
    for(const z of [-.318,.334]) box(parent,teak,0,.252,z,.78,.046,.04);
    box(parent,walnut,0,.646,0,.83,.093,.76);
    cushion(parent,olive,0,.765,.022,.806,.174,.75);
  }
  for(const side of [-1,1]) {
    chair(item(side<0?'Northwest chair':'Northeast chair',side<0?-.993:.682,0,side<0?-2.494:-2.619,-side*.294));
    bedsideChair(item(side<0?'Southwest chair':'West reading chair',.534-eastWall,0,-1.798*side,pi/2-.074*side));
  }
  const rug=item('Geometric rug',0,.014,.074);
  box(rug,0x574754,0,-.008,0,rugWidth,.014,4.23);
  plane(rug,m.damask,0,0,0,rugWidth,4.23).rotation.x=-pi/2;
  const leafMap=m.texture(128,256,(c,w,h)=>{
    const rib=c.createLinearGradient(0,0,w,0);
    for(const [u,y] of [[0,'#ced9a3'],[.06,'#bed09c'],[.45,'#e3ecc4'],[.5,'#ffffdd'],[.54,'#c6d5ac'],[1,'#f3f5c8']])
      rib.addColorStop(u,y);
    c.fillStyle=rib; c.fillRect(0,0,w,h);
    c.strokeStyle='#31422233';
    for(let i=1;i<48;i++) for(const s of [-1,1]) {
      c.beginPath(); c.moveTo(64,6*i);
      c.quadraticCurveTo(64+s*38,6*i-7,64+s*65,6*i-37); c.stroke();
    }
    m.grain(c,16);
  });
  const greens=[0x577c47,0x738452,0x355442,0x447358,0x738f56].map(c=>mat(c,leafMap,{side:T.DoubleSide,roughness:.59}));
  function plant(g,x,y,z,size,tall=false,widthScale=1) {
    const p=group(g,x,y,z);
    p.scale.setScalar(size);
    turned(p,tall?teak:bronze,0,0,0,[[.154,0],[.196,.212],[.21,.25],[.205,.276],[.175,.279],[.161,.225]]);
    for(const y of [.038,.205,.256])
      mesh(p,new T.TorusGeometry(.155+.2*y,.006,6,40),tall?cane:bronze,0,y,0).rotation.x=pi/2;
    cylinder(p,0x382321,0,.237,0,.176,.025);
    const tiers=tall?3:1;
    for(let k=0;k<tiers;k++) {
      const stem=group(p,0,.23,0,k*2.21);
      stem.scale.set(widthScale,1,widthScale);
      const cx=tall?.17:0, level=tall?.71+k*.385:0;
      if(tall) tube(stem,olive,.014,[[0,0,0],[.075,level*.34,-.08],[cx*.76,level*.77,.063],[cx,level,0]]);
      for(let i=0;i<26;i++) {
        const branch=group(stem,cx,level,0,i*2.4+random()*.46);
        const w=(.048+random()*.045)*(tall?.36:1), length=.41+random()*.358;
        const rise=.44+.268*random(), reach=.21+i/38, twist=(random()-.5)*1.95;
        patch(branch,greens[i%greens.length],4,13,(u,v)=>{
          const width=w*Math.pow(Math.sin(v*pi),.68), cross=width*(2*u-1);
          return [length*reach*v,rise*v-i*(tall?.037:.024)*v*v+(width-Math.abs(cross))*.48+cross*Math.sin(twist*v),
            cross*Math.cos(twist*v)+twist*.087*Math.sin(v*4)];
        });
      }
    }
  }
  const plum=mat(0x893f42,null,{roughness:.4,metalness:.23});
  function arrangement(g,y,height) {
    const pot=group(g,0,y,0);
    turned(pot,plum,0,0,0,[[.154,0],[.181,.024],[.178,.049],[.073,.097],[.064,.218],
      [.106,.294],[.203,.342],[.216,.372],[.191,.382],[.161,.337],[0,.31]]);
    cylinder(pot,bronze,0,.145,0,.073,.035,.069);
    cylinder(pot,0x301d1d,0,.344,0,.165,.017);
    for(let i=0;i<15;i++) {
      const stem=group(pot,0,.346,0,2.4*i);
      const reach=(.188+.023*i)*height, rise=(.866-.044*i)*height;
      patch(stem,greens[i%5],2,14,(u,v)=>{
        const width=.046*Math.pow(Math.sin(pi*v),.62);
        return [reach*Math.pow(v,1.6),v*rise+.15*Math.sin(pi*v)+width*.32*Math.abs(2*u-1),width*(u*2-1)+.036*v*v];
      });
    }
    for(let i=0;i<3;i++) {
      const tip=[.101*(i-1),.35+height*(.84+.089*i),.107*Math.cos(i*2.4)];
      tube(pot,greens[2],.006,[[0,.337,0],[.047*i,.394+.442*height,0],tip]);
      if(height>1) {
        for(let j=0;j<14;j++) {
          const sprig=group(pot,...tip,2.4*j);
          tube(sprig,greens[j%5],.003,[[0,0,0],[.108,.053,.02],[.183,.03-.108*random(),0]],5);
        }
      }
    }
  }
  makeRisaTable(T,m,greens,{item,group,mesh,cylinder,ball,tube,patch,turned,shadow,exposure});
  for(const side of [-1,1]) {
    const north=item(side<0?'Northwest plant':'Northeast plant',1.688*side,0,-2.72);
    plant(north,0,0,0,1.108,true,.665);
    shadow(north,0,.012,0,.855,.875);
    const stand=item(side<0?'East window left stand':'East window right stand',eastWall-.529,0,side*2.073,-pi/2);
    const rattan=mat(0x633829,m.weave);
    for(const a of [-1,1]) {
      tube(stand,walnut,.024,[[a*.26,0,.24],[a*.26,.376,.241],[a*.262,.482,0],[a*.26,.376,-.241],[a*.26,0,-.241]]);
      tube(stand,teak,.021,[[-.26,.036,.241*a],[-.168,.232,.241*a],[.169,.232,.241*a],[.26,.036,.241*a]]);
      box(stand,walnut,0,.34,a*.237,.52,.048,.041);
    }
    shadow(stand,0,.008,0,1.14,1.18);
    box(stand,rattan,0,.357,0,.527,.047,.493);
    arrangement(stand,.384,.804);
  }
  // Matching seats face into the room, independently movable in the lab.
  const clay=mat(0xa56c54,m.stucco);
  for(const side of [-1,1]) {
    const name=side<0?'Northeast sculptural seat':'Southeast sculptural seat';
    const accent=item(name,eastWall-.367,0,side*3.401,-pi/2);
    shadow(accent,0,.009,0,1.02,1.18);
    box(accent,teak,0,.04,0,.535,.08,.599);
    cylinder(accent,clay,0,.226,0,.23,.318,.136,4).rotation.y=pi/4;
    box(accent,walnut,0,.401,0,.519,.058,.459);
    box(accent,clay,0,.444,.002,.45,.049,.427);
    const back=group(accent,0,.416,-.157);
    back.rotation.x=-.068;
    box(back,teak,0,.518,0,.279,1.072,.086);
    box(back,plum,0,.547,.05,.219,.953,.026);
  }
  const southPlant=item('South plant',-1.66,0,2.557);
  plant(southPlant,0,0,0,1.39,true);
  shadow(southPlant,0,.02,0,1.364,1.352);
  const southEast=item('Southeast pillar plant',1.665,0,2.557);
  shadow(southEast,0,.018,0,1.06,1.038);
  arrangement(southEast,0,1.58);
  const drape=m.floral.clone();
  drape.side=T.DoubleSide;
  drape.color.set(0xe2cba9);
  drape.map=drape.map.clone(); drape.map.repeat.set(1.88,2.75); drape.map.needsUpdate=true;
  for(const dir of [-1,1]) {
    cylinder(architecture,bronze,0,2.96,dir*4.306,.032,4.896).rotation.z=pi/2;
    for(const side of [-1,1]) {
      const name=dir<0?(side<0?'Left curtain':'Right curtain'):(side<0?'Southwest curtain':'Southeast curtain');
      const g=item(name,side*1.947,0,dir*4.254);
      function fold(u,v) {
        const tie=Math.exp(-Math.pow((v-.39)*5.8,2));
        const phase=tau*u*6+.66*Math.sin(v*5)+.46*Math.sin(tau*2*u+v*4);
        const wave=Math.cos(phase)+.14*Math.sin(2*phase+v*3);
        return [side*(.15*tie+(u-.5)*(.87-.617*tie)+.016*Math.sin(6*u+12*v)),
          .038+v*2.916+.018*wave*(1-v),
          -dir*(.105*wave*(1-.62*tie)+.06*Math.sin(v*7))];
      }
      patch(g,drape,132,50,fold);
      tube(g,cord,.006,Array.from({length:121},(_,j)=>fold(j/120,0)),140);
      for(const y of [1.134,1.152,1.17]) {
        const wrap=mesh(g,new T.TorusGeometry(.159,.012,8,44),bronze,side*.15,y,-dir*.024);
        wrap.rotation.x=pi/2;
        wrap.scale.y=.56;
      }
      for(let i=0;i<7;i++) mesh(g,new T.TorusGeometry(.061,.009,6,14),bronze,-.42+.14*i,2.957,0).rotation.y=pi/2;
    }
  }
  // Keep the bare rod on the two brackets when editing the pillars.
  const rail=group(scene);
  cylinder(rail,railMetal,0,0,0,.024,pillarX*2).rotation.z=pi/2;
  // The opening scrim draws away under the crossbeam, behind the pillars.
  // A separate fixed scrim covers the south terrace beyond the curtains.
  const scrim=mat(0xfff1d9,m.weave,{transparent:true,opacity:.48,depthWrite:false,side:T.DoubleSide});
  const veils=[], veilSpan=clearX;
  for(const side of [-1,1]) {
    const veil=group(scene,0,0,openingVeilZ);
    patch(veil,scrim,100,16,(u,v)=>[side*u*veilSpan,.026+v*(beamBottom-.026),
      .061*(1-v**12)*Math.sin(69*u+.61*Math.cos(3*v))]);
    veils.push({veil,side});
    patch(architecture,scrim,124,22,(u,v)=>[side*u*2.24,3.245*v,4.469+.05*Math.sin(92*u+.42*Math.sin(v*5))]);
  }

  const sky=makeTerrace(T,m,outside,{group,item,mesh,box,plane,ball,cylinder,tube,turned,patch,shadow,cushion});

  // Combine static meshes sharing a material within each movable object.
  // Furniture can still be picked and transformed independently.
  function batch(root,cast=true) {
    const sets=new Map();
    root.updateWorldMatrix(true,true);
    const inverse=root.matrixWorld.clone().invert();
    root.traverse(o=>{
      if(!o.isMesh) return;
      if(!cast) o.castShadow=false;
      // Each palm crown is already a single coloured mesh. Retain its own
      // frustum bounds so we only draw the trees visible from this room view.
      if(o.material.transparent || o.material.vertexColors) return;
      if(!sets.has(o.material)) sets.set(o.material,[]);
      sets.get(o.material).push(o);
    });
    for(const [material,pieces] of sets) {
      if(pieces.length<2) continue;
      const geo=new T.BufferGeometry(), indices=[];
      const total=pieces.reduce((n,p)=>n+p.geometry.attributes.position.count,0);
      for(const [key,stride] of [['position',3],['normal',3],['uv',2]])
        geo.setAttribute(key,new T.BufferAttribute(new Float32Array(total*stride),stride));
      let offset=0;
      for(const o of pieces) {
        const src=o.geometry;
        src.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld));
        for(const [key,attr] of Object.entries(geo.attributes)) attr.array.set(src.attributes[key].array,offset*attr.itemSize);
        if(src.index) for(const i of src.index.array) indices.push(i+offset);
        else for(let i=0;i<src.attributes.position.count;i++) indices.push(i+offset);
        offset+=src.attributes.position.count;
        src.dispose();
        o.removeFromParent();
      }
      geo.setIndex(indices);
      mesh(root,geo,material).castShadow=cast && pieces[0].castShadow;
    }
  }
  batch(architecture,false);
  batch(roof,false);
  batch(outside,false);
  for(const {root} of objects.values()) if(root!==fan) batch(root);
  fan.traverse(o=>o.castShadow=false);
  batch(rotor,false);
  // Evaluate the diffusers in world space so the angle of the
  // light follows furniture as it moves toward the walls.
  const lightRoom = shader => {
    shader.uniforms.risaPanels={value:panels};
    shader.uniforms.risaBedRatio=bedRatio;
    shader.uniforms.risaLevels={value:exposure};
    shader.vertexShader = 'varying vec3 roomPoint;\n' + shader.vertexShader.replace(
      '#include <project_vertex>', '#include <project_vertex>\nroomPoint = (modelMatrix * vec4(transformed,1.)).xyz;');
    shader.fragmentShader = `
      varying vec3 roomPoint;
      uniform vec4 risaPanels[${panels.length}];
      uniform float risaBedRatio;
      uniform vec2 risaLevels;
      float ceilingLight(vec3 n) {
        float light = 0.;
        for (int i=0; i<${panels.length}; ++i) {
          vec3 delta = risaPanels[i].xyz - roomPoint;
          float radius2 = risaPanels[i].w;
          // Soften the incidence angle and limit falloff near the sheet.
          float dist2 = dot(delta,delta);
          vec3 dir = delta * inversesqrt(dist2 + .55*radius2);
          float coverage = radius2 / (dist2 + radius2);
          float power = i < ${centralCount} ? 1. : risaBedRatio;
          light += power * coverage * max(0.,dir.y) * max(0.,dot(n,dir)+.28*sqrt(coverage));
        }
        return light;
      }
    ` + shader.fragmentShader.replace('#include <lights_fragment_end>', `
        vec3 roomNormal = inverseTransformDirection(normal,viewMatrix);
        vec2 outside = abs(roomPoint.xz) - vec2(${eastWall},${depth/2});
        float inside = 1.-smoothstep(.0,.22,max(outside.x,outside.y));
        reflectedLight.directDiffuse *= inside;
        reflectedLight.directSpecular *= .35*inside;
        // Diffuse bounce from the plaster fills the undersides. Twilight
        // illuminates the terrace independently of the interior controls.
        vec3 interior = vec3(risaLevels.x);
        vec3 terrace = vec3(.68,.78,1.) * risaLevels.y;
        vec2 bank = vec2(${clearX},${clearZ});
        vec2 beyond = max(abs(roomPoint.xz)-bank,vec2(0.));
        float fill = (1.04 + .35*roomNormal.y)/(1.+.028*dot(beyond,beyond));
        float diffusion = mix(.72,1.26,smoothstep(.0,${beamBottom},roomPoint.y));
        float ceiling = diffusion*(fill+4.8*ceilingLight(roomNormal));
        irradiance += mix(terrace*(.95+.64*roomNormal.y),interior*ceiling,inside);
        totalEmissiveRadiance *= mix(risaLevels.y,risaLevels.x,inside);
        #include <lights_fragment_end>`).replace(
      '#include <opaque_fragment>', `
        float wall = min(abs(outside.x),abs(outside.y));
        float trim = min(abs(roomPoint.y), abs(3.44-roomPoint.y));
        float joint = length(vec2(wall,trim));
        outgoingLight *= (0.60 + 0.40*smoothstep(0.,.58,joint));
        outgoingLight *= (0.82 + 0.18*smoothstep(0.,.19,trim+.093));
        // Soft shade where the ceiling coffers and the splayed west walls meet.
        vec2 side = abs(roomPoint.xz);
        float lid = abs(roomPoint.y - ${ceilingY});
        float beam = min(abs(side.x-${clearX}),abs(side.y-${clearZ}));
        if (side.x < ${clearX} && side.y < ${clearZ})
          beam = min(beam,abs(min(side.x,side.y)-${beamWidth/2}));
        outgoingLight *= .62+.38*smoothstep(0.,.29,length(vec2(beam,lid)));
        if (roomPoint.x < 0.) {
          float diagonal = abs(side.x+side.y-${eastWall+2.6})*.7071;
          float seam = length(vec2(diagonal,min(wall,trim)));
          outgoingLight *= .64+.36*smoothstep(0.,.34,seam);
        }
        // Broad ceiling reflections in the glazed ceramics and polished metal.
        if (roughness < .55) {
          vec3 eye = normalize(vViewPosition);
          vec3 reflected = inverseTransformDirection(reflect(-eye,normal),viewMatrix);
          float sheen = pow(1.-clamp(dot(normal,eye),0.,1.),3.);
          float sky = smoothstep(.04,.76,reflected.y);
          vec2 hit = roomPoint.xz + reflected.xz*(${ceilingY}-roomPoint.y)/max(.04,reflected.y);
          float sheet = 1.-smoothstep(0.,1.1,length(max(abs(hit)-bank,vec2(0.))));
          sky *= mix(1.,sheet,inside);
          // Brushed metal also catches the diffuse horizon at eye level.
          float horizon = 1.-smoothstep(.0,.52,abs(reflected.y));
          vec3 bounce = mix(terrace,interior,inside)*(sky+1.6*metalness*horizon);
          outgoingLight += bounce * (.55-roughness) * (.17+.45*metalness+.45*sheen)
            * mix(vec3(1.),diffuse,metalness);
        }
        // Falloff inside the ceiling recess and along its inner edge.
        // Include the side faces even when interpolation puts a fragment
        // fractionally beyond the nominal edge.
        if (roomPoint.y > ${beamBottom} + .001 && roomPoint.x > ${recessX} - .001 && abs(roomPoint.z) < ${recessHalf} + .001) {
          float edge = min(${recessHalf}-abs(roomPoint.z),min(${eastWall}-roomPoint.x,roomPoint.x-${recessX}));
          float corner = length(vec2(edge,roomPoint.y-3.616));
          outgoingLight *= .56+.44*smoothstep(.0,.45,corner);
        }
        #include <opaque_fragment>`);
  };
  scene.traverse(o=>{ if(o.material?.isMeshStandardMaterial) o.material.onBeforeCompile=lightRoom; });
  function setVeil(veil) {
    for(const {veil:g,side} of veils) {
      g.visible=veil<100;
      g.scale.x=1-veil/100;
      g.position.x=side*veilSpan*(1-g.scale.x);
    }
  }
  function apply(settings) {
    const {veil,lighting,bedLight,dusk}=settings.room;
    setVeil(veil);
    for(const [name,{root,home,heading}] of objects) {
      const {x,y,z,turn,size}=settings.objects[name];
      root.position.copy(home).add(V(x,y,z));
      root.rotation.y=heading-turn*pi/180;
      root.scale.setScalar(size/100);
    }
    for(const {frame,half,start,end} of frames) spanBetween(frame,half,start,end);
    spanBetween(rail,pillarX,...railMounts);
    exposure.set(lighting/100,dusk/100);
    for(const {glow,opacity} of glows) glow.opacity=opacity*Math.sqrt(exposure.x);
    downlight.intensity=.64*exposure.x;
    sky.material.color.setScalar(exposure.y);
    // Dim the visible sheet more at low power and preserve its texture
    // even at the top of the lab's lighting range.
    sheet.color.setScalar(1-Math.exp(-1.9*exposure.x**1.5));
    // The side sheets also reflect the room. Their emission shares the
    // room exposure in lightRoom, even when adjusting the ratio live.
    bedRatio.value=bedLight/100;
    bedSheet.emissiveIntensity=.62*bedRatio.value;
    warm.color.set(0xfff5e2).multiplyScalar(exposure.x);
    bright.color.set(0xfffdf7).multiplyScalar(1.18*exposure.x);
  }
  const bounds=new T.Sphere(), frustum=new T.Frustum(), projection=new T.Matrix4();
  function tick(dt,rpm,camera) {
    rotor.rotation.y+=dt*angularSpeed(rpm);
    rotor.getWorldPosition(bounds.center);
    bounds.radius=(bladeTip+.01)*fan.scale.x;
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    return frustum.setFromProjectionMatrix(projection).intersectsSphere(bounds);
  }
  function setOpening(veil,seconds,rpm) {
    setVeil(veil);
    rotor.rotation.y=fanRest+seconds*angularSpeed(rpm);
  }
  function angularSpeed(rpm) { return tau*rpm/60; }
  return { scene, objects, apply, tick, setOpening };
}
