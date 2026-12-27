import { deck, hullZ, hullYaw, coveProfile, frontZ, innerZ, inboardProfile, leftEnd, rightEnd, bathStart, livingX, washroomPlan } from './plan.mjs';
import { buildWashroom } from './bathroom.mjs';

// Local +Z is always the room-facing side of a wall.
export function buildCabin(s,windowSky=null) {
  const {T,pi,scene,palette:m,random,group,mesh,box,tube,rod,frameTrim,
    rounded,extrude,mat,basic,texture,grain,shadow,glow,batch}=s;
  const walls=group(scene),ceiling=group(scene);
  const {height,sill,lintel,rake,closetZ,opening,doorHeight,recess}=deck;
  const strips=[], leaves={};
  const knee=mat(0x91737a), reveal=mat(0x725f63), rim=mat(0xd3bba8,.43);
  const diffuser=texture(256,128,(c,w,h)=>{
    c.fillStyle='#fff8ed';c.fillRect(0,0,w,h);
    for(let j=0;j<16;j++){
      c.strokeStyle='rgba(83,50,40,'+(.21*Math.exp(-j/5))+')';c.strokeRect(j,j,w-2*j,h-2*j);
    }
    grain(c,w,h,7);
  });
  const ceilingMat=basic(0xffeee0,null,{side:T.BackSide});
  // Follow the perimeter so the carpet can also serve as the plan floor.
  const outline=new T.Shape();
  outline.moveTo(leftEnd,-hullZ(leftEnd));
  for(const {right} of deck.bays) outline.lineTo(right,-hullZ(right)+.11);
  for(const [x,z] of [...deck.inside].reverse()) outline.lineTo(x,-z);
  outline.closePath();
  const floor=new T.ShapeGeometry(outline);
  const {uv,position}=floor.attributes;
  for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i),position.getY(i));
  mesh(scene,floor,m.carpet).rotation.x=-pi/2;
  const section=group(scene);
  const cap=basic(0xbca494),pane=basic(0xabbfe4);
  function line(a,z,b,e,material=cap,thickness=.17,y=1.41) {
    const strip=box(section,material,(a+b)/2,y,(z+e)/2,Math.hypot(a-b,z-e)+.045,.045,thickness);
    strip.rotation.y=-Math.atan2(e-z,b-a);
  }
  for(const {left,right,ports} of deck.bays) {
    const z=x=>hullZ(left)+(x-left)*(hullZ(right)-hullZ(left))/(right-left);
    line(left,z(left),right,z(right));
    for(const x of ports){
      const r=deck.windowWidth/2;
      line(x-r,z(x-r),x+r,z(x+r),pane,.21,1.48);
    }
  }
  line(leftEnd,hullZ(leftEnd),leftEnd,closetZ-opening/2);
  line(leftEnd,closetZ+opening/2,leftEnd,innerZ(leftEnd));
  for(const z of [closetZ-opening/2,closetZ+opening/2])line(leftEnd-.69,z,leftEnd,z,cap,.105);
  line(leftEnd-.69,closetZ-opening/2,leftEnd-.69,closetZ+opening/2,cap,.105);
  box(section,m.lining,leftEnd-.35,.04,closetZ,.68,.08,opening);
  for(const {x,from,to} of deck.passages) {
    line(x,hullZ(x),x,from,cap,.245);
    line(x,to,x,innerZ(x),cap,.245);
  }
  // At the plan cut the counter occupies a real break in the end wall.
  const {vanity,endThickness,shower,head}=washroomPlan;
  const low=vanity.z-vanity.width/2,high=vanity.z+vanity.width/2;
  line(rightEnd,hullZ(rightEnd),rightEnd,low,cap,endThickness);
  line(rightEnd,high,rightEnd,innerZ(rightEnd),cap,endThickness);
  line(vanity.x,low,vanity.x,high,cap,.052);
  for(let i=1;i<deck.inside.length;i++){
    const [a,z,id]=deck.inside[i-1],[b,e]=deck.inside[i];
    if(a===b)continue; // included in the longer partition
    if(!id)line(a,z,b,e);
    else {
      const x=deck.entrances[id];
      const span=opening/2*Math.cos(Math.atan2(e-z,b-a));
      line(a,z,x-span,innerZ(x-span));
      line(x+span,innerZ(x+span),b,e);
    }
  }
  // Inset the well along the wall normals so the border follows the rake
  // and the angled inboard walls. Coordinates on the ceiling are (X, -Z).
  function ceilingWell({left,right}) {
    const center=(left+right)/2;
    const outer=x=>frontZ(center,lintel)-(x-center)*Math.tan(hullYaw(center));
    const outline=[[left,-outer(left)],[right,-outer(right)],
      ...inboardProfile({left,right}).reverse().map(([x,z])=>[x,-z])];
    const perimeter=outline.map(([x,y])=>new T.Vector2(x,y));
    // Keep the soffit over the built-in shower solid. The recess starts
    // in front of its doorway, while the outer edge still meets the hull.
    const rim=new T.Shape(perimeter),hole=new T.Path();
    const points=left===bathStart?perimeter.map(({x,y})=>
      new T.Vector2(x,Math.min(y,-washroomPlan.shower.face))):perimeter;
    const normals=points.map((v,i)=>{
      const d=points[(i+1)%points.length].clone().sub(v);
      return new T.Vector2(d.y,-d.x).normalize();
    });
    const corners=points.map((p,i)=>{
      const a=normals.at(i-1),b=normals[i];
      return p.clone().addScaledVector(a.clone().add(b),.225/(1+a.dot(b)));
    });
    // The inside faces of the shaft need the opposite winding to its outside.
    corners.reverse();
    for(let i=0;i<corners.length;i++){
      const v=corners[i],prev=corners.at(i-1),next=corners[(i+1)%corners.length];
      const a=v.clone().lerp(prev,.28/v.distanceTo(prev)),b=v.clone().lerp(next,.28/v.distanceTo(next));
      if(i)hole.lineTo(a.x,a.y);else hole.moveTo(a.x,a.y);
      hole.quadraticCurveTo(v.x,v.y,b.x,b.y);
    }
    hole.closePath();rim.holes.push(hole);
    const well=group(ceiling,0,height,0);
    well.rotation.x=-pi/2;
    extrude(well,reveal,rim,.027,.005,.005);
    extrude(well,m.sand,rim,recess-.081,.044,.007);
    extrude(well,m.bronze,rim,.012,recess-.03);
    extrude(well,reveal,rim,.018,recess-.018);
    mesh(well,new T.ShapeGeometry(new T.Shape(perimeter)),ceilingMat,0,0,recess);
  }
  for(const bay of deck.bays)ceilingWell(bay);

  // Project the same distant sky along the view ray in every port. The
  // opaque back of each reveal also masks the neighbouring hull at grazing angles.
  const skyMap=windowSky?.texture??texture(4096,2048,(c,w,h)=>{
    c.fillStyle='#03040c';c.fillRect(0,0,w,h);
    for(let j=0;j<48000;j++){
      const x=random()*w,y=h*Math.acos(2*random()-1)/pi;
      const r=.47+random()**4*1.12;
      c.globalAlpha=.39+.61*random();
      c.fillStyle=random()<.7?'#d9e7ff':'#fff3db';
      c.beginPath();c.arc(x,y,r,0,2*pi);c.fill();
    }
  });
  const stars=new T.ShaderMaterial({
    defines:windowSky?{PLAYFIELD_SKY:1}:{},
    uniforms:{skyMap:{value:skyMap},power:{value:1},skyProjection:{value:windowSky?.projection}},
    vertexShader:`
      varying vec3 world;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec3 world;
      uniform sampler2D skyMap;
      uniform float power;
      #ifdef PLAYFIELD_SKY
        uniform mat4 skyProjection;
      #endif
      void main(){
        vec3 ray=normalize(world-cameraPosition);
        #ifdef PLAYFIELD_SKY
          vec4 projected=skyProjection*vec4(ray,0.);
          vec2 uv=.5+.5*projected.xy/max(.2,projected.w);
        #else
          vec2 uv=vec2(atan(ray.x,-ray.z)*.15915494,asin(ray.y)*.31830989)+.5;
        #endif
        gl_FragColor=vec4(texture2D(skyMap,uv).rgb*power,1.);
        #include <colorspace_fragment>
      }`
  });
  const corner=texture(384,256,(c,w,h)=>{
    const g=c.createRadialGradient(224,226,4,224,226,240);
    g.addColorStop(0,'#ffffff');g.addColorStop(.6,'#fff4e7');g.addColorStop(1,'#beaca6');
    c.fillStyle=g;c.fillRect(0,0,w,h);grain(c,w,h,9);
  });
  const panels=new Map();
  function panelFor(x){
    const tint=x<deck.bays[2].left?0xff977f:x<deck.bays[2].right?0xffdfab:0x95c6ff;
    if(!panels.has(tint))panels.set(tint,basic(tint,corner,{side:T.DoubleSide}));
    return panels.get(tint);
  }
  function wallStud(wall,at,sign){
    box(wall,m.lining,at,height/2,-sign*.141,.109,height,.079,.012);
    box(wall,m.sand,at,height/2,-sign*.186,.082,height,.019,.009);
  }
  function returnWall(x,sign) {
    const profile=coveProfile(x,sign);
    const {z,stud,foot,slope,arch,bottom,top,diagonal,curve}=profile;
    const wall=group(walls,x,0,z,-pi/2),face=-sign*profile.face;
    const side=new T.Shape(),edge=[];
    side.moveTo(slope(sill)-.02,sill);
    for(let i=0;i<=64;i++) {
      const y=foot+(height-foot)*Math.sin(i*pi/128);
      side.lineTo(arch(y),y);
      edge.push([arch(y),y,face]);
    }
    side.lineTo(slope(height)-.02,height);side.closePath();
    // Leave a small, rounded transition at the three intersections. The
    // long edges follow the slope and shelf exactly, including on the yawed bays.
    const lens=new T.Shape();
    lens.moveTo(diagonal(bottom)+.168,bottom);
    lens.lineTo(curve(bottom)-.077,bottom);
    lens.quadraticCurveTo(curve(bottom),bottom,curve(bottom+.07),bottom+.07);
    for(let i=1;i<=40;i++){
      const y=bottom+.07+(top-bottom-.18)*i/40;
      lens.lineTo(curve(y),y);
    }
    lens.quadraticCurveTo(curve(top),top,diagonal(top-.091),top-.091);
    lens.lineTo(diagonal(bottom+.093),bottom+.093);
    lens.quadraticCurveTo(diagonal(bottom),bottom,diagonal(bottom)+.168,bottom);
    lens.closePath();
    side.holes.push(new T.Path(lens.getPoints(12).reverse()));
    extrude(wall,m.lining,side,.105,sign>0?face:face-.105,.005);
    tube(wall,reveal,.018,edge,false,86);
    tube(wall,rim,.006,edge.map(([u,y,d])=>[u-.018,y,d-sign*.009]),false,86);
    const geo=new T.ShapeGeometry(lens);
    const {position,uv}=geo.attributes;
    for(let i=0;i<position.count;i++)uv.setXY(i,(position.getX(i)-.4)/2,(position.getY(i)-bottom)/(top-bottom));
    mesh(wall,geo,panelFor(x+sign*.3),0,0,face+sign*.022);
    const border=lens.getPoints(12).slice(0,-1).map(p=>[p.x,p.y,face]);
    tube(wall,reveal,.025,border,true,128);
    tube(wall,rim,.006,border.map(([u,y,d])=>[u,y,d-sign*.024]),true,128);
    wallStud(wall,stud,sign);
    if(x===leftEnd)wallStud(wall,-.477-z,sign);
    box(wall,knee,1.126,.346,-sign*.196,1.596,.493,.26,.109);
    box(wall,m.lining,1.126,.601,-sign*.196,1.602,.045,.256,.021);
    box(wall,m.dark,1.126,.074,-sign*.186,1.524,.148,.184,.053);
    box(wall,knee,(1.54+stud)/2,.314,-sign*.137,stud-1.54,.467,.056,.012);
    shadow(wall,1.189,.009,-sign*.185,2.24,1.01,.72,true);
  }

  const skin=mat(0xc7af95,.72,m.sand.map);
  for(const {left,right,ports} of deck.bays) {
    const center=(left+right)/2,yaw=hullYaw(center);
    const booth=group(walls,center,0,hullZ(center),yaw);
    const slope=group(booth,0,sill,0);
    slope.rotation.x=Math.atan(rake);
    const len=(lintel-sill)*Math.hypot(1,rake);
    // The horizontal edges of the raked plane are offset in local X.
    // Both ends then meet the vertical partition at the same world X.
    const width=(right-left)/Math.cos(yaw)+.054;
    const offset=-(lintel-sill)*rake*Math.tan(yaw);
    const cut=new T.Shape();
    cut.moveTo(-width/2,-.012);cut.lineTo(width/2,-.012);
    cut.lineTo(width/2+offset,len+.012);cut.lineTo(-width/2+offset,len+.012);
    cut.closePath();
    for(const port of ports){
      const x=(port-center)/Math.cos(yaw),y=deck.windowCenter;
      const {windowWidth:pw,windowLength:ph}=deck;
      cut.holes.push(rounded(x,y,pw,ph,pw/2-.001,new T.Path()));
      for(const [offset,depth,lip,material] of [[0,.04,.012,rim],[-.04,.084,.027,reveal],[-.124,.046,.044,m.seal]]) {
        const gasket=rounded(x,y,pw+.022,ph+.022,pw/2);
        gasket.holes.push(rounded(x,y,pw-2*lip,ph-2*lip,pw/2-lip-.002,new T.Path()));
        extrude(slope,material,gasket,depth,offset-depth,.003);
      }
      mesh(slope,new T.ShapeGeometry(rounded(x,y,pw,ph,pw/2-.001)),stars,0,0,-.168);
    }
    extrude(slope,ports.length?skin:m.cream,cut,.19,-.19,.007);
    shadow(slope,0,len-.035,.014,width*1.22,.21,.38,true).rotation.x=0;
    box(booth,m.lining,offset,height-.028,(lintel-sill)*rake,width,.087,.18,.012);
    if(!ports.length){
      box(booth,m.sand,0,sill/2,0,width,sill,.19);
      continue;
    }
    box(booth,knee,0,.284,.251,width,.584,.62);
    box(booth,m.lining,0,.581,.328,width,.065,.737,.017);
    box(booth,m.dark,0,.621,.53,width-.14,.015,.18);
    shadow(booth,0,.012,.63,width*1.36,1.16,.62,true);
    box(booth,m.strip,0,.632,.536,width-.39,.012,.022);
    for(const sign of [-1,1]) {
      returnWall(sign===1?left:right,sign);
      strips.push(glow(slope,sign*(width/2-.45),.28,.023,1.15,.71,.4));
    }
  }

  function portal(g,left,right,at,width,h,r,d,material,incline=0) {
    const a=at-width/2,b=at+width/2, shape=new T.Shape();
    shape.moveTo(left,0);shape.lineTo(a,0);shape.lineTo(a,h-r);
    shape.quadraticCurveTo(a,h,a+r,h);shape.lineTo(b-r,h);
    shape.quadraticCurveTo(b,h,b,h-r);shape.lineTo(b,0);
    shape.lineTo(right,0);
    const run=(height-sill)*rake;
    if(incline<0)shape.lineTo(right,sill);
    shape.lineTo(right-(incline<0?run:0),height);shape.lineTo(left+(incline>0?run:0),height);
    if(incline>0)shape.lineTo(left,sill);
    shape.closePath();extrude(g,material,shape,d,-d/2,deck.bevel);
    for(const [l,u] of [[left,a-.02],[b+.02,right]]) {
      box(g,m.lining,(l+u)/2,.051,0,u-l,.1,d+.039,.012);
      shadow(g,(l+u)/2,.006,0,(u-l)*1.18,.99,.66,true);
    }
  }
  const sliding=mat(0x96827a,.52,m.sand.map),groove=m.groove;
  for(const p of deck.passages) {
    const wall=group(walls,p.x,0,0,-pi/2);
    const mid=(p.from+p.to)/2;
    portal(wall,hullZ(p.x)-.076,innerZ(p.x)+.07,mid,opening,p.height,.083,deck.partition,m.cream,1);
    if(p.x===bathStart){
      frameTrim(group(wall,mid,0,.139),opening,p.height);
      frameTrim(group(wall,mid,0,-.139,pi),opening,p.height);
      box(wall,m.steel,mid,.006,0,p.to-p.from,.012,.292);
    }
  }
  function door(g,id,w,h) {
    frameTrim(g,w,h);
    leaves[id]=[];
    for(const sign of [-1,1]) {
      const leaf=group(scene);
      g.updateWorldMatrix(true,false);
      leaf.position.copy(g.getWorldPosition(s.v()));
      leaf.quaternion.copy(g.getWorldQuaternion(new T.Quaternion()));
      const part=group(leaf,sign*w/4);
      box(part,sliding,0,h/2,-.164,w/2+.002,h+.04,.06,.009);
      box(part,groove,-sign*(w/4-.004),h/2,-.126,.01,h,.012);
      box(part,groove,sign*w*.155,h/2,-.129,.006,h,.006);
      rod(part,m.steel,.004,[sign*w*.155+.009,0,-.127],[sign*w*.155+.009,h,-.127]);
      leaves[id].push({part,sign,w});
      box(g,m.cream,sign*w*.554,height/2,-.257,.092,height,.324);
    }
    box(g,m.pewter,0,.008,-.15,w,.016,.34);
    for(const z of [-.07,-.12,-.18]) box(g,m.dark,0,.018,z,w,.006,.013);
    const hall=basic(0xffefd9,diffuser);
    // Keep the return inside the width of the angled entry wall.
    const width=id==='main'?1.52:1.62;
    box(g,hall,0,height/2,-1.64,width,height,.16);
    box(g,m.ash,0,-.043,-.9,width,.071,1.57);
    for(const sign of [-1,1]) box(g,hall,sign*(width/2-.04),height/2,-.89,.08,height,1.58);
    box(g,hall,0,height-.044,-.89,width,.085,1.58);
    box(g,m.lamp,0,.057,-1.54,width,.082,.046);
    box(g,m.steel,0,1.05,-1.512,width,.051,.058);
    box(g,m.lamp,0,height-.101,-1.06,width,.039,.96);
    for(let x=-1;x<=1;x++) box(g,m.ash,x*.77,height/2,-1.55,.024,height,.04);
    box(g,m.lining,-w/2-.22,1.31,.04,.14,.29,.049,.024);
    box(g,m.black,-w/2-.22,1.31,.065,.115,.254,.016,.008);
    for(let j=0;j<4;j++)box(g,j?m.steel:m.strip,-w/2-.22,1.38-.043*j,.076,.072,.016,.003);
  }
  for(let i=1;i<deck.inside.length;i++){
    const [a,z,id]=deck.inside[i-1], [b,e]=deck.inside[i],length=Math.hypot(b-a,e-z);
    if(a===b)continue;
    const wall=group(walls,(a+b)/2,0,(z+e)/2,pi-Math.atan2(e-z,b-a));
    if(id) {
      const at=((a+b)/2-deck.entrances[id])*length/(b-a);
      portal(wall,-length/2-.045,length/2+.045,at,opening,doorHeight,.084,.182,m.cream);
      door(group(wall,at,0,.107),id,opening,doorHeight);
    } else {
      box(wall,m.cream,0,height/2,0,length+.084,height,deck.insideThickness);
      box(wall,m.lining,0,.05,.109,length,.1,.031);
      shadow(wall,0,.005,.136,length*1.3,.92,.58,true);
    }
    box(wall,m.lining,-length/2,height/2,.091,.044,height,.047,.01);
  }
  const closetWall=group(walls,leftEnd,0,0,pi/2);
  // This end wall contains a real recess, shelf and hanging rail.
  portal(closetWall,-innerZ(leftEnd)-.06,-hullZ(leftEnd)+.076,-closetZ,opening,doorHeight,.083,.245,m.cream,-1);
  frameTrim(group(closetWall,-closetZ,0,.134),opening,doorHeight);
  const closet=group(walls,leftEnd-.02,0,closetZ,pi/2);
  box(closet,m.lining,0,1.07,-.645,opening+.13,2.16,.105);
  for(const sign of [-1,1])box(closet,m.plum,sign*(opening/2+.038),1.07,-.36,.077,2.16,.582);
  box(closet,m.lining,0,1.869,-.315,opening,.055,.55);
  box(closet,m.dark,0,1.852,-.045,opening,.024,.021);
  box(closet,m.steel,0,1.731,-.308,opening,.029,.036);
  box(closet,m.lamp,0,1.831,-.131,opening-.09,.008,.031);
  box(closet,m.plum,0,.045,-.32,opening,.096,.627);
  box(closet,m.plum,0,doorHeight+.06,-.302,opening,.122,.612);
  // Allow for the rounded lip so the finished opening and depth match
  // the recessed cabinet rather than leaving a frame in front of it.
  portal(group(walls,rightEnd,0,0,-pi/2),hullZ(rightEnd)-.08,innerZ(rightEnd)+.04,
    vanity.z,vanity.width+2*deck.bevel,vanity.height+deck.bevel,.083,
    endThickness-2*deck.bevel,m.sand,1);
  const washroom=buildWashroom(s,walls,section);
  scene.background=new T.Color(0x05050d);
  const hemi=new T.HemisphereLight(0xfff2e9,0xc8adbf,.78);
  const fill=new T.DirectionalLight(0xfff3e9,.59);
  fill.target.position.set(3.9,0,0);scene.add(fill.target);
  fill.position.set(4.55,11,1.7);
  fill.castShadow=true;
  fill.shadow.mapSize.set(2048,1024);
  Object.assign(fill.shadow.camera,{left:-11,right:11,bottom:-8,top:8,near:.5,far:26});
  fill.shadow.camera.updateProjectionMatrix();
  fill.shadow.normalBias=.012;
  fill.shadow.bias=-.00017;
  fill.shadow.radius=3;
  scene.add(hemi,fill);
  const fixtures=[];
  function source(x,y,z,color,power,range) {
    const l=new T.PointLight(color,power,range,1.58);
    l.position.set(x,y,z);scene.add(l);fixtures.push({l,power});
  }
  const overheadY=height-.24;
  source(livingX,overheadY,.43,0xffeee0,4.84,4.45);
  source(-.14,overheadY,.48,0xffe7d3,3.72,3.85);
  source(-2.66,overheadY,.06,0xffece0,4.77,4.24);
  source(bathStart-1.39,overheadY,.06,0xffe9d4,4.51,4.14);
  source((washroomPlan.left+washroomPlan.right)/2,overheadY,1.4,0xfff5e2,3.34,3.35);
  source(vanity.x-vanity.depth,vanity.height-.21,vanity.z,0xfff9dc,1.05,1.35);
  source(head.x,1.66,shower.z,0xffdcac,.84,1.95);
  source(-3.11,height-.26,innerZ(leftEnd)-.38,0xffcf94,1.64,2.4);
  source(bathStart-.935,1.8,innerZ(bathStart)-.62,0xffdca4,1.1,2.19);
  source(livingX,1.82,-.932,0xb6cffc,1.27,3.64);
  batch(walls);batch(ceiling);batch(section);
  const sky=scene.background;
  return {
    reflect:washroom.reflect,dispose(){
      washroom.dispose();
      if(!windowSky)skyMap.dispose();
    },
    illuminate({light,cove,stars:power}){
      const k=light/100;
      s.light.value=k;s.cove.value=cove/100;
      hemi.intensity=.09+.64*k;
      fill.intensity=.62*k;
      for(const {l,power} of fixtures)l.intensity=power*k;
      stars.uniforms.power.value=power/100;
      for(const [tint,panel] of panels)panel.color.setHex(tint).multiplyScalar(.034+cove/66);
      m.strip.color.setHex(0xffcf9a).multiplyScalar(cove/92);
      for(const g of strips)g.material.opacity=cove/190;
      ceilingMat.color.setHex(0xffeee0).multiplyScalar(k*1.25);
    },
    slide(id,open) {
      if(id==='shower')return washroom.slide(open);
      for(const {part,sign,w} of leaves[id]) part.position.x=sign*(w/4+open*(w/2+.014));
    },
    cutaway(active){
      walls.visible=ceiling.visible=!active;
      section.visible=active;scene.background=active?null:sky;
      // The door panels slide into the walls. Hide the retracted portions
      // in plan view where the lintels no longer conceal the pockets.
      for(const parts of Object.values(leaves)) for(const {part,w} of parts)
        part.visible=!active||Math.abs(part.position.x)<w*.5;
    }
  };
}
