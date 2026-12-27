import { readyDoor, leafInset, viewerWidth, viewerDepth, bridgeOrigin, bridgeYaw, rampStart, railStart, rail, aftRise, aftDepth, aftJoints, aftSection, aftJamb, ramp, wellFloor, wellWidth, deckEdge, bulwark, displaySeamOffset, forwardPort, readyLobby, escapeLobby, liftLobby, conferenceLobby, aftPort, aftStarboard } from './bridge-plan.mjs';
import { buildStations } from './stations.mjs';
import { bridgeDisplays, deckLabel } from './displays.mjs';
import { bridgeVault, viewerCrown } from './vault.mjs';

export function makeBridge(s,walnut){
  const {T,pi,tau,scene,group,mesh,texture,gradient,grain,random,mat,basic,textile,plane,box,
    rounded,extrude,patch,batch}=s;
  const root=group(scene,...bridgeOrigin,bridgeYaw),shell=group(root),ceiling=group(root);
  const panels=bridgeDisplays(s);
  const light=basic(0xd7fbff),luminous=basic(0xfff8df,null,{side:T.DoubleSide});
  const wingLamp=basic(0xffffff,texture(128,4,(c,w,h)=>{
    gradient(c,w,h,[[0,'#fff'],[.78,'#fff'],[.92,'#f8fcff'],[1,'#adc9d8']],true);
  }));
  wingLamp.color=light.color;
  const seal=mat(0x151020,.24),steel=mat(0xbeaa8b,.32,null,{metalness:.48});
  const umber=mat(0x553429,.47),casework=mat(0xd8b483,.53);
  const leather=textile(0xf4ca8d),welt=textile(0xd1a069);
  const warm=texture(384,384,(c,w,h)=>{
    gradient(c,w,h,[[0,'#d8cdc2'],[.04,'#fffaf4'],[.65,'#faf1e8'],[1,'#dfcabc']]);
    grain(c,w,h,19,5);
  });
  const porcelain=mat(0xe2ceb5,.72,warm);
  const hull=mat(0xd6b17a,.64,null,{side:T.DoubleSide}),edge=mat(0xb08a5b,.49);
  const riser=textile(0x79152d);
  riser.side=walnut.side=T.DoubleSide;
  buildStations(s,shell,{casework,umber,walnut,leather,welt,porcelain,light,wingLamp,luminous,seal,steel,riser,hull},panels);

  const reverse=points=>points.slice().reverse();
  const carpet=texture(1536,1536,(c,w,h)=>{
    c.save();c.scale(w/12,h/12);c.translate(6,0);
    // The grey runner follows the landings into both aft lobbies. Stroke
    // half the border under the walls to keep its visible width constant,
    // including the tight turns round the two keypad posts.
    c.fillStyle='#b44c40';c.fillRect(-6,0,12,12);
    const border=[[-2.77,-.4],[2.77,-.4],...bulwark.slice(0,-1),...aftStarboard,
      ...reverse(aftJoints).map(i=>aftSection(i,aftDepth)),...liftLobby.outline,
      ...reverse(bulwark.slice(0,-1)).map(([x,z])=>[-x,z])];
    c.beginPath();
    for(const [x,z] of border)c.lineTo(x,z);
    c.closePath();c.fillStyle='#747574';c.fill();
    c.strokeStyle='#b44c40';c.lineWidth=.678;c.lineJoin='round';c.stroke();
    const rx=rail.width+.288,rz=rail.length+.284;
    const frontZ=rail.centre+rz*Math.cos(rail.sweep),inset=.25;
    c.beginPath();c.ellipse(0,rail.centre,rx,rz,0,Math.PI/2-rail.sweep,Math.PI/2+rail.sweep);
    c.quadraticCurveTo(0,frontZ+2*inset,rx*Math.sin(rail.sweep),frontZ);
    c.closePath();c.fillStyle='#b55645';c.fill();
    c.restore();grain(c,w,h,55,13);
  });
  const floor=mat(0xfff9f6,.99,carpet,{side:T.DoubleSide});
  function slab(points,y,material,parent=shell){
    const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)));
    const geo=new T.ShapeGeometry(shape);
    geo.rotateX(-pi/2);
    return mesh(parent,geo,material,0,y,0);
  }
  function carpetUV(surface){
    const {uv,position:p}=surface.geometry.attributes;
    for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/12+.5,1-p.getZ(i)/12);
  }
  carpetUV(slab([...readyLobby.outline,[-2.79,-.16],[2.79,-.16],...escapeLobby.outline],0,floor));
  const rearOutline=[...aftPort,[-2.72,10.85],...aftJoints.slice(1,-1).map(i=>aftSection(i,-.042)),
    [2.72,10.85],...reverse(aftStarboard)];
  // The lip of the curved well, carpet seam and ramp follow the same arc.
  const cut=rail.centre+rail.length;
  const split=Math.acos((bulwark.at(-1)[1]-rail.centre)/rail.length);
  const abeam=a=>rail.centre+rail.length*Math.cos(a);
  function strip(side,steps,sample,outer){
    // Sample across the slope too. At the forward end the outer edge
    // has started rising while the inner edge is still level with helm.
    carpetUV(patch(shell,floor,side?32:2,steps,(u,v)=>{
      const z=sample(v),well=z>=cut?0:wellWidth(Math.max(z,railStart));
      const x=side?side*(well+(outer(z)-well)*u):well*(2*u-1);
      return [x,side?ramp(z,x):wellFloor(z),z];
    }));
  }
  for(const j of [-1,0,1]){
    strip(j,42,t=>rampStart+t*(railStart-rampStart),deckEdge);
    strip(j,112,t=>abeam(rail.sweep-t*(rail.sweep-split)),deckEdge);
  }
  // Finish the cutout in the forward edge of the raised aft carpet.
  const lip=Array.from({length:33},(_,i)=>{
    const a=(1-i/16)*split;
    return [rail.width*Math.sin(a),abeam(a)];
  });
  carpetUV(slab([...rearOutline,...lip],aftRise,floor));
  strip(0,16,t=>abeam(split*(1-t)));
  const stars=texture(1536,768,(c,w,h)=>{
    gradient(c,w,h,[[0,'#050413'],[.63,'#08081a'],[1,'#121024']]);
    function bloom(x,y,r,k){
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,'#ffffff');g.addColorStop(.1,'#d9efff');g.addColorStop(.27,'#82bcff91');
      g.addColorStop(1,'#558aff00');c.fillStyle=g;c.globalAlpha=k;c.fillRect(x-r,y-r,2*r,2*r);
    }
    for(let i=0;i<3330;i++){
      const x=w*random(),y=h*random(),r=.42+random()**5*1.27;
      c.fillStyle=['#a9c6ff','#ffeddb','#fff','#cfbffd'][i%4];c.globalAlpha=.4+.6*random();
      c.beginPath();c.arc(x,y,r,0,tau);c.fill();
      if(i%123===0)bloom(x,y,8,.53);
    }
    const x=w*.646,y=h*.587;
    bloom(x,y,91,.56);bloom(x,y,38,1);
    c.fillStyle='#faffff';c.fillRect(x-1,y-27,2,54);c.fillRect(x-27,y-1,54,2);
  });
  const space=basic(0xffffff,stars);
  // The glass and the controls share a shallow horizontal bow. The two
  // radii at each end open into a continuous flared, rounded reveal.
  const viewer=group(shell);
  const inner=mat(0xc1a879,.69,null,{side:T.DoubleSide});
  const outline=[];
  const corners=rounded(0,1.6,viewerWidth,2.12,.251).getPoints(18);
  for(let i=0;i<corners.length-1;i++){
    const a=corners[i],b=corners[i+1],steps=Math.max(1,Math.ceil(a.distanceTo(b)*23));
    for(let k=0;k<steps;k++)outline.push([a.x+(b.x-a.x)*k/steps,a.y+(b.y-a.y)*k/steps]);
  }
  const flare=.078;
  function reveal(x,y,f){
    const a=2*x/viewerWidth;
    const top=(.163-.277*a*a)*Math.max(0,y-1.6);
    const spread=flare*f*(.4+.6*f*f);
    return [x*(1+spread),y+top+(y-1.6)*(y>1.6?.187:.508)*f,
      viewerDepth(x)+.014+(.839-.28*a*a+.138*Math.max(0,y-1.6)*(1-.676*a*a))*f];
  }
  function border(u,f){return reveal(...outline[Math.round(u*outline.length)%outline.length],f)}
  // Ease out of the glass, then roll the cheeks into the surround.
  patch(viewer,seal,outline.length,1,(u,v)=>border(u,.018*v));
  patch(viewer,inner,outline.length,28,(u,v)=>border(u,.018+.982*v)).name='Viewer reveal';
  patch(ceiling,inner,outline.length,9,(u,t)=>{
    const [x,y,z]=border(u,1);
    const tx=2*x/(viewerWidth*(1+flare)),ty=(y-1.5)/1.5;
    const scale=1/Math.max(Math.abs(tx),Math.abs(ty));
    const endX=tx*scale*Math.abs(forwardPort[0][0]);
    const top=viewerCrown(endX)+.015;
    const endY=1.5+ty*scale*(ty>0?top-1.5:1.516);
    return [x+(endX-x)*t,y+(endY-y)*t,z+(.916-z)*t*t+.105*t*(1-t)];
  });
  patch(viewer,space,72,18,(u,v)=>{
    const x=(u-.5)*4.56;
    return [x,.472+2.412*v,viewerDepth(x)];
  });
  box(viewer,seal,0,1.61,-.126,5.76,3.447,.19);

  // The four control panes and the routed seam around the access panel
  // follow the apron in both axes, including its short return at the floor.
  function apron(material,x0,x1,f0,f1,offset){
    patch(viewer,material,32,8,(u,v)=>{
      const [x,y,z]=reveal(x0+(x1-x0)*u,.54,f1+(f0-f1)*v);
      return [x,y+offset,z+offset];
    });
  }
  for(const f of [.188,.969])apron(edge,-1.892,1.892,f,f+.009,.002);
  for(const x of [-1.892,1.892])apron(edge,x-.004,x+.004,.19,.976,.002);
  for(const [i,x,w] of [[0,-1.242,.893],[1,-.063,.971],[2,.798,.211],[3,1.338,.756]]){
    apron(umber,x-w/2-.015,x+w/2+.015,.32,.772,.003);
    apron(seal,x-w/2-.008,x+w/2+.008,.326,.766,.006);
    apron(panels.apron[i],x-w/2,x+w/2,.339,.753,.009);
  }
  // Draw the two tall equipment panels alongside the rows of storage bins.
  const schematic=panels.artwork(320,765,({c,rect,oval,type})=>{
    rect(14,116,292,326,'#303347',26);rect(18,121,284,316,'#0c0b19',25);
    for(const sign of [-1,1]){
      rect(43,261+sign*104,169,28,'#ffbd42',12);
      rect(83,277+sign*49,25,67,'#ffbc43');
    }
    oval(137,279,95,31,'#ffa933',true);oval(205,279,74,98,'#ffbc3b',true);
    c.lineWidth=3;oval(205,279,71,94,'#fff3ac');oval(176,276,17,12,'#fff4c5');
    type('01     DECK SYSTEMS',39,416,17);
    for(let i=0;i<78;i++)rect(37+19*(i%13),526+Math.floor(i/13)*8,16,5,i%3?'#cec1a1':'#8568a6');
    rect(36,622,245,83,'#050512',12);rect(74,683,166,6,'#e5b373');
  });
  const plaque=panels.artwork(320,765,({type,rect})=>{
    rect(34,154,252,229,'#865635',12);rect(42,163,236,211,'#c89757',8);
    rect(48,170,224,196,'#64402d');rect(52,174,216,188,'#bf905d');
    type('U.S.S. ENTERPRISE',69,239,19,'#302032');
    type('NCC · 1701 · D',95,265,17,'#302032');
    for(let i=0;i<10;i++)rect(75,289+i*5,179,2,'#775239');
    for(let i=0;i<75;i++)rect(42+20*(i%12),526+Math.floor(i/12)*8,17,5,i%4?'#e5d6b9':'#83719d');
    rect(36,622,245,83,'#050512',12);rect(74,683,166,6,'#e5b373');
  });
  // Each run is defined by its two finished corners. Local +Z points into
  // the room. Turning the wall also turns its jambs, badges and door leaves.
  function span(parent,[x,z],[u,v],height=0){
    return [group(parent,(x+u)/2,height,(z+v)/2,-Math.atan2(v-z,u-x)),Math.hypot(x-u,z-v)];
  }
  const keypadLight=basic(0xffca76);
  // The blue-white strip carries across the doorway lintels and lockers.
  const wash=basic(0xffffff,texture(8,96,(c,w,h)=>{
    gradient(c,w,h,[[0,'#eafaff'],[.1,'#c9ebff'],[.34,'#a0d9ff83'],[1,'#90ccfd00']]);
  }),{transparent:true,depthWrite:false});
  wash.map.wrapT=T.ClampToEdgeWrapping;
  // Trace the room-facing edge of each light or door header in bridge
  // coordinates. These are the bottom edges of a single curved soffit.
  function cove(g,w,bow=0,raised=false){
    const depth=u=>.052+bow*(1-(2*u-1)**2);
    if(!raised){
      patch(g,wash,20,2,(u,v)=>[(u-.5)*w,2.343+.156*v,depth(u)]);
      patch(g,light,20,2,(u,v)=>[(u-.5)*w,2.486+.014*v,depth(u)+.001]);
      patch(g,edge,20,1,(u,v)=>[(u-.5)*w,2.5,depth(u)-.07+.098*v]);
    }
    g.updateMatrix();
    return Array.from({length:21},(_,i)=>{
      const u=i/20;
      return new T.Vector3((u-.5)*w,raised?2.264:2.5,depth(u)+(raised?.101:.027))
        .applyMatrix4(g.matrix).toArray();
    });
  }
  const portWall=[],starboardWall=[];
  const lockerHeight=1.491;
  const seam=mat(0x452d24,.82);
  const displayTop=.93,displayHeight=displayTop+lockerHeight/2,displayY=displayTop-displayHeight/2;
  for(const sign of [-1,1]){
    for(let i=0;i<bulwark.length-1;i++){
      const ends=bulwark.slice(i,i+2).map(([x,z])=>[sign*x,z]);
      const [g,w]=span(shell,...(sign<0?ends.reverse():ends));
      // The last return shares its backing with the Head vestibule.
      // Stop inside the post so the locker cannot pierce the curved lining.
      const depth=sign>0&&i===bulwark.length-2?.106:.231;
      box(g,hull,0,1.482,-.0035-depth/2,w+.012,3.205,depth);
      const bank=group(g,0,1.391,0);
      if(!i){
        box(bank,seal,0,displayY,.013,.69,displayHeight,.075,.035);
        plane(bank,sign<0?schematic:plaque,0,displayY,.052,.656,displayHeight-.061);
        // Narrow joints flank the ship graphic and plaque, from the
        // local slope of the carpet to the underside of the light strip.
        for(const x of [-displaySeamOffset,displaySeamOffset]){
          const z=g.position.z-x*Math.sin(g.rotation.y);
          const bottom=ramp(z),top=2.486;
          box(g,seam,x,(top+bottom)/2,0,.014,top-bottom,.009,.002).name='Sidewall seam';
        }
      }else if(i<4){
        const width=w-.042;
        box(bank,casework,0,0,.006,w-.006,1.556,.066,.026);
        box(bank,seal,0,0,.039,width,lockerHeight,.035,.017);
        for(let k=0;k<5;k++){
          const row=group(bank,0,(k-2)*.281+(k<3?-.043:.043),.061);
          box(row,porcelain,0,0,0,width-.018,.276,.053,.023);
          box(row,seal,width/2-.21,.026,.028,.26,.087,.013,.006);
          if(k!==1)box(row,keypadLight,width/2-.136,.026,.035,.045,.023,.003);
        }
      }
      // The light finishes inside the rounded post. Stop its ceiling
      // edge short of the higher, inward-projecting door header.
      const run=cove(g,w).filter(([,,z])=>z<bulwark.at(-1)[1]-.27);
      if(sign>0)starboardWall.push(...run);
      else portWall.unshift(...run);
    }
  }
  const doorSkin=mat(0xbba58a,.66),sill=textile(0xac5550);
  const lining=mat(0xb59770,.71),groove=mat(0x765436,.61);
  // Sweep the rolled edges of each upholstered course around the returns.
  // The door cutouts have straight ends, so the trim stays on the door plane.
  function padded(parent,points,top,header){
    const n=points.length-1;
    const normals=points.map(([x,z],i)=>{
      const [a,b]=points[Math.max(0,i-1)],[c,d]=points[Math.min(n,i+1)];
      const width=Math.hypot(c-a,d-b);
      return [(b-d)/width,(c-a)/width];
    });
    function band(material,y,profile){
      patch(parent,material,n,profile.length-1,(u,v)=>{
        const i=Math.round(u*n),[x,z]=points[i],[nx,nz]=normals[i];
        const [h,depth]=profile[Math.round(v*(profile.length-1))];
        return [x+nx*depth,y+h,z+nz*depth];
      });
    }
    function cushion(y,h){
      band(porcelain,y,[[.002,-.086],[.002,-.004],[.006,.006],[.017,.012],
        [h-.017,.012],[h-.006,.006],[h-.002,-.004],[h-.002,-.086]]);
    }
    const h=readyDoor.height;
    if(header){
      cushion(h,top-h);
      band(edge,top,[[-.044,-.018],[-.044,.021],[-.038,.035],[0,.035]]);
    }else{
      band(lining,0,[[0,-.067],[h,-.067]]);
      band(edge,0,[[-.008,.002],[.096,.002]]);
      for(let i=0;i<5;i++)cushion(.096+i*(h-.096)/5,(h-.096)/5);
    }
  }

  const liftLeaves=[];
  function doorway(door,label,lift){
    const {width,height:h}=readyDoor;
    const a=width/2;
    const shared=label==='READY ROOM';
    if(lift){
      door.name='Aft lift doorway';
      // Finish the cabin side as well as the lobby side of the opening.
      box(door,sill,0,-.028,-1,2.4,.052,1.91);
      box(door,lining,0,2.29,-1,2.4,.11,1.96);
      box(door,luminous,0,2.226,-.88,1.35,.024,1.32,.01);
      box(door,lining,0,1.11,-1.89,2.42,2.3,.1);
      // Join the cabin ceiling and jambs to the bridge surround, leaving
      // a pocket just behind the trim for each moving panel.
      box(door,lining,0,h+.076,-.195,2.41,.152,.3);
      for(const sign of [-1,1]){
        box(door,lining,sign*(a+.36),h/2,-.291,.724,h+.014,.104);
        box(door,lining,sign*(a+.12),h/2,-.104,.234,h+.012,.094);
        box(door,hull,sign*1.17,1.13,-1.08,.12,2.32,1.7);
        box(door,luminous,sign*.58,1.12,-.35,.038,1.96,.018);
      }
    }
    for(const sign of [-1,1]){
      if(!shared){
        const leaf=lift?group(door):door;
        box(leaf,doorSkin,sign*width/4,h/2,-leafInset-.034,width/2-.003,h,.058,.01);
        // Recessed opaque edges bridge the bevels at the centre seam,
        // sill and jambs. They slide away with their respective leaves.
        box(leaf,groove,sign*(a/2+.008),h/2,-leafInset-.034,a+.024,h+.02,.032+sign*.002);
        box(leaf,groove,sign*.012,h/2,-leafInset-.004,.017,h,.004);
        deckLabel(s,leaf,sign,label,0,1.608,-leafInset);
        if(lift){
          deckLabel(s,leaf,-sign,'BRIDGE',0,1.608,-leafInset-.069,true);
          leaf.traverse(o=>o.userData.keep=true);
          liftLeaves.push({leaf,sign});
        }
      }
    }
    if(!shared)box(door,sill,0,-.014,-.103,width,.028,.205);
    const p=new T.Shape(),r=.089;
    p.moveTo(-a,0);p.lineTo(-a,h-r);p.quadraticCurveTo(-a,h,-a+r,h);
    p.lineTo(a-r,h);p.quadraticCurveTo(a,h,a,h-r);p.lineTo(a,0);
    p.lineTo(a+.017,0);p.lineTo(a+.017,h+.017);
    p.lineTo(-a-.017,h+.017);p.lineTo(-a-.017,0);p.closePath();
    extrude(door,lining,p,.185,-.168,.004);
  }
  function keypad(g,x,top){
    box(g,seal,x,top/2,.022,.203,top,.052,.016);
    plane(g,panels.key,x,1.045,.051,.185,.951);
  }

  // Sweep the reveal across both jambs and over the crown. Each layer
  // follows the same bowed face, so the upper lip can taper into the
  // sides without intersecting a second extrusion.
  function portal(a,b,base,bow){
    const [g,w]=span(ceiling,a,b,base);
    const h=base?2.113:2.28,r=base?.251:.278,half=w/2-.092;
    // Side offset, crown offset, return depth, projection at the crown.
    const profile=[[-.004,0,-.165,0],[-.004,0,-.024,0],
      [-.002,.003,-.009,0],[.004,.012,.001,0],[.017,.024,.006,0],
      ...(base?[[.036,.107,.008,0],[.037,.125,.011,.007],
        [.04,.141,.013,.026],[.043,.148,.013,.11],
        [.049,.155,.014,.126],[.057,.168,.016,.137]]:[]),
      [.092,base?.23:.283,.018,base?.133:0]];
    function contour(i,layer){
      const [side,rise,z,lip]=profile[layer];
      const outside=layer===profile.length-1;
      const radius=outside?.003:r+side;
      const end=half+side,top=h+rise;
      const k=Math.min(i,128-i),sign=i<64?-1:1;
      let x,y;
      if(k<=24){
        x=end;y=-.032+(top-radius+.032)*k/24;
      }else if(k<=44){
        const a=(k-24)*pi/40;
        x=end-radius+radius*Math.cos(a);y=top-radius+radius*Math.sin(a);
      }else{
        x=(end-radius)*(64-k)/20;y=top;
      }
      const f=Math.min(1,Math.max(0,(y-h+.63)/.63)),curve=1-(2*x/w)**2;
      return [sign*x,y+curve*f*(base?.04:.025),z+lip*f*f+curve*bow];
    }
    patch(g,hull,128,profile.length-1,(u,v)=>contour(Math.round(u*128),Math.round(v*(profile.length-1))));
    patch(g,hull,128,1,(u,v)=>{
      const [x,y,z]=contour(Math.round(u*128),profile.length-1);
      return [x,y,z-v*(z+.165-bow*(1-(2*x/w)**2))];
    });
    // Close the back of the recess for views from inside the lobby.
    patch(g,hull,128,1,(u,v)=>{
      const [x,y]=contour(Math.round(u*128),v?profile.length-1:0);
      return [x,y,-.165+bow*(1-(2*x/w)**2)];
    });
    return cove(g,w,bow,!!base);
  }
  // Lay out the small light boxes in the direction of the principal door.
  // Clip the dividers at the polygon edges so even the oblique end panels
  // terminate at the brass rim. The largest bay serves two doorways.
  function lobbyLights(wall,y,axisIndex,across,deep,bow){
    const [x,z]=wall.at(-1),[u,v]=wall[0],w0=Math.hypot(x-u,z-v);
    const points=wall.slice();
    for(let i=1;i<28;i++){
      const t=i/28,d=bow*4*t*(1-t)/w0;
      points.push([x+(u-x)*t+(v-z)*d,z+(v-z)*t-(u-x)*d]);
    }
    slab(points,y,luminous,ceiling);
    const a=points[axisIndex],b=points[axisIndex+1];
    const [g,w]=span(ceiling,a,b,y-.008);
    const dx=(b[0]-a[0])/w,dz=(b[1]-a[1])/w;
    const outline=points.map(([x,z])=>[(x-a[0])*dx+(z-a[1])*dz-w/2,(z-a[1])*dx-(x-a[0])*dz]);
    for(let i=0;i<points.length;i++){
      const [edgeGroup,length]=span(ceiling,points[i],points[(i+1)%points.length],y-.016);
      box(edgeGroup,umber,0,0,.023,length+.002,.024,.046);
    }
    function grid(axis,count){
      const values=outline.map(p=>p[axis]),low=Math.min(...values),high=Math.max(...values);
      for(let j=1;j<count;j++){
        const t=low+(high-low)*j/count,hits=[];
        for(let i=0;i<outline.length;i++){
          const p=outline[i],q=outline[(i+1)%outline.length];
          if((p[axis]>t)===(q[axis]>t))continue;
          hits.push(p[1-axis]+(q[1-axis]-p[1-axis])*(t-p[axis])/(q[axis]-p[axis]));
        }
        hits.sort((a,b)=>a-b);
        for(let k=0;k+1<hits.length;k+=2){
          const length=hits[k+1]-hits[k],mid=(hits[k]+hits[k+1])/2;
          box(g,umber,axis?mid:t,axis*.002,axis?t:mid,axis?length:.014,.017,axis?.014:length);
        }
      }
    }
    grid(0,across);grid(1,deep);
  }
  function bay({outline,openings},base,bow,across,deep){
    // Keep the light grid under the fixed ceiling as the landing rises.
    const parent=group(shell,0,base),top=base?2.879-base:2.495;
    let start=0;
    for(const {label,index} of openings){
      padded(parent,outline.slice(start,index+1),top,false);
      const [door]=span(parent,outline[index],outline[index+1]);
      doorway(door,label,outline===liftLobby.outline);
      start=index+1;
    }
    padded(parent,outline.slice(start),top,false);
    padded(parent,outline,top,true);
    lobbyLights(outline,base+top-.006,openings.at(-1).index,across,deep,bow);
    return portal(outline[0],outline.at(-1),base,bow);
  }
  const readyBrow=bay(readyLobby,0,-.213,4,3);
  const escapeBrow=bay(escapeLobby,0,-.173,5,1);
  // Each bend in the emergency pod alcove divides the padded courses.
  // Carry the joint through the header, stopping below the ceiling trim.
  for(const i of escapeLobby.corners){
    const [x,z]=escapeLobby.outline[i];
    const [a,b]=escapeLobby.outline[i-1],[c,d]=escapeLobby.outline[i+1];
    const joint=group(shell,x,0,z,Math.atan2(b-d,c-a));
    box(joint,seam,0,1.274,.006,.014,2.356,.017,.003).name='Pod divider';
  }
  const liftBrow=bay(liftLobby,aftRise,-.065,4,1);
  const conferenceBrow=bay(conferenceLobby,aftRise,-.112,5,3);
  const joint=forwardPort[2];
  keypad(group(shell,joint[0]+.162,0,joint[1]+.05,pi-bridgeYaw-pi/4),0,2.55);
  for(const side of [-1,1]){
    const jamb=aftJamb(side);
    const [g]=span(shell,...jamb,aftRise);
    const post=new T.Shape([...jamb,...(side>0?
      [[2.576,10.702],[3.129,10.728]]:[[-3.129,10.728],[-2.576,10.702]])]
      .map(([x,z])=>new T.Vector2(x,-z)));
    const upright=extrude(shell,hull,post,2.738-aftRise,0,.017);
    upright.rotation.x=-pi/2;upright.position.y=aftRise;
    keypad(group(g,0,.109,.018),0,1.928);
    // Return from the low locker cove to the raised lobby in a curve.
    const [endX,endZ]=bulwark.at(-1);
    const haunch=group(shell,side*(endX-.045),0,endZ-.009,pi/2-side*.194);
    const elbow=new T.Shape();
    elbow.moveTo(-.034,0);elbow.lineTo(.19,0);elbow.lineTo(.19,2.26);
    elbow.quadraticCurveTo(.19,2.51,.418,2.51);
    elbow.lineTo(.418,2.739);elbow.lineTo(-.034,2.739);elbow.closePath();
    extrude(haunch,hull,elbow,.089,-.0445,.017).position.x=.022;
    box(shell,hull,side*3.977,1.244,3.68,.139,2.496,.145,.049);
  }
  const aftBrow=reverse(aftJoints).map(i=>{
    const [x,z]=aftSection(i,aftDepth);
    return [x,aftRise+2.264,z-.046];
  });
  // The five lights share a shallow reveal. Roll its two outer corners
  // down onto the pillars, leaving the angled glass visible below them.
  const xEnd=aftBrow[0][0];
  const lightLip=[[.055,-.047],[.015,-.047],[.007,-.046],[.002,-.041],[0,-.033],[0,0],[.001,.007]];
  for(let i=1;i<aftBrow.length;i++){
    const [x,y,z]=aftBrow[i-1],[a,,b]=aftBrow[i];
    patch(ceiling,hull,76,lightLip.length-1,(u,v)=>{
      const [d,h]=lightLip[Math.round(v*(lightLip.length-1))];
      const px=x+u*(a-x),r=.175,t=Math.max(0,Math.abs(px)-xEnd+r);
      const drop=r-Math.sqrt(Math.max(0,r*r-t*t));
      return [px,y+h-drop*Math.max(0,-h/.047),z+(b-z)*u+d];
    });
  }
  // Span the change of projection over both keypad faces. The opposite
  // ends of each return share the door and station contours exactly.
  function transition(a,b,side){
    const [start,end]=side>0?aftJamb(side):reverse(aftJamb(side));
    const dx=end[0]-start[0],dz=end[1]-start[1],f=side*.015/Math.hypot(dx,dz);
    patch(ceiling,hull,14,16,(u,v)=>{
      const p=a.map((x,k)=>x+(b[k]-x)*u),t=v*v*(3-2*v);
      const x=start[0]+dx*u-f*dz,z=start[1]+dz*u+f*dx;
      return [x+(p[0]-x)*t,p[1]-.268*(1-v)+.005,z+(p[2]-z)*t];
    });
  }
  transition(conferenceBrow.at(-1),aftBrow[0],1);
  transition(liftBrow[0],aftBrow.at(-1),-1);
  const brow=[...escapeBrow,...starboardWall,...conferenceBrow,...aftBrow,...liftBrow,...portWall,...readyBrow];
  const diffuser=bridgeVault(s,ceiling,{hull,casework,edge,umber,luminous,stars},brow);
  batch(shell);batch(ceiling);
  return {root,ceiling,slideLift(open){
    for(const {leaf,sign} of liftLeaves)leaf.position.x=sign*open*(readyDoor.width/2+.025);
  },lighting:value=>{
    diffuser.color.setScalar(value);
    luminous.color.set(0xfff8df).multiplyScalar(value);
    wash.opacity=Math.min(1,value);
    light.color.set(0xd7fbff).multiplyScalar(value);
  }};
}
