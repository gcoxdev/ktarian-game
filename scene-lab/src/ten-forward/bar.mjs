import { entrance, backdrop, doorCanopy, doorLight, barCanopy, barLightRow, trayWidth } from './plan.mjs';

// Turn the glass, its rolled lip and the meniscus separately so the
// highlights continue around the vessel when viewed from behind the bar.
export function pour(s,g,x,y,z,color,kind='tall'){
  const {lathe,mat,palette,shadow}=s;
  const glass=palette.crystal??=mat(0xddeeff,.11,null,{transparent:true,opacity:.23,depthWrite:false,side:s.T.DoubleSide});
  const bottle=kind==='bottle',round=kind==='round',slim=kind==='slim';
  const r=bottle?.056:round?.047:slim?.016:.034;
  const h=bottle?.288:round?.095:slim?.124:.135,lip=bottle?.019:round?.036:r;
  const foot=round?.026:r*.88;
  const profile=bottle?[[r,.012],[r,.02],[.052,.044],[.025,.138],[.017,.185],[.016,.254],[lip,.266]]:
    round?[[.036,.008],[.043,.018],[r,.04],[.046,.063],[.041,.086]]:[[r,.01]];
  lathe(g,glass,x,y,z,[[0,0],[foot,0],...profile,[lip,h],[lip-.002,h+.002],[lip-.003,h-.003]]);
  lathe(g,palette.steel,x,y,z,[[foot-.003,0],[foot,.001],[foot,.0025],[foot-.002,.003]]);
  lathe(g,palette.steel,x,y,z,[[lip-.001,h-.001],[lip,h],[lip-.001,h+.001],[lip-.002,h]]);
  const fill=bottle?.124:round?.054:slim?.087:.063;
  const width=bottle?.025:round?.043:r-.003;
  const fluid=mat(color,.19,null,{emissive:color,emissiveIntensity:.18});
  lathe(g,fluid,x,y,z,[[0,.007],[foot-.003,.007],[r-.004,round?.033:.017],
    [width,fill],[width-.003,fill-.002],[0,fill-.002]]);
  if(bottle){
    lathe(g,palette.gold,x,y,z,[[.016,.257],[.021,.26],[.021,.266],[.016,.268],
      [.016,h],[.024,h+.004],[.024,h+.022],[.022,h+.024],[0,h+.024]]);
  }
  shadow(g,x,y+.0005,z,r*3.2,r*3.2,.34);
}

