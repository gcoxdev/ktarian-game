import { deck, hullZ, hullYaw, innerZ, inboardProfile, leftEnd, bathStart, livingX, deskChair } from './plan.mjs';

export function furnishCabin(s) {
  const {T,pi,tau,palette:m,group,item,mat,textile,basic,mesh,box,ball,plane,
    cylinder,lathe,tube,rod,patch,texture,gradient,grain,random,shadow,glow,batch}=s;
  const wine=textile(0x884c65), seat=textile(0x997d82), orchid=textile(0xc793a8);
  const granite=textile(0x8e8786), pearl=textile(0xede4df), seam=mat(0x62424e);
  const canvas=mat(0x887078,.57), mahogany=mat(0x573342,.43),stone=mat(0xc0ada4,.46);
  const green=[0x376050,0x4a7250,0x254e42,0x77834e,0x364f32].map(c=>mat(c,.47,null,{side:T.DoubleSide}));
  const flowers=[0xff7335,0xffaa37,0xdc6c75,0xffd5b0].map(c=>mat(c,.48,null,{side:T.DoubleSide}));
  const signed=(f,e)=>Math.sign(f)*Math.pow(Math.abs(f),e);
  function roll(g,material,x,y,z,w,h,d,ax=0,az=0,edge=seam,n=.37) {
    const part=group(g,x,y,z);part.rotation.set(ax,0,az);
    function pt(a,b){
      const t=signed(Math.cos(b),n), dx=signed(Math.cos(a),n)*t, dz=signed(Math.sin(a),n)*t;
      const k=signed(Math.sin(b),n);
      const wrinkles=(Math.sin(21*dx+6*dz)+.45*Math.sin(48*dx-3*dz))*Math.pow(Math.abs(dz),6);
      const gather=.032*Math.cos(15*dx-6*dz)*Math.abs(dz)**6+.031*Math.sin(17*dz+8*dx)*Math.abs(dx)**7;
      const fold=.039*wrinkles+gather;
      const edgePressure=Math.exp(-10*k*k)*(Math.abs(dx)**8+Math.abs(dz)**8);
      const crown=.044*(1-dx*dx)*(1-dz*dz);
      const pinch=1-.019*edgePressure;
      return [dx*w/2*pinch,k*h/2*(1+fold+crown-.045*Math.exp(-dx*dx*6)),dz*d/2*pinch];
    }
    const cols=w<.2?40:104,rows=w<.2?20:48;
    const pillow=patch(part,material,cols,rows,(u,v)=>pt(-tau*u,(v-.5)*pi));
    // Superellipsoid parameterization wraps along one seam.
    const {normal,uv,position}=pillow.geometry.attributes;
    // Project the weave onto each padded surface to keep a constant thread
    // spacing across the flattened top of the mattress and seat cushions.
    for(let i=0;i<uv.count;i++){
      uv.setXY(i,position.getX(i)*1.21,(position.getZ(i)+position.getY(i)*.51)*1.21);
    }
    for(let j=0;j<=rows;j++) {
      const k=j*(cols+1);
      const norm=s.v().fromBufferAttribute(normal,k).add(s.v().fromBufferAttribute(normal,k+cols)).normalize();
      for(const i of [k,k+cols])normal.setXYZ(i,norm.x,norm.y,norm.z);
    }
    if(edge)tube(part,edge,.0045,Array.from({length:80},(_,i)=>pt(i*tau/80,0)),true,104);
    return part;
  }
  // Leaf UVs run from the stem to the tip. Fold the blade down its
  // centre vein and rotate the cross-section along the drooping tip.
  const veins=texture(128,256,(c,w,h)=>{
    gradient(c,w,h,[[0,'#bcbe9d'],[.14,'#ebecc3'],[.47,'#bec19f'],[.5,'#ffffc3'],
      [.53,'#ecedc0'],[.83,'#ccd4b1'],[1,'#f6efad']],true);
    for(let i=0;i<86;i++)for(const side of [-1,1]){
      c.strokeStyle=i%3?'#42502d36':'#ffffdb5c';c.lineWidth=.84;
      c.beginPath();c.moveTo(64,4*i);
      c.quadraticCurveTo(64+side*39,4*i-11,64+side*66,4*i-49);c.stroke();
    }
    grain(c,w,h,13);
  });
  const leaves=[0x50894a,0x739748,0x33724c,0x8baf58,0x355c35].map(c=>
    mat(c,.41,veins,{side:T.DoubleSide,bumpMap:veins,bumpScale:.00078}));
  const bark=mat(0x71503b,.87),soil=mat(0x352621),planterBody=mat(0xa99687,.58,m.sand.map);
  function foliage(g,x,y,z,size,kind='low') {
    const stem=group(g,x,y,z);stem.scale.setScalar(size);
    const bouquet=kind==='lily', tall=kind==='tree';
    if(tall) {
      lathe(stem,planterBody,0,0,0,[[0,0],[.17,0],[.179,.009],[.19,.056],[.207,.29],
        [.213,.37],[.209,.389],[.2,.396],[.185,.396],[.181,.38],[.18,.36],[0,.36]]);
      cylinder(stem,soil,0,.368,0,.184,.018);
      cylinder(stem,m.bronze,0,.033,0,.188,.012);
      for(let i=0;i<3;i++){
        const a=2*pi*i/3,dx=.124*Math.cos(a),dz=.124*Math.sin(a);
        const h=1.54-.325*i;
        tube(stem,bark,.016,[[dx*.43,.36,dz*.43],[dx*.62,h*.7,dz*.68],[dx,h,dz]]);
        for(let j=0;j<5;j++)cylinder(stem,bark,dx*(.7+.051*j),h-.32+.063*j,dz*(.7+.051*j),.018,.014);
      }
      shadow(stem,0,.007,0,.81,.81);
    }
    const count=tall?57:bouquet?31:27;
    for(let i=0;i<count;i++){
      const cluster=i%3,tier=Math.floor(i/3)/19;
      const a=i*2.399,cs=Math.cos(a),sn=Math.sin(a);
      const r=tall?.252+.176*random():bouquet?.129+.127*random():.109+.261*random();
      const start=tall?1.54-.325*cluster-.26*tier:(bouquet?.46:.064)*random();
      const dh=tall?.25+.22*random()-.136*tier:.13+.196*random();
      const droop=tall?.16+random()*.28+tier*.24:.105+random()*.2;
      const width=tall?.032+.032*random():bouquet?.017:.055;
      const twist=1.26*(random()-.5),bend=.066*(random()-.5);
      const ox=tall?.115*Math.cos(cluster*2*pi/3):0,oz=tall?.115*Math.sin(cluster*2*pi/3):0;
      patch(stem,leaves[i%leaves.length],10,tall?30:22,(u,v)=>{
        const t=2*u-1;
        const cross=t*width*(Math.sin(v*pi)**.78)*(.98+.045*Math.sin(21*v+i));
        const reach=r*(v+.19*Math.sin(v*pi));
        const wave=twist*v+.12*Math.sin(v*8+i);
        const lateral=cross*Math.cos(wave)+bend*v*v;
        const ridge=width*(.28*Math.abs(t)-.11*t*t)*Math.sin(v*pi);
        return [ox+cs*reach-sn*lateral,start+dh*Math.sin(v*2.35)-droop*v**3+ridge+cross*Math.sin(wave),
          oz+sn*reach+cs*lateral];
      });
    }
    if(tall)return;
    for(let i=0;i<(bouquet?8:5);i++) {
      const h=(bouquet?.74:.386)*(.54+random()*.55),a=i*2.4;
      const x=(bouquet?.263:.208)*Math.sin(a),z=(bouquet?.121:.104)*Math.cos(a);
      tube(stem,green[0],.004,[[0,0,0],[.34*x,h*.54,z*.63],[x,h,z]]);
      const bloom=group(stem,x,h,z,a);
      bloom.rotation.x=.24+random()*.43;
      const petals=bouquet?6:10;
      for(let j=0;j<petals;j++){
        const q=j*tau/petals,cs=Math.cos(q),sn=Math.sin(q),long=j%2===0;
        const len=bouquet?.118:long?.077:.057;
        patch(bloom,flowers[bouquet?i%2:2+i%2],8,13,(u,v)=>{
          const spread=len*v**1.43;
          const width=(u-.5)*(bouquet?.054:.049)*Math.sin(pi*v)**.65;
          const rise=len*(Math.sin(v*2.64)*.714+v*(long?.09:.52))+Math.abs(width)*.47;
          return [cs*spread-sn*width,rise,sn*spread+cs*width];
        });
      }
      ball(bloom,flowers[1],0,.039,0,.016,.021,.016);
      if(!bouquet)continue;
      for(let j=0;j<4;j++) {
        const branch=[x+.12*Math.sin(a+j*1.75),h+.126*random(),z+.12*Math.cos(a+j*1.75)];
        rod(stem,green[1],.002,[x*.66,h*.54,z*.63],branch);
        for(let k=0;k<4;k++){
          const bud=[branch[0]+.056*random(),branch[1]+.046*random(),branch[2]];
          rod(stem,green[2],.0014,branch,bud);
          ball(stem,flowers[3],...bud,.009);
        }
      }
    }
  }
  function bowl(g,x,y,z,r,fruit=false) {
    const part=group(g,x,y,z);part.scale.setScalar(r);
    const profile=[[0,0],[.32,0],[.355,.011],[.372,.038],[.39,.07]];
    for(let i=1;i<=18;i++){
      const t=i/18;
      profile.push([.39+.61*t,.07+.12*t+.30*t**3]);
    }
    profile.push([.978,.508],[.95,.5]);
    for(let i=17;i>=0;i--){
      const t=i/18;
      profile.push([.95*t,.16+.34*t**3]);
    }
    lathe(part,fruit?m.steel:m.glass,0,0,0,profile);
    lathe(part,m.steel,0,.48,0,[[.984,0],[1,.01],[1,.04],[.96,.05],[.95,.02]]);
    shadow(part,0,.005,0,2.3,2,.62);
    if(fruit)for(let i=0;i<9;i++){
      const a=i*2.4,r=i<7?.568:.217;
      const x=r*Math.sin(a),z=r*Math.cos(a),y=(i<7?.472:.678)+.06*random();
      ball(part,flowers[i%3],x,y,z,.226,.211,.215);
      rod(part,bark,.014,[x,y+.199,z],[x+.026,y+.264,z]);
    }
  }
  function sofa(name,x,width,parts) {
    const seatRoot=item(name,x,0,hullZ(x)+1.211,hullYaw(x));
    shadow(seatRoot,0,.008,.05,width*1.34,1.86,.9,true);
    box(seatRoot,m.dark,0,.087,0,width-.22,.172,.84,.027);
    box(seatRoot,mahogany,0,.221,0,width,.229,.971,.059);
    box(seatRoot,seam,0,.513,-.41,width,.76,.18,.083);
    for(let i=0;i<parts;i++) {
      const w=(width-.34)/parts, dx=(i-(parts-1)/2)*w;
      shadow(seatRoot,dx,.491,-.152,w*1.5,.52,.67,true);
      roll(seatRoot,seat,dx,.388,.098,w-.007,.193,.81,0,0,seam,.24);
      roll(seatRoot,seat,dx,.695,-.298,w-.007,.296,.57,1.39,0,seam,.29);
    }
    for(const sign of [-1,1]){
      if(x===0){
        const bolster=group(seatRoot,sign*(width/2-.139),.592,.071);
        lathe(bolster,seat,0,0,0,[[0,-.35],[.098,-.35],[.115,-.344],[.126,-.323],
          [.131,-.128],[.131,.128],[.126,.323],[.115,.344],[.098,.35],[0,.35]]).rotation.x=pi/2;
        for(const end of [-1,1]){
          mesh(bolster,new T.TorusGeometry(.108,.005,10,80),seam,0,0,.347*end);
          ball(bolster,canvas,0,0,.349*end,.036,.036,.008);
        }
        continue;
      }
      const arm=group(seatRoot,sign*(width/2-.093),.48,0);
      roll(arm,seat,0,.013,0,.216,.48,1.001,0,0,seam,.34);
      roll(arm,seat,0,.2,-.229,.218,.324,.56,.43,0,null,.49);
    }
    return seatRoot;
  }
  sofa('Living · Sofa',livingX,2.666,3);
  sofa('Sitting · Sofa',0,1.881,3);
  const shelf=item('Living · Window shelf',livingX,.692,hullZ(livingX)+.467,hullYaw(livingX));
  box(shelf,canvas,0,-.012,0,2.61,.161,.398,.049);
  bowl(shelf,-.948,.067,0,.184,true);
  for(let i=0;i<3;i++) box(shelf,i===2?m.shell:m.plum,.934,.086+.042*i,0,.362,.041,.23,.012).rotation.y=.11*i;
  const planter=item('Sitting · Flowers',0,.654,hullZ(0)+.738,hullYaw(0));
  box(planter,canvas,0,-.024,-.23,1.858,.092,.36,.036);
  lathe(planter,m.pewter,0,.015,0,[[0,0],[.18,0],[.22,.042],[.264,.072],[.251,.087],[0,.082]]);
  foliage(planter,0,.095,.039,.978);
  const tree=item('Sitting · Tall plant',-.864,0,-.436);
  foliage(tree,0,0,0,.87,'tree');

  function glassTable(name,x,z,r,h){
    const g=item(name,x,0,z);
    shadow(g,0,.009,0,r*2.9,r*2.49,.81);
    shadow(g,0,.013,0,r*1.65,r*1.65,.94);
    cylinder(g,m.glass,0,h,0,r,.024);
    lathe(g,m.pewter,0,h,0,[[r-.004,-.014],[r,-.013],[r+.002,-.009],[r+.002,.009],[r,.013],[r-.004,.014],[r-.005,-.014]]);
    lathe(g,m.dark,0,0,0,[[0,.007],[r*.46,.007],[r*.486,.01],[r*.49,.021],[r*.486,.032],
      [r*.471,.043],[r*.438,.051],[.115,.063],[.096,.071],[.083,.081],[.076,.098],[.071,.16],[0,.16]]);
    cylinder(g,m.pewter,0,.152,0,.074,.014,.069);
    cylinder(g,m.steel,0,h/2,0,.048,h-.028);
    for(let i=0;i<4;i++){
      const a=i*tau/4+.56,dx=Math.sin(a)*r*.72,dz=Math.cos(a)*r*.72;
      rod(g,m.steel,.025,[0,h*.25,0],[dx,h-.033,dz]);
      cylinder(g,m.pewter,dx,h-.026,dz,.048,.026);
      cylinder(g,m.black,dx,h-.013,dz,.039,.003);
      cylinder(g,m.steel,dx,h+.012,dz,.022,.004);
      if(h>.45) {
        rod(g,m.pewter,.019,[dx,.023,dz],[dx,h-.032,dz]);
        cylinder(g,m.dark,dx,.012,dz,.033,.024);
        shadow(g,dx,.004,dz,.21,.215,.86);
      }
    }
    return g;
  }
  const livingTable=glassTable('Living · Glass table',livingX,-1.036,.544,.502);
  const flowersRoot=item('Living · Flower arrangement',livingX,.515,-1.036);
  lathe(flowersRoot,m.steel,0,0,0,[[0,0],[.097,0],[.1,.011],[.064,.027],[.057,.098],[.092,.181],[.168,.219],[.17,.229],[.149,.227],[.072,.164],[0,.164]]);
  shadow(flowersRoot,0,.005,0,.386,.33);
  foliage(flowersRoot,0,.171,0,.764,'lily');
  const coffee=glassTable('Sitting · Coffee table',-.094,-1.151,.37,.385);
  bowl(coffee,-.106,.397,.047,.176,true);

  // The seat is one continuous U in cross section. Bend the entire cushion
  // around a horizontal axis so the foam stays thick at the curved edges.
  const shellChair=item('Sitting · Shell chair',.736,0,-.084,-1.805);
  shadow(shellChair,0,.006,0,1.08,.98);
  const grey=textile(0x73757b);
  const seatPad=roll(shellChair,grey,0,.382,.017,.788,.091,.586,0,0,null,.55);
  const foam=seatPad.children[0].geometry,points=foam.attributes.position;
  const radius=.432;
  for(let i=0;i<points.count;i++){
    const angle=points.getX(i)/radius,r=radius-points.getY(i),z=points.getZ(i);
    points.setXYZ(i,r*Math.sin(angle),radius-r*Math.cos(angle)+.046*(z/.293)**2,
      z-.035*angle**2);
  }
  foam.computeVertexNormals();
  for(const x of [-.191,.191]){
    tube(shellChair,m.pewter,.019,[[x,.444,-.185],[x,.048,-.19],[x,.024,0],[x,.048,.204],[x,.426,.184]]);
  }
  const cushion=roll(shellChair,grey,0,.595,-.182,.537,.127,.345,1.23,0,null,.65);
  const pad=cushion.children[0].geometry,vertices=pad.attributes.position;
  for(let i=0;i<vertices.count;i++) {
    vertices.setY(i,vertices.getY(i)+.944*vertices.getX(i)**2);
  }
  pad.computeVertexNormals();
  const tea=item('Sitting · Side table',.735,0,-.768);
  shadow(tea,0,.008,0,.654,.664);
  cylinder(tea,m.dark,0,.021,0,.167,.042,.146);
  for(const x of [-.067,.067])cylinder(tea,m.black,x,.252,0,.018,.442);
  cylinder(tea,m.pewter,0,.469,0,.218,.026);
  cylinder(tea,m.glass,0,.489,0,.222,.013);
  bowl(tea,0,.499,0,.132);

  // Apply proportions below the editable root so Reset preserves the fit.
  function fitted(name,x,z,yaw,width,height,depth) {
    const g=group(item(name,x,0,z,yaw));
    g.scale.set(width,height,depth);
    return g;
  }
  const bathChair=fitted('Bedroom 2 · Low chair',bathStart-.534,.201,-1.506,.816,.89,.79);
  shadow(bathChair,0,.007,0,1.4,1.29,.85);
  box(bathChair,m.dark,0,.124,0,.73,.248,.647,.113);
  box(bathChair,mahogany,0,.274,0,.862,.28,.77,.127);
  roll(bathChair,wine,0,.421,.069,.705,.167,.634,0,0,seam,.35);
  roll(bathChair,wine,0,.614,-.215,.697,.17,.546,1.28,0,seam,.41);
  for(const x of [-.379,.379])box(bathChair,mahogany,x,.438,.006,.131,.361,.756,.065);

  function plate(name,x,y,z,yaw) {
    const g=item(name,x,y,z,yaw);
    const plateMap=texture(384,384,(c,w,h)=>{
      const g=c.createRadialGradient(195,178,7,192,192,194);
      for(const [k,color] of [[0,'#e1c7b0'],[.31,'#b9837e'],[.63,'#859aaf'],[.86,'#566d8e'],[.944,'#ccbfa9'],[1,'#576581']])g.addColorStop(k,color);
      c.fillStyle=g;c.fillRect(0,0,w,h);
      for(let i=0;i<80;i++){
        c.beginPath();c.ellipse(191,198,34+random()*99,21+random()*14,-.54+i*.022,0,pi);
        c.strokeStyle=i%2?'#70587366':'#e1b38986';c.stroke();
      }
      grain(c,w,h,19);
    });
    // A shallow glazed dish with a turned lip and a concave face.
    const dish=lathe(g,m.bronze,0,0,0,[[0,-.012],[.16,-.012],[.242,.019],
      [.266,.043],[.264,.051],[.257,.053],[.248,.044],[.231,.037]]);
    dish.rotation.x=pi/2;
    const surface=mat(0xffffff,.226,plateMap,{metalness:.26});
    const plate=mesh(g,new T.RingGeometry(.0001,.253,96,22),surface);
    const {position}=plate.geometry.attributes;
    for(let i=0;i<position.count;i++){
      const r=Math.hypot(position.getX(i),position.getY(i))/.253;
      position.setZ(i,.005+.043*r**3);
    }
    plate.geometry.computeVertexNormals();
    const occlusion=shadow(g,0,-.03,-.022,.91,.924,.44);occlusion.rotation.x=0;
  }
  plate('Bedroom 2 · Ceramic plate',bathStart-.183,1.602,.204,-pi/2);
  const cornerX=deck.bays[2].right;
  const entryAngle=Math.atan2(innerZ(livingX)-innerZ(cornerX),cornerX-livingX);
  plate('Living · Hanging plate',cornerX-.356,1.581,innerZ(cornerX-.356)-.148,pi+entryAngle);
  // A sector bounded by the angled corridor wall and the bedroom partition.
  const cabinet=fitted('Living · Corner cabinet',cornerX-.134,innerZ(cornerX)-.078,0,.808,.948,.808);
  shadow(cabinet,-.347,.007,-.252,1.46,1.41,.8);
  const arcStart=pi/2, arcEnd=pi+entryAngle;
  function sector(material,r,y,h) {
    const profile=new T.Shape();
    profile.moveTo(0,0);profile.absarc(0,0,r,arcStart,arcEnd,false);profile.lineTo(0,0);
    const shelf=s.extrude(cabinet,material,profile,h,0,.01);
    shelf.rotation.x=-pi/2;shelf.position.set(0,y,0);
  }
  sector(m.dark,.641,.01,.088);
  sector(mahogany,.689,.098,.705);
  for(const y of [.296,.546,.791]){
    sector(seam,.691,y,.007);
    sector(m.bronze,.692,y+.008,.003);
  }
  sector(stone,.727,.816,.064);
  const vase=group(cabinet,-.358,.89,-.249);
  lathe(vase,m.plum,0,0,0,[[0,0],[.116,0],[.131,.033],[.088,.167],[.064,.192],[.062,.204],[0,.204]]);
  for(let i=0;i<11;i++) {
    const dx=(random()-.5)*.34;
    tube(vase,green[i%4],.005,[[0,.174,0],[dx*.7,.426,-.027+random()*.11],[dx*1.5,.56+random()*.21,-.15+random()*.29]]);
  }
  foliage(vase,0,.169,0,.473);

  function display(g,x,y,z,scale,lit,yaw=0) {
    const foot=group(g,x,y,z,yaw);
    foot.scale.setScalar(scale);
    box(foot,m.black,0,.03,0,.493,.052,.334,.024);
    box(foot,lit?m.shell:m.pewter,0,.041,0,.494,.028,.336,.014);
    box(foot,m.black,0,.055,0,.472,.011,.317,.005);
    cylinder(foot,m.bronze,0,.067,-.102,.023,.449).rotation.z=pi/2;
    const panel=group(foot,0,.073,-.094);
    panel.rotation.x=-.191;
    box(panel,lit?m.shell:m.black,0,.161,0,.466,.337,.057,.027);
    box(panel,m.black,0,.161,.027,.429,.286,.009,.004);
    box(panel,lit?stone:m.pewter,0,.162,-.029,.396,.262,.008,.003);
    for(let i=0;i<9;i++)box(panel,mahogany,-.076+.019*i,.084,-.034,.01,.045,.002);
    const displayMap=texture(512,324,(c,w,h)=>{
      gradient(c,w,h,[[0,'#181923'],[.54,'#060615'],[1,'#221c25']]);
      const colors=['#df936c','#898fcc','#c87873','#efc185'];
      for(let i=0;i<8;i++){
        c.fillStyle=colors[i%4];c.beginPath();c.roundRect(14,35+i*31,73,26,[13,0,0,13]);c.fill();
        for(let j=0;j<6;j++)c.fillRect(107+j*37,38+i*31,7+random()*26,4);
      }
      c.fillStyle=colors[0];c.fillRect(34,16,449,11);c.fillRect(34,289,449,12);
      c.fillStyle='#e7d9bb';c.font='bold 14px monospace';
      c.fillText('PERSONAL ACCESS',340,57);
      for(let i=0;i<16;i++) {
        const height=29+random()*128;
        c.fillStyle=colors[i%4];c.fillRect(341+i*9,261-height,5,height);
        c.fillStyle='#393a50';c.fillRect(341+i*9,84,5,171-height);
      }
      gradient(c,w,h,[[0,'#fff2df40'],[.27,'#fff8ed06'],[.28,'#ffffff00'],[1,'#08071600']],true);
    });
    plane(panel,basic(lit?0xe3c9be:0x655563,displayMap),0,.16,.0327,.413,.266);
    for(let i=0;i<4;i++)for(let j=0;j<8;j++){
      const x=-.175+.05*j,z=.016+.031*i;
      box(foot,i===0&&j<3?m.strip:m.ash,x,.063,z,.043,.004,.023,.0018);
      box(foot,m.dark,x-.01,.0653,z-.004,.01+.003*((i+j)%3),.0004,.0024);
    }
  }
  const deskX=2.205;
  const deskAngle=Math.atan2(innerZ(1.27)-innerZ(deskX),deskX-1.27);
  const desk=fitted('Living · Writing desk',deskX,innerZ(deskX)-.47,deskAngle,.784,.96,.877);
  shadow(desk,0,.006,0,2.39,1.419,.73,true);
  box(desk,m.shell,0,.72,0,1.618,.122,.8,.06);
  box(desk,stone,0,.65,0,1.41,.03,.572,.015);
  for(const side of [-1,1]) {
    const x=side*.662;
    box(desk,m.black,x,.039,.005,.117,.062,.628,.029);
    tube(desk,m.pewter,.05,[[x,.06,-.223],[x,.123,-.15],[x,.365,.127],[x,.545,.15],[x,.653,.055]]);
    box(desk,stone,x,.508,.058,.084,.227,.344,.04);
  }
  // Keep the display facing into the room when the chair swivels to the stars.
  display(desk,-.182,.783,.124,1.13,true,pi);
  box(desk,m.plum,.338,.793,.059,.287,.022,.201,.01).rotation.y=-.13;
  const chair=fitted('Living · High-backed chair',deskChair.x,deskChair.z,pi-deskChair.bearing*pi/180,.918,.945,.902);
  shadow(chair,0,.005,0,1.12,1.05,.83);
  for(let i=0;i<5;i++) {
    const spoke=group(chair,0,0,0,i*tau/5);
    for(const x of [-.022,.022]){
      cylinder(spoke,m.dark,x,.046,.336,.046,.034).rotation.z=pi/2;
      cylinder(spoke,m.pewter,x*1.76,.046,.336,.022,.005).rotation.z=pi/2;
    }
    rod(spoke,m.black,.032,[0,.114,0],[0,.077,.336]);
  }
  cylinder(chair,m.black,0,.232,0,.06,.283,.044);
  cylinder(chair,m.steel,0,.33,0,.041,.108);
  roll(chair,wine,0,.419,0,.596,.167,.584,0,0,null,.29);
  roll(chair,orchid,0,.48,0,.587,.095,.58,0,0,null,.31);
  // Padded cantilever back, swept out into two narrow, continuous armrests.
  box(chair,m.black,0,.514,-.238,.24,.112,.059,.025);
  roll(chair,wine,0,.852,-.302,.454,.129,.719,1.32,0,null,.33);
  roll(chair,orchid,0,1.22,-.381,.503,.163,.262,1.42,0,seam,.44);
  for(const sign of [-1,1]) {
    const x=sign*.258;
    tube(chair,m.black,.018,[[x,.376,-.09],[x,.499,.113],[x,.644,.14]]);
    tube(chair,orchid,.051,[[x,.665,.192],[x,.681,-.126],[x,.742,-.247],[x,.95,-.338],[x,1.206,-.398]]);
    ball(chair,orchid,x,.665,.192,.05);
    ball(chair,orchid,x,1.206,-.398,.051);
  }
  const journal=item('Sitting · Black console',-.625,0,innerZ(-.625)-.342,pi);
  shadow(journal,0,.005,0,1.22,.81,.84);
  box(journal,m.black,0,.742,0,.819,.052,.448,.023);
  box(journal,m.dark,0,.378,.068,.542,.687,.233,.039);
  box(journal,m.black,0,.034,0,.715,.067,.418,.031);
  const book=group(journal,-.086,.779,-.062,.24);
  box(book,m.shell,0,.025,0,.256,.045,.184,.008);
  for(const y of [0,.052])box(book,mahogany,0,y,0,.268,.012,.194,.006);
  for(const x of [-.084,.075])box(book,m.gold,x,.061,.029,.009,.004,.107);
  box(book,mahogany,-.131,.029,0,.022,.061,.194,.01);

  const orchidPot=group(journal,.177,.769,-.045);
  lathe(orchidPot,m.gold,0,0,0,[[0,0],[.058,0],[.092,.074],[.066,.135],[.045,.129],[0,.122]]);
  foliage(orchidPot,0,.113,0,.482);

  const paisley=texture(512,384,(c,w,h)=>{
    c.fillStyle='#4d435d';c.fillRect(0,0,w,h);
    for(let i=0;i<1200;i++){
      c.save();c.translate(random()*w,random()*h);c.rotate(random()*pi);
      c.fillStyle=['#598384','#a79074','#6e6680','#8b586b','#423754','#7a90a4'][i%6];
      c.beginPath();c.ellipse(0,0,3+random()*11,12+random()*20,0,0,tau);
      c.fill();c.strokeStyle='#392e4370';c.stroke();
      c.beginPath();c.moveTo(0,13);c.quadraticCurveTo(-4,1,0,-13);c.stroke();
      c.restore();
    }
    grain(c,w,h,35,16);
  });
  // Keep the bed and its single planter on the same centreline as the
  // pair of ports, even where the sleeping bays turn with the hull.
  function sleepingBay(bay,second) {
    const bedX=(bay.left+bay.right)/2,yaw=hullYaw(bedX);
    const prefix=second?'Bedroom 2 · ':'Bedroom · ';
    const centerX=d=>bedX+Math.sin(yaw)*d,centerZ=d=>hullZ(bedX)+Math.cos(yaw)*d;
    const bed=fitted(prefix+'Bed',centerX(1.113),centerZ(1.113),yaw,deck.bedWidth/1.627,.89,deck.bedLength/2.352);
    shadow(bed,0,.006,1.057,2.66,3.51,.94,true);
    box(bed,m.dark,0,.125,1.044,1.404,.248,2.094,.119);
    box(bed,canvas,0,.31,1.07,1.616,.244,2.276,.117);
    roll(bed,second?pearl:granite,0,.487,1.058,1.627,.314,2.352,0,0,seam,.203);
    roll(bed,second?stone:granite,0,.764,.014,1.839,.293,.493,1.312,0,seam,.327);
    box(bed,canvas,0,.651,.915,.503,.013,1.32,.006);
    shadow(bed,0,.659,.132,2.19,.82,.76,true);
    const quilt=second?textile(0x32364d):mat(0xffffff,.87,paisley);
    quilt.side=T.DoubleSide;
    function cover(u,t) {
      const angle=Math.max(0,(t-.61)/.39)*pi/2;
      const x=(u-.5)*1.756, end=Math.max(0,Math.abs(x)-.755);
      const fall=angle/(pi/2);
      const height=.681-.135*(1-Math.cos(angle))-.308*fall**3-5.5*end**2;
      const stitches=.006*Math.sin(pi*u*15)**2+.0027*Math.cos(87*u-4*t)+.007*Math.sin(31*u+6*t)+.012*Math.sin(12*u-4*t);
      return [x,height+stitches,1.494+Math.min(t,.61)*1.169+.118*Math.sin(angle)+.013*Math.sin(u*15+t)];
    }
    patch(bed,quilt,150,64,cover);
    const trim=second?m.gold:pearl;
    const piping=(u,material,r)=>tube(bed,material,r,Array.from({length:36},(_,j)=>cover(u,j/35)),false,58);
    for(let i=0;i<=15;i++){
      piping(i/15,second&&i%3===1?trim:seam,i%3===1?.004:.0025);
      if(second&&i%3===1)piping(i/15+.013,trim,.003);
    }
    for(const t of [.004,.61,.995])
      tube(bed,trim,.007,Array.from({length:48},(_,j)=>cover(j/47,t)),false,76);
    if(second) {
      for(let i=0;i<15;i++)for(let j=0;j<9;j++){
        const [x,y,z]=cover((i+.5)/15,(j+.5)/9);
        ball(bed,trim,x,y+.003,z+.003,.006,.005,.008);
      }
    }
    box(bed,canvas,0,.261,-.129,1.664,.505,.21,.082);
    // Cantilevered nightstands with concave edges either side of the mattress.
    for(const sign of [-1,1]){
      const side=group(bed,sign*.781,0,.017);
      side.scale.x=1.23;
      const top=new T.Shape();
      top.moveTo(0,.264);top.lineTo(.592,.264);top.lineTo(.592,-.247);
      top.quadraticCurveTo(.142,-.238,.086,-.591);top.lineTo(0,-.591);top.closePath();
      const shelf=s.extrude(side,stone,top,.091,0,.014);
      shelf.rotation.x=-pi/2;shelf.position.y=.461;
      // Flip both axes on the left to preserve triangle winding after batching.
      if(sign<0){shelf.scale.set(-1,1,-1);shelf.position.y+=.091;}
      const cup=group(side,sign*.307,.568,.046);
      bowl(cup,0,0,0,.138);
      lathe(cup,green[0],0,.027,0,[[0,0],[.049,0],[.046,.021],[.065,.039],
        [.074,.069],[.075,.082],[.069,.083],[.061,.054],[.043,.038],[0,.036]]);
      cylinder(cup,m.gold,0,.106,0,.076,.005);
    }
    const tray=item(prefix+'Headboard garden',centerX(.727),0,centerZ(.727),yaw);
    box(tray,canvas,0,.345,0,2.09,.539,.604,.035);
    box(tray,stone,0,.636,0,2.093,.058,.605,.026);
    cylinder(tray,m.pewter,0,.687,0,.211,.071,.238);
    foliage(tray,0,.721,.052,.968);
  }
  sleepingBay(deck.bays[0],false);
  sleepingBay(deck.bays[3],true);
  const table=fitted('Bedroom · Terminal table',leftEnd+.398,.084,pi/2,.765,.98,.841);
  shadow(table,0,.006,0,1.54,1.066,.78,true);
  box(table,m.black,0,.74,0,1.201,.028,.563,.012);
  box(table,m.dark,0,.363,-.025,.374,.726,.058,.007);
  display(table,-.187,.754,-.01,.936,false);
  // A narrow, open-necked vessel with a thick foot and two polished rings.
  const bottle=group(table,.318,.754,-.026);
  const crystal=mat(0xd4efe9,.12,null,{transparent:true,opacity:.14,side:T.DoubleSide,depthWrite:false});
  lathe(bottle,crystal,0,0,0,[[0,0],[.079,0],[.084,.008],[.085,.019],[.086,.215],
    [.083,.241],[.077,.254],[.052,.278],[.044,.29],[.043,.354],[.048,.359],
    [.048,.366],[.035,.366],[.035,.292],[.044,.277],[.072,.244],[.077,.213],[.077,.019],[0,.019]]);
  for(const [y,r] of [[.018,.084],[.091,.086],[.239,.082],[.363,.044]])
    mesh(bottle,new T.TorusGeometry(r,.003,8,56),m.steel,0,y,0).rotation.x=pi/2;
  shadow(bottle,0,.002,0,.25,.25,.51);
  const art=texture(512,512,(c,w,h)=>{
    gradient(c,w,h,[[0,'#8e97ba'],[.37,'#aeb6cb'],[.58,'#dde1e0'],[.84,'#d59991'],[1,'#ba7275']]);
    for(let i=0;i<170;i++) {
      const t=random();
      c.fillStyle=t<.45?'#f2fbf609':t<.66?'#40537b14':'#f7e8d410';
      c.fillRect(-70+random()*w,137+t*313,27+random()*128,12+t*18);
    }
    const sun=c.createRadialGradient(325,152,18,325,152,252);
    sun.addColorStop(0,'#e8d7e6a3');sun.addColorStop(1,'#ded1ea00');
    c.fillStyle=sun;c.fillRect(0,0,w,h);grain(c,w,h,24,5);
  });
  const painting=item('Bedroom · Painting',leftEnd+.166,1.555,.084,pi/2);
  box(painting,m.dark,0,0,0,.818,.816,.048,.014);
  plane(painting,mat(0xffffff,.87,art),0,0,.025,.812,.811);
  const artShade=shadow(painting,0,-.042,-.058,1.41,1.45,.59,true);artShade.rotation.x=0;

  const midArt=item('Sitting · Painting',-.625,1.598,innerZ(-.625)-.133,pi);
  box(midArt,m.dark,0,0,0,.634,.756,.043,.012);
  plane(midArt,mat(0xffd0bb,.78,art),0,0,.024,.622,.745);
  plane(midArt,basic(0x763073,art,{transparent:true,opacity:.27}),0,0,.025,.606,.73).rotation.z=pi;
  const closet=item('Bedroom · Wardrobe contents',leftEnd-.02,0,deck.closetZ,pi/2);
  // Two folded knits. The turned edge joins the upper and lower layers
  // at one side, leaving the folded sleeve visible between them.
  for(const side of [-1,1]){
    const knit=group(closet,side*.18,1.897,-.237,side*.049);
    const cloth=side<0?granite:orchid;
    box(knit,cloth,0,.017,0,.322,.034,.368,.015);
    box(knit,cloth,side*.032,.046,-.014,.223,.029,.35,.012);
    box(knit,cloth,side*.003,.078,.005,.312,.039,.363,.018);
    cylinder(knit,cloth,side*.134,.048,0,.036,.347).rotation.x=pi/2;
    tube(knit,cloth,.004,[[-.145,.074,.183],[0,.071,.189],[.145,.075,.183]]);
  }
  const outfits=[0x3f4255,0xb3ab9e,0x8b4756,0x513445,0x95a9b8,0x475678,0x394049,0x86647a,0x605772];
  for(const [i,color] of outfits.entries()){
    const x=(i-(outfits.length-1)/2)*.081;
    const cloth=textile(color);cloth.side=T.DoubleSide;
    const hanger=group(closet,x,1.716,-.308,-1.455+.028*Math.sin(i*2));
    tube(hanger,m.steel,.006,[[0,-.059,0],[.042,.016,0],[-.019,.064,0],[-.047,.009,0]]);
    tube(hanger,m.dark,.014,[[-.231,-.156,0],[0,-.06,0],[.231,-.156,0]]);
    const length=.75+.31*random();
    const drape=(u,v)=>{
      const a=tau*u,r=Math.min(1,.34+5.6*v);
      const fold=.004*Math.sin(9*a+v+i)+.003*Math.cos(17*a-2*v);
      return [Math.cos(a)*r*(.225+fold),-.062-length*v-.017*Math.abs(Math.cos(a))-.012*v*Math.sin(a*4),
        Math.sin(a)*(.022+fold)*r];
    };
    patch(hanger,cloth,54,24,drape);
    tube(hanger,cloth,.003,Array.from({length:44},(_,j)=>drape(j/44,.992)),true,64);
    for(const sign of [-1,1]){
      const sleeve=(u,v)=>{
        const a=tau*u,r=Math.min(1,8*v)*(1-.34*v);
        return [sign*(.206+.037*v+.046*r*Math.cos(a)),-.128-.639*v+.006*Math.sin(a),
          .026*r*Math.sin(a)+.003*Math.sin(8*v+i)];
      };
      patch(hanger,cloth,28,28,sleeve);
      for(const v of [.947,1])tube(hanger,cloth,.003,Array.from({length:24},(_,j)=>sleeve(j/24,v)),true,28);
    }
  }
  // Both grilles sit on the bevel, facing the opposite side of their bed.
  function grille(name,[a,start],[b,end]){
    const x=(a+b)/2, yaw=pi-Math.atan2(end-start,b-a);
    const vent=item(name,x+.119*Math.sin(yaw),1.322,innerZ(x)+.119*Math.cos(yaw),yaw);
    const r=.304,straight=.486;
    s.extrude(vent,m.seal,s.rounded(0,0,2*r,2*(straight+r),r-.0001),.012,-.01);
    s.frameTrim(vent,2*r,2*(straight+r),true);
    // The highlight is strongest under the curved top of the recessed grille.
    const slats=[0x978069,0xb69975,0xc8b18d,0xe8d1a0].map(c=>mat(c,.39,null,{metalness:.38}));
    for(let i=-31;i<=31;i++){
      const y=i*.025,d=Math.max(0,Math.abs(y)-straight);
      const length=2*Math.sqrt(r*r-d*d);
      const face=slats[Number(y>.09)+Number(y>.42)+Number(y>.615)];
      box(vent,face,0,y,.016,length,.014,.026).rotation.x=-.45;
      rod(vent,m.bronze,.0022,[-length/2,y+.012,.023],[length/2,y+.012,.023]);
    }
  }
  grille('Bedroom · Louvered panel',...inboardProfile(deck.bays[0]).slice(-2));
  grille('Bedroom 2 · Louvered panel',...inboardProfile(deck.bays[3]).slice(0,2));
  const lounge=fitted('Bedroom · Recliner',-3.105,innerZ(leftEnd)-.82,pi-.803,.848,.868,.823);
  shadow(lounge,0,.006,.18,1.616,2.08,.84,true);
  box(lounge,mahogany,0,.172,.107,.71,.32,1.126,.12);
  const suede=textile(0xaa8996);
  roll(lounge,suede,0,.385,.11,.835,.235,.849,-.125,0,seam,.32);
  roll(lounge,suede,0,.346,.713,.826,.189,.475,.363,0,seam,.32);
  const back=group(lounge,0,.736,-.414);
  back.rotation.x=-.394;
  // A single curved cushion with three drawn-in seams and button tufts.
  box(back,wine,0,0,-.044,.854,1.04,.192,.095);
  const upholstery=suede.clone();upholstery.side=T.DoubleSide;
  patch(back,upholstery,100,120,(u,v)=>{
    const x=(u-.5)*.84,y=(v-.5)*1.026;
    const side=2*Math.abs(u-.5),end=2*Math.abs(v-.5);
    let z=.146-.089*side**6-.084*end**8;
    for(const seam of [-.243,0,.243]){
      const dy=y-seam,dx=Math.abs(x)-.204;
      const r=Math.hypot(dx,dy);
      z-=.021*Math.exp(-2000*dy*dy)+.053*Math.exp(-460*r*r);
      z+=.006*Math.sin(6*Math.atan2(dy,dx)+14*r)*Math.exp(-136*r*r);
    }
    return [x*(1-.056*end**9),y,z];
  });
  for(const sign of [-1,1])for(const y of [-.243,0,.243])ball(back,suede,sign*.204,y,.073,.017,.017,.011);
  const wallArt=item('Bedroom · Wall sculpture',-3.11,1.606,innerZ(leftEnd)-.139,pi);
  box(wallArt,m.pewter,0,0,0,.926,.342,.051,.021);
  plane(wallArt,mat(0x8091b1,.32,art),0,0,.028,.903,.317);
  for(const sign of [-1,1])box(wallArt,m.steel,.112*sign,.02,.054,.07,.226,.041,.01).rotation.z=-.39;
  const pedestal=item('Bedroom · Flower pedestal',-2.43,0,innerZ(leftEnd)-.49);
  shadow(pedestal,0,.008,0,.939,.978,.85);
  lathe(pedestal,m.black,0,0,0,[[0,0],[.229,0],[.196,.053],[.148,.639],[.163,.806],[.115,.916],[.088,.946],[0,.94]]);
  for(let i=0;i<9;i++){
    const a=tau*i/9;
    rod(pedestal,m.pewter,.006,[.19*Math.sin(a),.033,.19*Math.cos(a)],[.146*Math.sin(a+.574),.713,.146*Math.cos(a+.574)]);
  }
  foliage(pedestal,0,.904,0,.979);
  const loungeDesk=fitted('Bedroom 2 · Reading table',bathStart-.727,innerZ(bathStart)-.506,pi+.264,.845,.972,.864);
  shadow(loungeDesk,0,.008,0,1.619,1.019,.78,true);
  box(loungeDesk,mahogany,0,.356,0,.89,.648,.521,.147);
  box(loungeDesk,m.dark,0,.685,0,1.068,.077,.624,.037);
  const reading=group(loungeDesk,.084,.731,.028,.16);
  for(const sign of [-1,1]){
    const page=group(reading,sign*.091,.044,0);
    page.rotation.z=sign*.19;
    box(page,wine,0,-.025,0,.194,.023,.281,.011);
    box(page,m.shell,0,0,0,.182,.038,.265,.01);
    for(let i=0;i<11;i++)box(page,m.ash,0,.02,-.084+i*.016,.142,.002,.002);
  }
  for(let i=0;i<4;i++)box(loungeDesk,[wine,m.plum,m.gold,m.ash][i],.322+.037*i,.854,-.068,.03,.251,.175,.004);
  cylinder(loungeDesk,m.steel,-.292,.79,-.084,.081,.122,.11);
  foliage(loungeDesk,-.292,.842,-.084,.477);
  const readingLamp=item('Bedroom 2 · Wall light',bathStart-.935,1.938,innerZ(bathStart)-.132,pi);
  cylinder(readingLamp,stone,0,0,.028,.244,.163,.101);
  cylinder(readingLamp,m.lamp,0,-.079,.031,.216,.009);
  glow(readingLamp,0,-.299,.016,1.496,1.34,.461,0xffbd72);
  const tree2=item('Bedroom 2 · Tall plant',bathStart-1.733,0,innerZ(bathStart)-.896);
  foliage(tree2,0,0,0,.947,'tree');
  const bathPlant=item('Bathroom · Planter',bathStart+.496,0,innerZ(bathStart)-.446);
  foliage(bathPlant,0,0,0,.748,'tree');
  for(const {root} of s.items.values()){
    batch(root);
    root.traverse(o=>{
      if(o.material?.isMeshStandardMaterial&&!o.material.transparent)o.castShadow=true;
    });
  }
  // Let the vase ride with the table while retaining an independent selection.
  livingTable.attach(flowersRoot);
  s.items.get(flowersRoot.name).home.copy(flowersRoot.position);
}
