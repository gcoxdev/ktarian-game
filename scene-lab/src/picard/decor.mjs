import { credenza, statueTableOutline } from './plan.mjs';
// Small practical props and painted surfaces. All artwork is drawn locally.
export function makeDecor(studio){
  const {T,pi,tau,random,texture,gradient,grain,mat,basic,group,mesh,box,ball,
    cylinder,rod,tube,plane,lathe,glow,extrude,rounded,palette:m}=studio;
  const water=basic(0x03080e);
  function sky(painting=false){
    return texture(1024,512,(c,w,h)=>{
      gradient(c,w,h,[[0,'#050810'],[.62,painting?'#111b2b':'#0c1221'],[1,'#050810']]);
      function mist(x,y,r,tint){
        const g=c.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,tint);g.addColorStop(1,'#00000000');
        c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
      }
      if(painting){
        c.globalCompositeOperation='lighter';
        for(let i=0;i<1400;i++){
          const a=random()*pi*2,u=random()**1.4,r=136*u;
          const phase=a*.32+u*4+(i%2?pi:0);
          mist(204+r*Math.cos(phase),388+r*Math.sin(phase)*.89,random()*33+3,'#e45c2b0c');
        }
        for(let i=0;i<1060;i++){
          const u=random(),x=492+315*u+(random()-.5)*u*356;
          mist(x,158+241*u+random()*133,3+random()*53,'#eabf160e');
        }
        for(let i=0;i<310;i++)mist(204+random()*551,random()*236,8+random()*125,'#3669a30c');
        c.globalCompositeOperation='source-over';
      }
      for(let i=0;i<1600;i++){
        const x=random()*w,y=random()*h,r=random()**5*1.2+.28;
        c.fillStyle=['#a5bbef','#fcd8ba','#f5eeff'][i%3];c.globalAlpha=.25+random()*.75;
        c.beginPath();c.arc(x,y,r,0,tau);c.fill();
        if(i%53===0){c.fillRect(x-.4,y-4,1,8);c.fillRect(x-4,y-.4,8,1)}
      }
      c.globalAlpha=1;
      if(!painting)return;
      for(let i=0;i<1600;i++){
        const t=random(),radius=random()**2*172*t;
        const x=505+341*t+radius*(random()*2-1),y=177+261*t+radius*(random()*2-1);
        c.strokeStyle=i%2?'#ffdf7240':'#b47b2f47';
        c.beginPath();c.moveTo(x,y);c.lineTo(x+random()*30,y+random()*21);c.stroke();
      }
      c.save();c.translate(377,156);c.rotate(.108);
      function oval(x,y,w,h,color){
        c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fill();
      }
      const hull=c.createLinearGradient(0,-34,0,95);
      ['#d5ecff','#6489a9','#2e496a','#8aabc2','#ecdb7a'].forEach((v,i)=>hull.addColorStop(i/4,v));
      for(const i of [-1,1]){
        c.save();c.translate(182,i*24+25);
        oval(0,0,112,12,'#45607e');oval(-5,-5,108,9,'#a7c3dc');
        oval(-97,-4,18,7,'#f5b782');oval(11,0,89,3,'#83d8ff');c.restore();
        c.strokeStyle='#b1c8c3';c.lineWidth=13;c.beginPath();c.moveTo(107,69);c.lineTo(206,i*33+25);c.stroke();
      }
      oval(100,69,115,28,hull);oval(65,36,52,39,hull);
      oval(0,6,248,37,'#111b38');oval(0,0,248,34,hull);
      oval(0,-13,131,21,'#81a3be');oval(0,-19,61,17,hull);oval(0,-32,24,7,'#c9d4e6');
      for(let i=0;i<74;i++)oval(241*Math.cos(i*.043),4+30*Math.sin(i*.043),1.65,1.5,'#ffe8b1');
      for(let j=0;j<4;j++){
        c.strokeStyle='#182d455f';c.lineWidth=1.4;c.beginPath();
        c.ellipse(0,-4,211-j*19,27-j*4,0,0,tau);c.stroke();
      }
      for(let j=0;j<45;j++)oval(30+j*3.5,65+10*Math.sin(j*.082),1.1,1.2,'#efedce');
      c.restore();mist(556,216,144,'#fff5478a');mist(607,207,28,'#fffef5');
      for(let j=0;j<22;j++)oval(397+j*6,198+j*.44,2.2,1.4,'#fffece');
      oval(450,202,13,6,'#fbfff9');oval(505,206,5,4,'#f9fff9');
      for(let j=0;j<340;j++){
        const x=120+random()*530,y=25+random()*340;
        c.strokeStyle='#6d9dc02b';c.beginPath();c.moveTo(x,y);c.lineTo(x+6,y+11);c.stroke();
      }
      grain(c,w,h,48,9);
    });
  }
  const lcars=texture(768,476,(c,w,h)=>{
    c.fillStyle='#09091a';c.fillRect(0,0,w,h);
    const colors=['#de9563','#ffc477','#ae85bb','#ed7449','#80c1d4'];
    function rect(x,y,w,h,i,r=3){
      c.fillStyle=colors[i%5];c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
    }
    rect(18,18,410,30,0,15);rect(445,18,145,30,2);rect(600,18,150,30,1,15);
    rect(18,59,90,320,2,20);rect(18,398,90,61,0);
    c.font='bold 24px sans-serif';c.fillStyle='#ffc477';c.fillText('STELLAR CARTOGRAPHY',152,93);
    for(let i=0;i<5;i++){
      c.strokeStyle='#7c91c2';c.beginPath();c.ellipse(328,260,48+34*i,28+19*i,-.25,0,tau);c.stroke();
      rect(321+(i*31)*Math.cos(i*11),250+(i*20)*Math.sin(i*11),14,14,i,7);
    }
    for(let i=0;i<10;i++){
      rect(566,73+i*32,66,26,i+2,10);rect(638,73+i*32,110,26,i+1);
      c.fillStyle='#120e1d';c.font='bold 18px monospace';c.fillText(3814+i*702,688,93+i*32);
    }
    for(let i=0;i<13;i++)rect(123+48*i,420,44,34,i);
  });
  function terminal(parent,x,y,z){
    const root=group(parent,x,y,z,.444);
    const casing=mat(0x10111a,.22);
    const rim=mat(0x86878d,.18,null,{metalness:.74});
    // Fan-shaped base and polished radial divisions around the control pad.
    for(const [material,height,scale] of [[casing,.014,1],[rim,.027,.994],[casing,.036,.986]]){
      const o=cylinder(root,material,0,height,.009,.185,.016);
      o.scale.set(scale,1,.754*scale);
    }
    for(let i=-3;i<=3;i++){
      const a=i*.325;
      rod(root,rim,.003,[.056*Math.sin(a),.045,.009+.038*Math.cos(a)],
        [.173*Math.sin(a),.045,.009+.128*Math.cos(a)]);
    }
    for(let i=-2;i<=2;i++){
      const key=group(root,0,.047,.008,i*.325);
      box(key,casing,0,0,.103,.026,.006,.024,.003);
      box(key,m.steel,0,.003,.108,.014,.001,.004);
    }
    box(root,rim,0,.046,.081,.059,.012,.087,.006);
    box(root,m.black,0,.054,.081,.048,.004,.08,.002);
    const screen=group(root,0,.06,-.037);
    screen.rotation.x=-.218;
    box(screen,casing,0,.113,0,.323,.231,.049,.011);
    box(screen,rim,0,.115,.024,.301,.205,.006,.003);
    plane(screen,basic(0x525267,lcars),0,.116,.028,.296,.198);
    box(screen,casing,-.048,.119,-.026,.192,.206,.022,.007);
    for(let k=0;k<3;k++)box(screen,rim,.109,.084+.057*k,-.026,.083,.002,.004);
    rod(root,rim,.017,[-.142,.056,-.036],[.142,.056,-.036]);
  }
  const lacquer=mat(0x100e15,.19);
  function shelf(parent,{rose,walnut}){
    // Curved credenza fitted to the wall between the desk and window.
    const root=group(parent,credenza.x,0,credenza.z,credenza.yaw);
    function ledge(material,y,depth,d){
      const p=new T.Shape();
      p.moveTo(-.684-d,.165);p.quadraticCurveTo(-.04,.361,.667+d,.129);
      p.lineTo(.668+d,-.057-d);p.quadraticCurveTo(.041,-.261-d,-.696-d,-.135-d);p.closePath();
      const o=extrude(root,material,p,depth,0,.005);
      o.rotation.x=-pi/2;o.position.y=y;
    }
    ledge(m.black,.004,.055,0);ledge(rose,.064,.768,0);ledge(walnut,credenza.top-.062,.057,.026);
    // Dark inlay below the lip.
    ledge(m.groove,.832,.008,.009);
    const display=group(root,0,credenza.top,0);
    const specimen=group(display,-.535,0,.022,.33);
    studio.shadow(specimen,0,.001,0,.278,.235,.83);
    const flecks=texture(256,256,(c,w,h)=>{
      gradient(c,w,h,[[0,'#125143'],[.31,'#45845d'],[.69,'#0a3c35'],[1,'#3e9064']]);
      for(let i=0;i<3200;i++){
        c.fillStyle=i%3?'#0d372d94':'#e3f7bb77';
        c.fillRect(random()*w,random()*h,random()*4,random()*6);
      }
      grain(c,w,h,64);
    });
    const matrix=mat(0xffffff,.54,flecks,{bumpMap:flecks,bumpScale:.0021,flatShading:true});
    const facets=[0x70c58a,0x337a50,0x176444,0x6ca882].map(color=>
      mat(color,.17,null,{metalness:.24,flatShading:true}));
    for(const [x,y,z,r] of [[-.031,.044,0,.065],[.042,.053,.005,.064],[.015,.092,-.016,.052]]){
      const geo=new T.IcosahedronGeometry(r,3),points=geo.attributes.position;
      for(let i=0;i<points.count;i++){
        const px=points.getX(i),py=points.getY(i),pz=points.getZ(i);
        const k=1+.072*Math.sin(157*px+97*py)*Math.cos(271*pz)+.06*Math.cos(79*py);
        points.setXYZ(i,k*px,Math.max(-y,k*py),k*pz);
      }
      geo.computeVertexNormals();
      mesh(specimen,geo,matrix,x,y,z);
    }
    for(let i=0;i<94;i++){
      const a=random()*tau,d=random()**.57,r=.004+random()*.008;
      const crystal=mesh(specimen,new T.DodecahedronGeometry(r),facets[i%4],
        .09*d*Math.cos(a)+.012,.043+.086*Math.sqrt(1-d*d),.063*d*Math.sin(a));
      crystal.scale.y=1.17+random()*1.54;
      crystal.rotation.set(.91*d*Math.sin(a),a,-.84*d*Math.cos(a));
    }

    // A pale round, veined specimen on a small wire tripod.
    const fossil=group(display,.009,0,.017,-.085);
    studio.shadow(fossil,0,.001,0,.251,.16,.76);
    const calcite=texture(384,384,(c,w,h)=>{
      c.fillStyle='#ccd1bd';c.fillRect(0,0,w,h);
      for(let i=0;i<1340;i++){
        let x=random()*w,y=random()*h;
        c.beginPath();c.moveTo(x,y);
        for(let j=0;j<12;j++){
          x+=5*Math.cos(i*.97+j*.35)+random()*5-2.5;
          y+=4*Math.sin(i*.97+j*.35)+random()*5-2.5;
          c.lineTo(x,y);
        }
        c.lineWidth=.6+8*random()**3;
        c.strokeStyle=['#354d4380','#646b54aa','#172e2ae2','#ffffff99'][i%4];c.stroke();
      }
      grain(c,w,h,61);
    });
    const pale=mat(0xe8ffff,.36,calcite,{bumpMap:calcite,bumpScale:.002});
    ball(fossil,pale,0,.116,0,.092,.093,.052).rotation.x=-.22;
    for(const sign of [-1,1]){
      tube(fossil,m.pewter,.003,[[0,.06,-.054],[sign*.048,.049,.005],[sign*.067,.002,.06]]);
      tube(fossil,m.bronze,.003,[[sign*.048,.04,-.007],[sign*.05,.037,.034],[sign*.048,.064,.049]]);
    }
    rod(fossil,m.pewter,.003,[0,.002,-.087],[0,.169,-.052]);

    // The cut agate has a coarse rind and a smoother, banded face.
    const agate=group(display,.419,.029,.026,-.16);
    studio.shadow(agate,0,-.028,0,.483,.162,.82);
    const outline=new T.Shape();
    outline.moveTo(.174,.02);
    for(let i=1;i<=96;i++){
      const a=i*pi/96,k=1+.024*Math.sin(9*a)+.036*random();
      const y=.215*k*Math.sin(a)**.87;
      outline.lineTo(.174*k*Math.cos(a)+.207*y,y+.01+.01*Math.cos(a));
    }
    outline.closePath();
    const rind=mat(0x7c634e,.71,flecks,{bumpMap:flecks,bumpScale:.005});
    extrude(agate,rind,outline,.051,-.029,.002);
    const stone=texture(512,320,(c,w,h)=>{
      const layers=['#372f35','#483744','#706054','#c2a576','#54484e','#504d63','#939192',
        '#52535d','#61687b','#959680','#e2d394','#a59962','#686c67','#414852','#1c2130','#394454'];
      for(let i=0;i<380;i++){
        const radius=1.3-i*.00345;
        if(radius<0)break;
        c.beginPath();
        for(let j=0;j<=128;j++){
          const a=j*pi/128;
          const r=radius*(1+.06*Math.cos(a*8+radius*2)+.023*Math.sin(19*a)+.008*Math.sin(61*a));
          const y=r*Math.sin(a);
          c.lineTo(257+232*r*Math.cos(a)+y*55,310-277*y);
        }
        c.fillStyle=layers[Math.min(15,Math.max(0,Math.floor((1.09-radius)*14)))];
        c.fill();
        c.strokeStyle=i%3?'#3022373a':'#fff5b652';c.stroke();
      }
      grain(c,w,h,29);
    });
    const face=new T.ShapeGeometry(outline);
    const {uv,position:p}=face.attributes;
    for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/.41+.5,p.getY(i)/.255);
    mesh(agate,face,mat(0xffffff,.26,stone),0,.002,.025).scale.set(.956,.96,1);
    for(const j of [-1,1]){
      const x=.112*j;
      tube(agate,m.black,.006,[[x,.012,-.072],[x,-.016,-.055],[x,-.017,.046],[x,.027,.038]]);
      rod(agate,m.black,.006,[x,-.024,-.067],[x,.082,-.035]);
    }
    rod(agate,m.black,.005,[-.112,-.019,0],[.112,-.019,0]);
  }

  // Each section gives its height, centre depth, half width and half
  // thickness. Interpolate the sections and round the corners of each
  // cross-section. The returned surface also locates the welt stitching.
  function contour(g,material,sections,power=.52,bend=0){
    function sample(u,t){
      const f=t*(sections.length-1),i=Math.min(Math.floor(f),sections.length-2),k=f-i;
      const a=sections[Math.max(0,i-1)],b=sections[i],c=sections[i+1],d=sections[Math.min(i+2,sections.length-1)];
      const [y,z,w,h]=b.map((value,j)=>{
        const p=(c[j]-a[j])*.5,q=(d[j]-value)*.5;
        return value+(c[j]-value)*k*k*(3-2*k)+k*(1-k)*((1-k)*p-k*q);
      });
      const curve=n=>Math.sign(n)*Math.pow(Math.abs(n),power);
      const x=w*curve(Math.sin(tau*(u-.5)));
      return [x,y,z+h*curve(Math.cos(tau*(u-.5)))+bend*x*x];
    }
    const o=studio.patch(g,material,64,(sections.length-1)*5,sample);
    const uv=o.geometry.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*4,uv.getY(i)*2);
    return sample;
  }
  function chair(parent,x,z,yaw,{black,oat,piping},captain=false){
    const g=group(parent,x,0,z,yaw);
    const w=captain?.28:.239;
    studio.shadow(g,0,.004,0,1.19,1.08,.9);
    lathe(g,black,0,.004,0,[[0,0],[.237,0],[.24,.011],[.213,.025],[.072,.045],[.045,.092],[.037,.38],[0,.39]]);
    lathe(g,m.pewter,0,.077,0,[[.044,0],[.048,.002],[.048,.011],[.043,.012]]);
    box(g,black,0,.348,0,w*2-.141,.067,.381,.027);
    // The lower shell curls up behind the seat. The visitor seats have a
    // pronounced shoulder where the narrow back joins the wider cushion.
    contour(g,piping,[
      [.345,0,0,0],[.35,0,w*.74,.185],[.371,0,w*.94,.231],
      [.411,0,w,.254],[.448,0,w,.249],[.47,0,w*.91,.222],[.47,0,0,0]
    ],.37);
    contour(g,oat,[
      [.414,.016,0,0],[.426,.016,w*.9,.208],[.454,.016,w*.996,.242],
      [.492,.019,w*.96,.234],[.506,.02,w*.81,.184],[.501,.015,0,0]
    ],.39);
    const h=captain?1.256:1.004;
    const back=contour(g,oat,[
      [.371,-.161,0,0],[.389,-.175,w*.84,.087],[.447,-.18,w,.098],
      [.53,-.177,w,.105],[.591,-.178,w*.96,.104],[.666,-.19,w*(captain?.88:.76),.093],
      [.746,-.216,w*.763,.083],[h-.13,-.258,w*.752,.074],
      [h-.058,-.266,w*.73,.072],[h-.017,-.259,w*.67,.053],[h,-.255,w*.492,.032],[h+.006,-.255,0,0]
    ],.46,.818);
    for(const j of [-1,1]){
      const seam=Array.from({length:25},(_,i)=>back(.5+j*.043,.263+.621*i/24));
      tube(g,piping,.0021,seam);
      if(captain){
        const arm=group(g,j*.254,0,0);
        arm.rotation.x=pi/2;
        const path=contour(arm,oat,[
          [-.217,-.596,0,0],[-.158,-.606,.056,.126],[-.096,-.62,.066,.101],
          [.007,-.624,.065,.076],[.128,-.602,.061,.067],[.2,-.581,.056,.06],
          [.226,-.58,.044,.041],[.237,-.58,0,0]
        ],.69);
        tube(arm,piping,.0021,Array.from({length:24},(_,i)=>path(.5+j*.27,.16+.8*i/23)));
      }
    }
    return g;
  }

  function lounge(g,{black,walnut,fabric,trim}){
    const seam=mat(0xb87958,.93);
    studio.shadow(g,0,.006,.483,2.69,1.273,.89,true);
    box(g,black,0,.142,.412,1.633,.236,.518,.059);
    // The corners of the upholstered deck turn back towards the two cases.
    // Follow that chamfer through both the plinth and the cushion edges.
    const skirt=new T.Shape();
    skirt.moveTo(-.954,-.156);skirt.lineTo(.954,-.156);
    skirt.lineTo(.954,-.643);skirt.lineTo(.731,-.873);
    skirt.lineTo(-.731,-.873);skirt.lineTo(-.954,-.643);skirt.closePath();
    const plinth=extrude(g,black,skirt,.038,0,.021);
    plinth.rotation.x=-pi/2;plinth.position.y=.238;
    box(g,fabric,0,.626,.159,1.814,.724,.167,.048).rotation.x=-.134;
    for(const j of [-1,1]){
      const back=group(g,j*.451,.709,.293);
      back.rotation.x=-.204;
      contour(back,fabric,[[-.288,0,0,0],[-.287,.001,.403,.066],
        [-.264,.009,.444,.084],[0,.009,.45,.096],[.238,.004,.447,.086],
        [.273,0,.433,.07],[.283,0,.408,.051],[.284,0,0,0]],.265);
      // Sweep the seat from the inner seam, banking up into a very low
      // arm at the clipped end. The inflection also locates the welt.
      const seat=group(g,0,0,.517,j*pi/2);
      seat.rotation.order='YXZ';seat.rotation.x=pi/2;
      const pad=contour(seat,fabric,[[.003,-.373,0,0],[.007,-.373,.277,.068],
        [.033,-.373,.341,.083],[.235,-.377,.355,.088],[.602,-.377,.361,.088],
        [.681,-.382,.355,.087],[.737,-.397,.343,.104],[.805,-.414,.302,.119],
        [.924,-.435,.237,.13],[.96,-.439,.213,.101],[.975,-.439,0,0]],.4);
      tube(seat,seam,.0025,Array.from({length:65},(_,i)=>pad(i/64,.7)),false,64);
      const stand=group(g,1.312*j,0,.531);
      studio.shadow(stand,0,.005,.013,1.037,1.156,.91,true);
      // Both cases use a common stack of materials. Only the book case
      // tapers to a point beside the bridge door.
      function cabinet(inset){
        if(j<0){
          const path=new T.Shape(statueTableOutline(inset).map(([x,z])=>
            new T.Vector2(x-stand.position.x,stand.position.z-z)));
          path.closePath();
          return path;
        }
        const path=new T.Shape();
        path.moveTo(-.323+inset,.386-inset);
        path.lineTo(-.149,.386-inset);path.lineTo(.398-inset,.055-inset);
        path.lineTo(.398-inset,-.059);
        path.lineTo(.077-inset,-.399+inset);
        path.bezierCurveTo(-.029,-.528+inset,-.301+inset,-.487+inset,-.311+inset,-.302);
        path.lineTo(-.323+inset,.386-inset);
        return path;
      }
      function layer(material,y,h,inset,bevel){
        const part=extrude(stand,material,cabinet(inset),h,0,bevel);
        part.rotation.x=-pi/2;part.position.y=y;
      }
      layer(black,.012,.115,.005,.006);
      layer(black,.569,.047,.003,.005);
      layer(walnut,.615,.041,0,.005);
      layer(lacquer,.656,.006,.053,.002);
      const glass=cabinet(.019).getPoints(32);
      studio.patch(stand,m.glass,glass.length-1,1,(u,v)=>{
        const {x,y}=glass[Math.round(u*(glass.length-1))];
        return [x,.124+v*.448,-y];
      });
      const posts=j<0?[[-.344,.307],[.194,.308],[.275,-.423],[-.157,-.154]]:
        [[-.299,-.354],[.367,-.026],[.044,.388],[-.291,.286]];
      for(const [x,z] of posts){
        rod(stand,m.bronze,.008,[x,.121,z],[x,.571,z]);
      }
      if(j<0){
        const lining=statueTableOutline(.036,true);
        studio.patch(g,black,lining.length-1,1,(u,v)=>{
          const [x,z]=lining[Math.round(u*(lining.length-1))];
          return [x,.12+v*.455,z];
        });
      }else{
        box(stand,black,-.196,.34,-.352,.219,.471,.039,.006);
        box(stand,black,.114,.34,-.191,.623,.469,.032,.005).rotation.y=-.546;
      }
      // A sea fan and a rough mineral bed behind the glass.
      const coral=[m.trim,m.bronze,m.cream];
      for(let i=0;i<58;i++){
        const a=random()*tau,r=.157*Math.sqrt(random());
        const stone=mesh(stand,new T.IcosahedronGeometry(.024+random()*.027,1),
          coral[i%3],(j<0?0:-.081)+r*Math.cos(a),.141+.072*(1-r/.157),.124+r*Math.sin(a));
        stone.scale.y=.78+random()*.87;
      }
      function sprig(p,a,length,depth){
        const q=[p[0]+length*Math.sin(a),p[1]+length*Math.cos(a),p[2]+(random()-.5)*length*.8];
        rod(stand,coral[depth%3],.002+depth*.0016,p,q);
        if(depth)for(const sign of [-1,1])sprig(q,a+sign*(.15+.46*random()),length*(.63+random()*.21),depth-1);
      }
      for(let k=0;k<8;k++)sprig([(j<0?0:-.075)+(k-3.5)*.023,.163,.055+k*.021],(k-3.5)*.167,.087+random()*.033,4);
      if(j<0)bust(stand);
      else book(stand);
    }
    box(g,trim,0,1.554,.041,1.611,1.016,.073,.014);
    box(g,walnut,0,1.554,.083,1.566,.979,.025,.006);
    box(g,mat(0xc58d6f,.76),0,1.554,.1,1.508,.936,.012);
    box(g,black,0,1.554,.114,1.333,.754,.017);
    plane(g,basic(0xeddfcf,sky(true)),0,1.554,.124,1.311,.735);
  }

  // Carved stone bust with broad draped shoulders and a turned head.
  function bust(g){
    const marble=texture(256,256,(c,w,h)=>{
      c.fillStyle='#dcd6b5';c.fillRect(0,0,w,h);
      for(let i=0;i<65;i++){
        const x=random()*w;
        c.beginPath();c.moveTo(x,0);
        c.bezierCurveTo(x+67,125,x-76,65,x+20,h);
        c.strokeStyle=i%2?'#5a5a3830':'#ffffe36b';c.lineWidth=.24+random()*3;c.stroke();
      }
      grain(c,w,h,56);
    });
    const stone=mat(0xfffbdc,.49,marble,{bumpMap:marble,bumpScale:.0012});
    const relief=mat(0x92855e,.65,marble);
    const b=group(g,-.005,.673,.072,.31);
    lathe(b,m.groove,0,0,0,[[0,0],[.103,0],[.108,.006],[.101,.018],[0,.018]]);
    contour(b,stone,[
      [.015,0,0,0],[.019,0,.102,.093],[.059,-.006,.143,.112],[.13,-.008,.15,.103],
      [.164,-.013,.126,.083],[.192,-.014,.072,.061],[.204,-.011,.043,.047],
      [.245,-.011,.046,.052],[.247,0,0,0]
    ],.89);
    for(const j of [-1,1]){
      for(let i=0;i<4;i++){
        const x=j*(.015+i*.021);
        tube(b,stone,.0085,[[x,.026,.082],[x,.066,.104-i*.006],
          [x*1.35,.134,.095-i*.007],[j*(.06+i*.014),.181-i*.006,.027],[j*.085,.16,-.05]]);
      }
      tube(b,stone,.009,[[j*.102,.09,.082],[j*.051,.143,.094],[-j*.038,.158,.091],[-j*.094,.177,.04]]);
    }
    const face=group(b,0,.188,.018,-.28);
    face.rotation.x=.07;
    contour(face,stone,[
      [.002,.031,0,0],[.009,.031,.033,.029],[.029,.007,.05,.057],
      [.061,.004,.063,.066],[.08,0,.066,.063],[.098,0,.067,.068],
      [.137,-.004,.07,.069],[.158,-.007,.059,.054],[.168,-.009,0,0]
    ],.76);
    for(const j of [-1,1]){
      ball(face,stone,j*.064,.061,-.007,.013,.026,.014);
      ball(face,relief,j*.025,.074,.063,.015,.003,.002);
      tube(face,stone,.0055,[[j*.005,.083,.067],[j*.026,.09,.065],[j*.053,.082,.051]]);
      tube(face,stone,.003,[[j*.012,.076,.066],[j*.024,.078,.067],[j*.039,.074,.061]]);
      for(let k=0;k<6;k++){
        const a=.48+k*.205;
        tube(face,stone,.0055,[[j*.033,.158,-.004],[j*.068*Math.sin(a),.136,.067*Math.cos(a)],
          [j*.07*Math.sin(a),.113,.068*Math.cos(a)],[j*.062,.082,.02-k*.007]]);
      }
    }
    ball(face,stone,0,.068,.067,.011,.027,.013).rotation.x=-.35;
    ball(face,stone,0,.053,.075,.014,.008,.012);
    ball(face,relief,0,.035,.066,.019,.0018,.003);
    ball(face,stone,0,.031,.066,.016,.004,.006);
  }
  function book(g){
    const frame=group(g,-.023,.67,-.067,-.17);
    box(frame,m.black,0,.036,0,.494,.063,.25,.019);
    const glass=mat(0xd4e4e8,.14,null,{transparent:true,opacity:.151,depthWrite:false});
    box(frame,glass,0,.268,0,.501,.413,.251,.006);
    for(const j of [-1,1])for(const t of [-1,1])
      rod(frame,m.steel,.003,[j*.249,.064,t*.125],[j*.249,.471,t*.125]);
    box(frame,m.lamp,0,.474,0,.505,.009,.253,.004);
    box(frame,m.bronze,0,.481,0,.505,.006,.253,.003);
    glow(frame,0,.461,.13,.672,.061,.19,0xffdeab);
    const pages=group(frame,0,.242,.005);
    pages.rotation.x=-.28;
    const paper=texture(384,512,(c,w,h)=>{
      c.fillStyle='#fff7d7';c.fillRect(0,0,w,h);c.fillStyle='#574631';
      c.font='italic bold 29px serif';c.fillText('Collected Works',71,51);
      for(let j=0;j<24;j++){
        c.fillStyle=j===0?'#94564a':'#574631';
        const max=j%6===5?208:336;
        for(let x=38;x<max;x+=12+random()*4)c.fillRect(x,86+j*16,7+random()*5,1.6+random()*5);
      }
      c.strokeStyle='#986643';c.lineWidth=2;c.strokeRect(19,16,w-38,h-32);
    });
    for(const j of [-1,1]){
      const page=group(pages,j*.101,0,.005,-j*.166);
      box(page,m.plum,0,0,-.013,.217,.313,.031,.006);
      box(page,m.cream,0,0,0,.204,.299,.031,.009);
      plane(page,basic(0xf6f2ee,paper),0,0,.017,.201,.291);
    }
    box(g,m.groove,-.068,.682,.202,.316,.023,.156,.01);
    for(let i=0;i<3;i++)for(let j=0;j<2;j++){
      const x=(i-1)*.086-.068,z=.166+j*.072;
      cylinder(g,glass,x,.743,z,.029,.097,.035);
      mesh(g,new T.TorusGeometry(.028,.0017,8,32),m.steel,x,.698,z).rotation.x=pi/2;
      mesh(g,new T.TorusGeometry(.034,.0024,8,32),m.steel,x,.792,z).rotation.x=pi/2;
      cylinder(g,m.cream,x,.707,z,.028,.022);
    }
  }
  function model(g,x,z){
    const top=group(g,x,0,z);
    const brass=mat(0xffd33f,.21,null,{metalness:.46,emissive:0x683900,emissiveIntensity:.45});
    const brassEdge=mat(0xad7415,.33);
    studio.shadow(top,0,.004,0,.572,.533,.7,true);
    box(top,m.groove,0,.016,0,.281,.032,.29,.006);
    box(top,m.ash,0,.532,0,.296,1.008,.3,.012);
    box(top,m.steel,0,1.038,0,.303,.024,.304,.009);
    box(top,m.black,0,1.061,0,.248,.025,.242,.006);
    cylinder(top,m.black,0,1.165,0,.009,.183);
    // A shallow turned saucer, dorsal bridge, engraved panel lines and
    // twin aft pylons. Keep the four engine pods clear of the disc rim.
    const ship=group(top,0,1.298,0,.084);
    ship.rotation.z=.039;ship.rotation.x=.061;
    const satin=mat(0xe2ac39,.28,null,{metalness:.39});
    const burnished=mat(0xffe682,.15,null,{metalness:.57,emissive:0x5a3b04,emissiveIntensity:.31});
    const disc=group(ship,-.101,0,0);
    lathe(disc,brass,0,0,0,[[0,-.039],[.024,-.038],[.035,-.03],[.073,-.018],
      [.139,-.012],[.168,-.006],[.171,-.004],[.171,.004],[.165,.007],
      [.121,.012],[.065,.018],[.042,.021],[.023,.026],[0,.026]]);
    function band(r,y,thickness,material){
      mesh(disc,new T.TorusGeometry(r,thickness,8,96),material,0,y,0).rotation.x=pi/2;
    }
    for(const r of [.048,.074,.122,.149,.159])band(r,.0266-r*.113,.00064,satin);
    band(.17,.003,.00135,burnished);band(.17,-.004,.0013,brassEdge);
    band(.037,-.03,.0019,burnished);
    for(let i=0;i<72;i++){
      const a=tau*i/72,radial=group(disc,0,0,0,-a);
      if(i%3===0)rod(radial,satin,.00052,[.049,.021,0],[.164,.008,0]);
      if(i%6>1)box(radial,brassEdge,.171,0,0,.0009,.0018,.004);
      if(i%3===1)box(radial,burnished,.14,.01,0,.007,.0014,.003);
    }
    // Dark engraved registry and paired markings curve around the bow.
    const engraving=basic(0x69451c,texture(512,96,(c,w,h)=>{
      c.font='bold 52px sans-serif';c.textAlign='center';c.fillStyle='#fff';
      c.fillText('NCC-2893',w/2,68);
    }),{alphaTest:.42,side:T.DoubleSide});
    studio.patch(disc,engraving,36,2,(u,v)=>{
      const a=(u-.5)*.674,r=.144-.017*v;
      return [-r*Math.cos(a),.0273-r*.113,r*Math.sin(a)];
    });
    lathe(disc,burnished,0,.023,0,[[0,0],[.025,0],[.022,.005],[.014,.006],[.013,.009],[.009,.012],[0,.012]]);
    const fuselage=group(ship,.069,0,0,0);
    fuselage.rotation.z=-pi/2;
    contour(fuselage,brass,[[-.113,0,0,0],[-.071,0,.026,.05],[.016,0,.031,.062],
      [.076,0,.023,.046],[.09,0,.012,.031],[.091,0,0,0]],.59);
    for(const i of [-1,1]){
      const strut=group(ship,.071,i*.018,0);
      if(i<0)strut.rotation.x=pi;
      const shape=new T.Shape();
      shape.moveTo(-.044,0);shape.lineTo(.048,-.003);shape.lineTo(.11,.065);
      shape.lineTo(.067,.074);shape.lineTo(.013,.039);shape.closePath();
      extrude(strut,satin,shape,.039,-.0195,.003);
      const bed=group(strut,.147,.071,0);
      box(bed,brass,0,0,0,.064,.014,.194,.006);
      for(const j of [-1,1]){
        const pod=group(bed,.013,0,j*.093);
        const spindle=group(pod);
        spindle.rotation.z=-pi/2;
        contour(spindle,burnished,[[-.124,0,0,0],[-.119,0,.011,.014],[-.105,0,.014,.017],
          [.043,0,.013,.016],[.096,0,.011,.014],[.115,0,.007,.012],[.116,0,0,0]],.52);
        box(pod,brassEdge,.001,0,j*.016,.185,.008,.002,.0007);
        box(pod,brass,.009,0,j*.017,.151,.002,.001);
        for(let k=0;k<7;k++)box(pod,satin,.047+k*.007,0,j*.0158,.002,.016,.002);
        box(pod,brassEdge,.115,0,0,.005,.016,.024,.002);
        ball(pod,brass,-.113,0,0,.015,.012,.014);
      }
    }
  }

  function aquarium(g){
    const rose=mat(0xa26e63,.69),lining=mat(0xca9a87,.73);
    const base=group(g,0,0,.181);
    box(base,rose,0,.973,0,.661,1.685,.352,.014);
    box(base,lining,0,.143,0,.749,.286,.406,.017);
    box(base,lining,0,1.914,0,.751,.245,.405,.017);
    box(base,m.bronze,0,.297,0,.686,.018,.377,.005);
    box(base,m.trim,0,1.069,0,.676,.017,.367,.006);
    const tank=group(base,0,1.432,.18);
    cylinder(tank,water,0,0,0,.285,.026).rotation.x=pi/2;
    mesh(tank,new T.TorusGeometry(.285,.007,14,96),m.trim,0,0,.016);
    const surface=texture(128,128,(c,w,h)=>{
      c.fillStyle='#dadacf';c.fillRect(0,0,w,h);grain(c,w,h,124);
    });
    const rock=color=>mat(color,.79,surface,{bumpMap:surface,bumpScale:.0032});
    const basalt=rock(0x273744),scarlet=rock(0xf83b24);
    const ivory=mat(0xfffcea,.59,surface,{emissive:0x706146}),fern=rock(0xd6d18b);
    // Small branching fans and rock clusters follow the circular glass.
    function branch(x,y,z,r,angle,depth,material){
      const size=r*4.3;
      const u=x+size*Math.sin(angle),v=y+size*Math.cos(angle),w=z+size*(random()-.5)*.52;
      if(Math.hypot(u,v)>.273||w<.014)return;
      rod(tank,material,r,[x,y,z],[u,v,w]);
      ball(tank,material,u,v,w,r*1.16);
      if(!depth)return;
      for(const sign of [-1,1])
        branch(u,v,w,r*(.63+random()*.21),angle+sign*(.18+random()*.693),depth-1,material);
    }
    for(let i=0;i<85;i++){
      const x=random()*.466-.233,y=-Math.sqrt(.245**2-x*x)+random()*.078;
      const r=.013+random()*.026;
      mesh(tank,new T.IcosahedronGeometry(r,1),[basalt,scarlet,fern][i%3],x,y,.026+random()*.027);
    }
    for(const [cx,cy,size,material] of [[-.141,-.052,.081,basalt],[.003,-.102,.066,scarlet],[.098,.057,.042,ivory]]){
      for(let i=0;i<22;i++){
        const x=cx+(random()-.5)*size*1.42,y=cy+(random()-.5)*size*1.6;
        const o=mesh(tank,new T.IcosahedronGeometry(size*(.32+random()*.415),1),material,x,y,.043+random()*.033);
        o.scale.y=.88+random()*.48;
      }
    }
    for(let i=0;i<7;i++){
      branch(-.176,.011,.045,.012,-.407+random()*.95,4,ivory);
      branch(.09,.045,.053,.012,-.919+random()*.99,4,ivory);
      branch(.147,-.114,.058,.013,-.64+random()*1.6,4,fern);
      branch(.001,-.163,.084,.009,-.673+random()*1.32,4,scarlet);
    }
    const glass=mat(0x6ea7aa,.087,null,{transparent:true,opacity:.103,depthWrite:false});
    ball(tank,glass,0,0,.018,.284,.284,.152);
    const reflection=basic(0xfffcec,null,{transparent:true,opacity:.79,depthWrite:false});
    tube(tank,reflection,.006,[[-.135,.18,.111],[-.096,.203,.112],[-.054,.216,.113]]);
    glow(tank,-.1,.198,.139,.142,.071,.32,0xb9eaff);
    const light=new T.PointLight(0xccfaff,.19,.71,1.45);
    light.position.set(.017,.267,.209);tank.add(light);
  }
  // A compact pair of wall-mounted fixtures on the far side of the
  // privacy screen. The deck drawing supplies their footprint only.
  function washstand(g){
    const enamel=mat(0xf0e3ce,.27),clay=mat(0xb19372,.42);
    const basin=group(g,-.272),wc=group(g,.257);
    studio.shadow(basin,0,.005,.158,.65,.659,.75,true);
    studio.shadow(wc,0,.004,.312,.718,.918,.93);
    box(basin,m.dark,0,.078,.114,.431,.151,.225,.028);
    // Leave the space under the counter hollow for the recessed bowl.
    box(basin,clay,0,.411,.205,.494,.628,.41,.039);
    box(basin,clay,0,.762,.41,.494,.115,.02,.009);
    for(const sign of [-1,1])box(basin,clay,sign*.235,.759,.204,.024,.122,.404,.01);
    for(const y of [.269,.569,.753]){
      const z=y>.72?.42:.41;
      box(basin,m.groove,0,y,z,.393,.006,.004);
      box(basin,m.bronze,.113,y-.035,z+.004,.084,.018,.012,.006);
    }
    const slab=rounded(0,-.221,.537,.442,.076);
    const hole=new T.Path();
    hole.absellipse(0,-.246,.184,.144,0,tau);
    slab.holes.push(hole);
    const top=extrude(basin,enamel,slab,.042,0,.006);
    top.rotation.x=-pi/2;top.position.y=.818;
    lathe(basin,enamel,0,.86,.246,[[0,-.125],[.034,-.125],[.092,-.117],
      [.128,-.096],[.156,-.057],[.17,-.007],[.175,.004],[.184,.008],
      [.19,.004],[.194,-.012],[.184,-.066],[.126,-.125],[0,-.14]].reverse()).scale.z=.783;
    cylinder(basin,m.steel,0,.737,.246,.023,.005);
    tube(basin,m.steel,.015,[[0,.862,.049],[0,.981,.049],[0,1.021,.067],
      [0,1.033,.105],[0,1.033,.194],[0,1.006,.212]]);
    for(const sign of [-1,1]){
      cylinder(basin,m.bronze,sign*.098,.873,.052,.031,.026);
      cylinder(basin,m.steel,sign*.098,.889,.052,.024,.009);
    }
    const silver=mat(0xada197,.22,texture(64,256,(c,w,h)=>{
      gradient(c,w,h,[[0,'#8e7a6d'],[.21,'#ceccc5'],[.45,'#dfdbcb'],[.84,'#8c8880'],[1,'#b9b2a0']]);
    }),{metalness:.26});
    box(basin,m.bronze,0,1.434,.021,.497,.723,.05,.025);
    box(basin,m.seal,0,1.434,.048,.465,.694,.016,.008);
    box(basin,silver,0,1.434,.057,.45,.68,.008,.004);
    box(basin,m.trim,0,1.829,.059,.494,.061,.122,.023);
    box(basin,m.lamp,0,1.814,.114,.433,.021,.023,.01);
    glow(basin,0,1.8,.128,.735,.208,.34,0xffedcb);

    box(wc,clay,0,.444,.064,.509,.876,.128,.046);
    box(wc,m.dark,0,.369,.119,.445,.441,.044,.022);
    box(wc,enamel,0,.316,.218,.355,.24,.312,.081);
    const bowl=group(wc,0,0,.364);
    bowl.scale.x=.79;
    lathe(bowl,enamel,0,0,0,[[0,.136],[.063,.136],[.105,.142],[.144,.159],
      [.184,.19],[.22,.236],[.243,.286],[.262,.351],[.269,.408],[.266,.426],[.248,.431],[0,.431]]);
    cylinder(bowl,m.groove,0,.437,0,.252,.014);
    lathe(bowl,enamel,0,0,0,[[0,.443],[.252,.443],[.267,.448],[.272,.459],
      [.267,.47],[.253,.476],[.175,.48],[0,.482]]);
    for(const sign of [-1,1])box(wc,m.steel,sign*.087,.445,.136,.049,.032,.052,.012);
    box(wc,m.bronze,0,.757,.135,.264,.096,.024,.011);
    box(wc,m.black,0,.757,.148,.241,.077,.009,.004);
    for(const sign of [-1,1])box(wc,sign<0?m.strip:m.trim,sign*.053,.757,.154,.091,.028,.006,.003);
  }
  return {sky,terminal,model,aquarium,lounge,shelf,chair,washstand};
}