export function buildBar(s,{shell,roof,furniture,mats,leaves}){
  const {T,pi,tau,group,mat,basic,box,cylinder,lathe,ball,tube,rod,patch,glow,
    texture,grain,gradient,random,rounded,extrude,shadow,palette,textile}=s;
  const {wall,trim,edge,steel,cream,warm,light,emerald,well}=mats;
  function run([x,z],[a,b]){
    const length=Math.hypot(a-x,b-z);
    return [group(shell,(x+a)/2,0,(z+b)/2,-Math.atan2(b-z,a-x)),length];
  }
  const wood=mat(0xffffff,.36,texture(512,128,(c,w,h)=>{
    gradient(c,w,h,[[0,'#643418'],[.25,'#ba7432'],[.62,'#965026'],[1,'#4e220e']]);
    for(let i=0;i<170;i++){
      const y=random()*h;
      c.beginPath();c.moveTo(0,y);c.bezierCurveTo(116,y-27,340,y+26,w,y);
      c.strokeStyle=i%3?'#25140e3d':'#ffca6b71';c.stroke();
    }
    grain(c,w,h,12);
  }));
  const ribbed=mat(0xffffff,.57,texture(512,512,(c,w,h)=>{
    gradient(c,w,h,[[0,'#452a20'],[.32,'#78523e'],[.58,'#916449'],[1,'#482a1a']],true);
    for(let i=0;i<185;i++){
      const x=random()*w;
      c.strokeStyle=i%3?'#30150751':'#f0b9824d';
      c.beginPath();c.moveTo(x,0);c.bezierCurveTo(x+18,180,x-14,375,x,h);c.stroke();
    }
    for(let i=0;i<21;i++){
      const x=58+19*i;
      c.fillStyle='#44291b';c.fillRect(x,0,4,h);
      c.fillStyle='#b88054';c.fillRect(x+5,0,3,h);
    }
    grain(c,w,h,21);
  }));
  const flutes=mat(0xffffff,.43,texture(512,8,(c,w,h)=>{
    for(let i=0;i<w;i++){c.fillStyle=['#746354','#a79b87','#c4b09b','#887666'][i%4];c.fillRect(i,0,1,h)}
  }));
  const dark=mat(0x151428,.17),niche=mat(0xd1bda6,.57,palette.cream.map);
  const recess=mat(0xffffff,.28,texture(256,128,(c,w,h)=>{
    gradient(c,w,h,[[0,'#030414'],[.29,'#121429'],[1,'#050713']]);
    c.fillStyle='#6783985a';c.beginPath();c.moveTo(0,58);c.lineTo(w,22);
    c.lineTo(w,27);c.lineTo(0,70);c.fill();
  }));
  // Etched glass on a polished brass bezel. The tilted orbit disappears
  // behind the delta. Both leaves carry the same upright inscription.
  const badge=basic(0xffffff,texture(512,512,(c,w,h)=>{
    c.fillStyle='#000';c.fillRect(0,0,w,h);
    c.strokeStyle='#fff';c.lineJoin=c.lineCap='round';
    c.lineWidth=6;c.beginPath();c.ellipse(254,261,197,118,-.354,0,tau);c.stroke();
    c.lineWidth=9;c.beginPath();c.moveTo(135,427);
    c.bezierCurveTo(155,271,197,112,244,46);
    c.bezierCurveTo(292,100,351,247,381,405);
    c.bezierCurveTo(326,343,251,282,229,282);
    c.bezierCurveTo(204,282,168,366,135,427);c.closePath();c.fill();c.stroke();
  }));
  // Use the reflected viewing direction for the broad ceiling, wall and
  // step highlights. This avoids rendering four extra cameras per frame.
  badge.onBeforeCompile=shader=>{
    shader.uniforms.panelLight={value:light.color};
    shader.vertexShader='varying vec3 reflected;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      reflected=reflect((modelMatrix*vec4(transformed,1.)).xyz-cameraPosition,normalize(mat3(modelMatrix)*normal));`);
    shader.fragmentShader='uniform vec3 panelLight; varying vec3 reflected;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 r=normalize(reflected);
      float panel=fract(r.z*3.5+.18);
      float band=smoothstep(.04,.12,panel)*(1.-smoothstep(.82,.98,panel));
      vec3 tint=mix(vec3(.26,.16,.078),vec3(.64,.48,.27),band);
      tint+=vec3(.34,.39,.42)*smoothstep(.12,.17,r.y);
      tint+=vec3(.15,.29,.39)*exp(-43.*abs(r.y+.21));
      outgoingLight=mix(tint,vec3(1.,.976,.72),diffuseColor.r)*panelLight.r;
      #include <opaque_fragment>`);
  };
  // The plaster has a square opening. Only the thin lining at the back
  // of the recess rounds over the top corners of the two leaves.
  function surround(left,right,height,halfWidth,top,r=0){
    const u=new T.Shape();
    u.moveTo(left,-.012);u.lineTo(left,height);u.lineTo(right,height);
    u.lineTo(right,-.012);u.lineTo(halfWidth,-.012);
    u.lineTo(halfWidth,top-r);
    if(r)u.absarc(halfWidth-r,top-r,r,0,pi/2);
    u.lineTo(-halfWidth+r,top);
    if(r)u.absarc(-halfWidth+r,top-r,r,pi/2,pi);
    u.lineTo(-halfWidth,-.012);u.closePath();
    return u;
  }
  const deepReed=mat(0x454230,.77);
  for(const side of [-1,1]){
    const pair=path=>path.map(([x,z])=>[side*x,z]).sort((a,b)=>a[0]-b[0]);
    const [entry,width]=run(...pair(entrance));
    const offset=-side*.058,span=width/2+.073;
    const opening=group(entry,offset);
    opening.name='Door recess';
    const plaster=surround(-span-offset,span-offset,3.052,.715,2.28);
    extrude(opening,wall,plaster,.275,-.267,.007);
    const door=group(opening,0,0,-.232);
    const sliding=side<0&&leaves;
    if(sliding){
      box(door,wall,0,-.035,-.84,2.86,.06,2.14);
      box(door,wall,0,2.34,-.88,2.86,.105,2.09);
      box(door,warm,0,2.276,-.88,1.13,.023,1.5);
      box(door,wall,0,1.14,-1.91,2.88,2.36,.132);
      box(door,trim,0,2.29,-.055,2.82,.15,.072);
      for(const j of [-1,1]){
        box(door,wall,j*1.443,1.15,-.972,.118,2.34,2.1);
        box(door,wall,j*1.053,1.11,-.049,.77,2.23,.08);
        box(door,cream,j*.752,1.15,-.095,.034,2.13,.018);
      }
    }else box(door,edge,0,1.132,.027,1.443,2.305,.054);
    extrude(door,trim,surround(-.719,.719,2.288,.672,2.22,.126),.033,.063,.006);
    extrude(door,edge,surround(-.69,.69,2.24,.659,2.207,.115),.008,.08,.002);
    for(const sign of [-1,1]){
      const x=sign*.34;
      const leaf=group(door);
      box(leaf,ribbed,x,1.122,.062,.675,2.244,.032);
      box(leaf,steel,sign*.01,1.105,.081,.012,2.21,.006);
      lathe(leaf,wood,x,1.17,.075,[[.184,0],[.181,.013],[.172,.018],[.154,.018],[.15,.011]]).rotation.x=pi/2;
      lathe(leaf,palette.gold,x,1.17,.086,[[.159,.007],[.154,.009],[.149,.003]]).rotation.x=pi/2;
      s.mesh(leaf,new T.CircleGeometry(.152,80),badge,x,1.17,.089);
      if(sliding){
        const back=group(leaf,x,1.17,.04,pi);
        s.cylinder(back,palette.gold,0,0,0,.174,.023).rotation.x=pi/2;
        s.mesh(back,new T.CircleGeometry(.152,80),badge,0,0,.014);
        leaf.traverse(o=>o.userData.keep=true);
        leaves.push({leaf,sign});
      }
    }
    const lantern=group(entry,-side*1.034,1.418,.097);
    box(lantern,mat(0x333743),0,0,0,.414,2.201,.22,.052);
    box(lantern,light,0,0,.11,.207,1.804,.036,.018);
    for(const x of [-.053,0,.053])box(lantern,steel,x,0,.132,.017,1.688,.012);
    glow(lantern,0,0,.145,.73,2.33,.22,0xffe9b1);
    glow(entry,-side*.823,1.34,.03,.79,2.74,.18,0xffe7aa);
    const [corner,w]=run(...backdrop.slice(0,2).map(([x,z])=>[side*x,z]).sort((a,b)=>b[0]-a[0]));
    box(corner,wall,0,1.55,-.097,w+.112,3.17,.201);
    // Turn the fluted half-rounds out into the room, leaving the fan of
    // reeds parallel to the wall and clear of the lights (views 01/12).
    const stand=group(corner,side*.521,0,.161);
    const plinth=group(stand,0,0,0,side*pi/2);
    plinth.name='Reed stand';
    const brass=palette.gold,radius=.143,depth=.272;
    const capZ=depth/2+.005;
    function shoe(y,up){
      const part=group(plinth,0,y,0);
      const cap=new T.Shape();
      cap.moveTo(-radius,0);cap.lineTo(radius,0);
      cap.absarc(0,0,radius,0,pi);
      const body=extrude(part,trim,cap,depth,-depth/2,.004);
      if(!up)body.rotation.z=pi;
      for(let i=1;i<16;i++){
        const angle=i*pi/16,x=(radius+.004)*Math.cos(angle);
        const h=(up?1:-1)*(radius+.004)*Math.sin(angle);
        rod(part,steel,.002,[x,h,-depth/2],[x,h,depth/2]);
      }
      for(const z of [-capZ,capZ]){
        const cover=s.mesh(part,new T.CircleGeometry(radius,48,0,pi),brass,0,0,z);
        if(z<0)cover.rotation.y=pi;
        if(!up)cover.rotation.z=pi;
      }
    }
    shoe(.008,true);shoe(.869,false);
    // One upright down the centre of each brass end cap. Both crossbars
    // share the same plane, midway between the front and back edges.
    for(const z of [-capZ,capZ])rod(plinth,brass,.011,[0,.048,z],[0,.829,z]);
    for(const y of [.176,.701])rod(plinth,brass,.007,[0,y,-capZ],[0,y,capZ]);
    box(plinth,dark,0,.879,0,.296,.018,.294,.007);
    const vase=mat(0x131525,.13,null,{metalness:.54});
    ball(stand,vase,0,.958,0,.073);
    lathe(stand,steel,0,.996,0,[[.041,0],[.018,.036],[.018,.05],[.027,.054]]);
    for(let j=0;j<104;j++){
      const x=(random()-.5)*.388;
      const y=1.763+random()*.093-x*x*.95,z=.1*random()-.068;
      const reed=cylinder(stand,j%5?deepReed:trim,x/2,(1.033+y)/2,z/2,.0026,Math.hypot(x,y-1.033,z),.0008);
      reed.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(x,y-1.033,z).normalize());
    }
    shadow(plinth,0,.004,0,.64,.65,.52);
    const sconces=group(corner);
    sconces.name='Pyramid lights';
    for(const y of [1.26,1.62,1.98]){
      const triangle=new T.Shape([[-.212,0],[.212,0],[0,.234]].map(([x,h])=>new T.Vector2(x,h)));
      const shade=extrude(sconces,wall,triangle,.025,0,.005);
      shade.position.y=y;shade.position.z=.145;shade.rotation.x=-.627;
      for(const sign of [-1,1]){
        patch(sconces,wall,1,1,(u,v)=>[sign*.21*(1-v),y+.19*v,.15*u*(1-v)]);
      }
      ball(sconces,brass,0,y+.197,.039,.039);
      box(sconces,warm,0,y,.084,.32,.006,.119);
      glow(sconces,0,y-.053,.016,.74,.38,.72);
      glow(sconces,0,y-.079,.014,1.06,.66,.23,0xffb357);
    }

    // Local distance runs from the plant corner toward the stone panel.
    // Move the service controls and the curved return with the opening.
    const [g,length]=run(...backdrop.slice(1,3).map(([x,z])=>[side*x,z]).sort((a,b)=>b[0]-a[0]));
    box(g,wall,0,1.772,-.103,length+.08,3.61,.21);
    const unit=group(g,-side*length/2);
    unit.name='Replicator';
    const start=.568,throat=start+.399,end=length-.267;
    function panel(m,a,b,y,h,z,d,r=.006){
      return box(unit,m,side*(a+b)/2,y,z,b-a,h,d,r);
    }
    function returnPanel(m,y,height,depth){
      const path=new T.Shape();
      path.moveTo(start,0);path.lineTo(throat+.025,0);
      path.lineTo(throat+.025,depth);
      path.lineTo(start+.117,depth);
      path.quadraticCurveTo(start,depth,start,depth-.114);path.closePath();
      const o=extrude(unit,m,path,height,0,.004);
      o.rotation.x=pi/2;o.rotation.y=side<0?pi:0;
      o.position.y=side<0?y:y+height;
    }
    returnPanel(trim,0,.211,.186);
    returnPanel(flutes,.222,.696,.139);
    returnPanel(niche,.928,.508,.187);
    returnPanel(niche,1.449,.773,.181);
    panel(dark,start+.205,start+.319,1.267,.223,.192,.012);
    for(let i=0;i<6;i++){
      panel(i%2?warm:cream,start+.22,start+.26,1.192+i*.029,.011,.2,.003,0);
      panel(i%3?trim:light,start+.27,start+.303,1.192+i*.029,.014,.2,.003,0);
    }
    panel(trim,throat,length-.17,.113,.222,.126,.257);
    panel(flutes,throat,length-.17,.562,.672,.103,.205);
    panel(niche,throat,end,.938,.092,.15,.309);
    panel(niche,throat,end,1.918,.883,.156,.313,.014);
    panel(recess,throat,end,1.234,.501,.049,.041);
    for(const a of [throat,end-.087])panel(trim,a,a+.087,1.232,.501,.149,.237);
    panel(steel,throat,end,1.465,.022,.185,.295);
    panel(light,throat+.124,end-.124,1.447,.01,.19,.158,0);
    panel(trim,throat,end,.984,.021,.214,.261);
    panel(light,throat+.103,end-.111,.998,.009,.216,.224,0);
    for(let k=1;k<16;k++){
      const p=throat+.103+(end-throat-.214)*k/16;
      panel(steel,p,p+.003,1.003,.004,.216,.214,0);
    }
    for(const y of [.921,1.486]){
      panel(edge,end-.43,end-.182,y,.017,.314,.007,0);
      panel(niche,end-.416,end-.199,y+.006,.033,.319,.008,0);
    }
  }
  const back=group(shell,0,0,5.332,pi);
  box(back,trim,0,1.45,-.108,2.31,2.91,.23);
  box(back,flutes,0,.573,.098,2.47,.832,.207);
  box(back,niche,0,.106,.11,2.47,.212,.22);

  // Layered stone veining with fine crystalline inclusions and a green
  // translucent surround. Preserve rounded corners on the inner mouldings.
  const stone=mat(0xffffff,.49,texture(1024,448,(c,w,h)=>{
    gradient(c,w,h,[[0,'#524538'],[.25,'#966d5b'],[.6,'#d18a67'],[1,'#944335']]);
    for(let j=-15;j<25;j++){
      const y=j*29+random()*14;
      c.beginPath();
      for(let x=0;x<w;x++){
        const f=y+.35*x+34*Math.sin(.007*x+j*.32)+7*Math.sin(.031*x+.63*j)+2.3*Math.sin(x*.083)+random()*2.5;
        c.lineTo(x,f);
      }
      c.lineWidth=12;c.strokeStyle='#612f2347';c.stroke();
      c.lineWidth=2+random()*4;c.strokeStyle=j<-4?'#3e2019c0':j%3?'#ffd195cc':'#ffc99f6b';c.stroke();
      c.save();c.translate(0,3);c.lineWidth=1;c.strokeStyle='#572c24ae';c.stroke();c.restore();
    }
    grain(c,w,h,98);
  }));
  stone.color.setHex(0xe3c2bc);
  stone.bumpMap=stone.map;stone.bumpScale=.0016;
  // The frame floats inside a real reveal. A lit green cove is visible
  // behind the timber on all sides, including from the service aisle.
  function frame(m,w,h,r,opening,z,d){
    const shape=new T.Shape(rounded(0,1.685,w,h,r).getPoints(9));
    if(opening){
      const [a,b,k]=opening;
      shape.holes.push(new T.Path(rounded(0,1.685,a,b,k).getPoints(9)));
    }
    const o=extrude(back,m,shape,d,z,.006);
    const {uv,position:p}=o.geometry.attributes;
    for(let i=0;i<uv.count;i++)uv.setXY(i,.5+p.getX(i)/(w+.016),.5+(p.getY(i)-1.685)/(h+.016));
  }
  frame(wall,2.565,1.435,.038,[2.311,1.118,.163],.028,.361);
  const cove=mat(0x06432c,.32,null,{emissive:0x006636,emissiveIntensity:.46});
  const timber=mat(0xc39b70,.48,wood.map);
  frame(cove,2.334,1.149,.17,null,.041,.081);
  // Sweep the light from just behind the wood out to the lip of the
  // plaster. Its brightest point is tucked against the inner edge.
  const reveal=[[2.155,.961,.11,.294],[2.238,1.045,.134,.314],[2.302,1.109,.16,.375]]
    .map(([w,h,r,z])=>rounded(0,1.685,w,h,r).getPoints(9).map(p=>[p.x,p.y,z]));
  patch(back,emerald,reveal[0].length-1,2,(u,v)=>reveal[2*v][Math.round(u*(reveal[0].length-1))]);
  frame(cove,2.184,.978,.124,null,.127,.09);
  frame(timber,2.177,.984,.12,[2.009,.821,.061],.215,.12);
  frame(edge,2.022,.839,.065,[1.99,.806,.052],.228,.04);
  frame(stone,2.005,.816,.053,null,.213,.022);

  // One shallow cutout in each soffit. The lamp wells open through
  // a second, inset surface inside that cutout.
  const outline=path=>new T.Shape(path.map(([x,z])=>new T.Vector2(x,-z)));
  function canopy(path,y,opening,inset,lights,r,depth){
    const face=outline(path),rim=opening.getPoints(48);
    face.holes.push(new T.Path(rim));
    const body=extrude(roof,wall,face,3.55-y-.022,0,.022);
    body.rotation.x=-pi/2;body.position.y=y+.022;
    const plate=new T.Shape(rim);
    for(const [x,z] of lights){
      const hole=new T.Path();hole.absarc(x,-z,r,0,tau);
      plate.holes.push(hole);
      const tube=group(roof,x,y+inset,z);
      tube.name='Recessed light';
      lathe(tube,well,0,0,0,[[r+.001,0],[r-.012,.022],[r-.05,depth*.68],[r-.113,depth]]);
      cylinder(tube,warm,0,depth+.003,0,r-.078,.012);
      glow(tube,0,-.002,0,2.12*r,2.12*r,.161,0xffda90).rotation.x=pi/2;
    }
    const lining=s.mesh(roof,new T.ShapeGeometry(plate,48),trim,0,y+inset,0);
    lining.rotation.x=-pi/2;
  }
  // Offset the joint onto the outside of each bevelled face. Extend
  // the ends slightly to meet across the splayed corners.
  function joint(path,faces,y,side=1){
    for(const i of faces){
      const [x,z]=path[i],[a,b]=path[(i+1)%path.length];
      const length=Math.hypot(a-x,b-z),dx=(a-x)/length,dz=(b-z)/length;
      const u=side*.022*dz,v=-side*.022*dx;
      rod(roof,edge,.008,[x+u-.012*dx,y,z+v-.012*dz],[a+u+.012*dx,y,b+v+.012*dz]);
    }
  }
  for(const side of [-1,1]){
    const path=doorCanopy.map(([x,z])=>[side*x,z]);
    const x=side*doorLight[0],z=doorLight[1];
    const ring=new T.Shape();
    ring.absarc(x,-z,.651,0,tau);
    canopy(path,2.593,ring,.053,[[x,z]],.539,.1);
    joint(path,[0,1],3.061,side);
  }
  // Same splayed footprint at the base, each bullnose and the light sheet.
  const mirror=points=>[...points,...points.slice().reverse().map(([x,z])=>[-x,z])];
  const counterPath=d=>mirror([[1.21+d*.22,2.981-d],[2.204+d,3.489-d*.56],
    [1.946+d*.47,4.025+d],[1.068,3.55+d]]);
  function counter(m,y,h,d){
    const o=extrude(furniture,m,outline(counterPath(d)),h,0,.004);
    o.rotation.x=-pi/2;o.position.y=y;
    return o;
  }
  // Mottled cladding falls into shade below the overhang. Wrap the finish
  // around the mitres using height above the bottom rail for the V axis.
  const base=mat(0x94a4a0,.74,texture(512,512,(c,w,h)=>{
    c.drawImage(mats.pile.image,0,0);
    gradient(c,w,h,[[0,'#0e1627e8'],[.18,'#1720387a'],[.45,'#343c4b00'],[.8,'#29252800'],[1,'#16151cc4']]);
  }));
  counter(dark,.006,.082,-.128);
  counter(trim,.088,.034,.015);
  counter(edge,.122,.047,-.063);
  const cladding=counter(base,.171,.824,-.073);
  const {uv,position:p}=cladding.geometry.attributes;
  for(let i=0;i<p.count;i++)uv.setY(i,Math.min(.998,Math.max(.002,p.getZ(i)/.824)));
  for(const sign of [-1,1]){
    const contact=shadow(furniture,sign*1.65,.004,3.552,1.91,1.38,.62,true);
    contact.rotation.order='YXZ';contact.rotation.y=-sign*.478;
  }
  shadow(furniture,0,.003,3.257,3.85,1.347,.65,true);
  // Sweep three rounded wooden beads around the front and both ends.
  // Matching mitres at each corner leave no gaps between segments.
  function rail(y){
    const n=18,profiles=[];
    for(let j=0;j<=n;j++){
      const a=pi*(j/n-.5);
      const points=counterPath(-.014+.028*Math.cos(a));
      profiles.push([5,6,7,0,1,2].map(i=>[points[i][0],y+.023*Math.sin(a),points[i][1]]));
    }
    for(let j=0;j<5;j++)patch(furniture,wood,1,n,(u,v)=>profiles[Math.round(v*n)][j+u]);
  }
  wood.side=T.DoubleSide;
  for(const y of [.165,.982]){
    counter(edge,y,.127,-.014);
    for(let k=0;k<3;k++)rail(y+.022+.044*k);
  }
  counter(wood,1.107,.016,-.018);
  counter(light,1.122,.007,-.05);
  // The worn worktop and dark access panels follow all three faces on
  // the bartender's side. Keep the service shelf below the luminous top.
  const faded=mat(0xffffff,.72,texture(512,128,(c,w,h)=>{
    gradient(c,w,h,[[0,'#765a44'],[.45,'#907359'],[1,'#695444']]);
    for(let i=0;i<166;i++){
      const y=random()*h;
      c.strokeStyle=i%3?'#42271d53':'#d5b18656';
      c.beginPath();c.moveTo(0,y);c.bezierCurveTo(180,y+6,346,y-11,w,y);c.stroke();
    }
    grain(c,w,h,28);
  }));
  const access=mat(0x090818,.52);
  const inner=[[-1.95,4.025],[-1.068,3.55],[1.068,3.55],[1.95,4.025]];
  for(let i=0;i<3;i++){
    const [a,b]=inner.slice(i,i+2),[g,w]=run(a,b);
    box(g,trim,0,.558,-.038,w,.942,.125,.009);
    box(g,access,0,.571,.032,w-.084,.71,.025,.009);
    box(g,edge,0,1.056,.011,w-.015,.089,.014);
    for(const sign of [-1,1]){
      box(g,steel,sign*(w/2-.054),.57,.046,.007,.68,.004);
    }
  }
  const shelf=outline(mirror([[1.067,3.541],[1.952,4.018],[1.865,4.191],[1.022,3.735]]));
  const ledge=extrude(furniture,faded,shelf,.045,0,.004);
  ledge.rotation.x=-pi/2;ledge.position.y=.965;
  for(const sign of [-1,1])for(let i=0;i<3;i++){
    const x=1.389+.149*i;
    pour(s,furniture,sign*x,1.014,3.652+.536*(x-1.068),[0x88242b,0x2e626f,0xb5b037][i],'bottle');
  }
  const hood=mirror(barCanopy);
  // The three reflectors line up against the relief wall, sharing a
  // one-inch recessed tray. Only the wood counter splays at the ends.
  const pitch=1.156;
  const opening=rounded(0,-barLightRow,2*pitch+trayWidth,trayWidth,trayWidth/2);
  canopy(hood,2.429,opening,.0254,[-pitch,0,pitch].map(x=>[x,barLightRow]),.539,.457);
  for(const x of [-pitch,0,pitch])glow(back,x,2.396,.404,.9,.457,.66,0xffd07e);
  joint(hood,[0,4,5],3.061);
  // The flat front is toward the counter (local -Z). A low upholstered
  // edge runs down both sides from the raised back to the front corners.
  const leather=textile(0x817b79),cushion=textile(0x978d86);
  leather.side=T.DoubleSide;
  const shellCurve=new T.CatmullRomCurve3([
    [-.248,-.231],[-.266,-.102],[-.27,.032],[-.23,.168],[-.135,.256],
    [0,.283],[.135,.256],[.23,.168],[.27,.032],[.266,-.102],[.248,-.231]
  ].map(([x,z])=>new T.Vector3(x,0,z)));
  const shellPath=shellCurve.getPoints(64);
  const padShape=new T.Shape(shellPath.map(p=>new T.Vector2(p.x*.909,-p.z*.907)));
  padShape.closePath();
  const profile=[[-.014,0],[.009,.003],[.021,.031],[.026,.125],[.036,.902],
    [.035,.96],[.03,.994],[.02,1],[.005,.995],[-.003,.962],[-.007,.902],[-.022,.1],[-.014,0]];
  for(let i=-3;i<=3;i++){
    const a=Math.abs(i),k=Math.sign(i);
    const seat=group(furniture,k*[0,.718,1.436,2.066][a],0,[2.547,2.547,2.597,2.929][a],pi-(a<2?0:k*.475));
    seat.name='Bar stool';
    shadow(seat,0,.006,0,1.16,1.18,.29);
    tube(seat,steel,.016,shellPath.map(p=>[p.x*.92,.021,p.z]),false,60);
    tube(seat,steel,.015,shellPath.map(p=>[p.x*.91,.681,p.z*.903]),false,60);
    for(const sign of [-1,1])rod(seat,steel,.016,[sign*.228,.02,-.231],[sign*.224,.686,-.209]);
    for(const dx of [-.046,0,.046])rod(seat,steel,.009,[dx,.019,.279],[dx,.687,.252]);
    rod(seat,steel,.015,[-.227,.285,-.222],[.227,.285,-.222]);
    const pad=extrude(seat,cushion,padShape,.051,0,.023);
    pad.rotation.x=-pi/2;pad.position.y=.715;
    const wrap=patch(seat,leather,66,profile.length-1,(u,v)=>{
      const j=Math.round(u*66),t=Math.max(0,Math.min(64,j-1))/64;
      const p=shellPath[t*64],n=shellCurve.getTangent(t);
      const [offset,h]=profile[Math.round(v*(profile.length-1))];
      const cap=j===0||j===66;
      const height=.137+.223*Math.max(0,(p.z+.231)/.514)**1.45;
      const d=cap?.008:offset;
      return [p.x-n.z*d,.693+height*(cap?.5:h),p.z+n.x*d-(cap?.006:0)];
    });
    const uv=wrap.geometry.attributes.uv,points=wrap.geometry.attributes.position;
    for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*2.4,points.getY(j)*1.35);
  }
  for(const [x,z,c,kind] of [[-1.343,3.19,0x971022],[-.4,3.148,0xffc300,'round'],
    [.13,3.224,0x324836,'slim'],[1.21,3.261,0x475363]])pour(s,furniture,x,1.134,z,c,kind);

}
