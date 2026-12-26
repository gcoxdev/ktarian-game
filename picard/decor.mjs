import { credenza } from './plan.mjs';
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
          mist(196+r*Math.cos(phase),387+r*Math.sin(phase)*.61,random()*33+3,'#e45c2b0c');
        }
        for(let i=0;i<820;i++){
          const u=random(),x=536+242*u+(random()-.5)*u*226;
          mist(x,189+232*u+random()*101,10+random()*84,'#ffc5120b');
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
      c.save();c.translate(389,149);c.rotate(.126);
      function oval(x,y,w,h,color){
        c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fill();
      }
      const hull=c.createLinearGradient(0,-34,0,95);
      ['#d5ecff','#6489a9','#2e496a','#8aabc2','#ecdb7a'].forEach((v,i)=>hull.addColorStop(i/4,v));
      for(const i of [-1,1]){
        c.save();c.translate(228,i*33+25);
        oval(0,0,112,12,'#45607e');oval(-5,-5,108,9,'#a7c3dc');
        oval(-97,-4,18,7,'#f5b782');oval(11,0,89,3,'#83d8ff');c.restore();
        c.strokeStyle='#b1c8c3';c.lineWidth=13;c.beginPath();c.moveTo(107,69);c.lineTo(206,i*33+25);c.stroke();
      }
      oval(100,69,115,28,hull);oval(65,36,52,39,hull);
      oval(0,6,214,37,'#111b38');oval(0,0,217,34,hull);
      oval(0,-13,131,21,'#81a3be');oval(0,-19,61,17,hull);oval(0,-32,24,7,'#c9d4e6');
      for(let i=0;i<74;i++)oval(210*Math.cos(i*.043),4+30*Math.sin(i*.043),1.65,1.5,'#ffe8b1');
      c.restore();mist(625,214,94,'#fffeb3b5');grain(c,w,h,37,7);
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
    const seam=mat(0xa96e50,.91);
    studio.shadow(g,0,.006,.483,2.69,1.273,.89,true);
    box(g,black,0,.167,.478,1.697,.215,.584,.078);
    box(g,black,0,.259,.448,1.801,.134,.734,.062);
    box(g,fabric,0,.602,.177,1.734,.756,.212,.085).rotation.x=-.134;
    for(const j of [-1,1]){
      const seat=group(g,.395*j,.37,.495);seat.rotation.x=-.062;
      const back=group(g,j*.408,.702,.292);back.rotation.x=-.186;
      box(seat,fabric,0,0,0,.784,.156,.729,.076);
      box(back,fabric,0,0,0,.808,.584,.177,.061);
      for(let k=1;k<6;k++){
        const x=(k-3)*.13;
        tube(seat,seam,.001,[[x,.077,-.245],[x,.079,.054],[x,.076,.279],[x,.062,.34],[x,.005,.363]]);
        tube(back,seam,.001,[[x,-.257,.082],[x,.135,.089],[x,.25,.087],[x,.291,.031]]);
      }
      const bolster=group(g,.813*j,0,0);
      bolster.rotation.x=pi/2;
      const wing=contour(bolster,fabric,[
        [.129,-.506,0,0],[.188,-.517,.105,.169],[.262,-.501,.142,.182],
        [.455,-.47,.153,.162],[.683,-.439,.147,.139],[.769,-.427,.132,.122],
        [.818,-.42,.091,.09],[.843,-.421,0,0]
      ],.62);
      tube(bolster,seam,.0018,Array.from({length:24},(_,i)=>wing(.5+j*.23,.2+.74*i/23)));
      const stand=group(g,1.306*j,0,.493,j*.068);
      studio.shadow(stand,0,.005,.013,.956,1.156,.91,true);
      // Clear-sided cabinets with rounded fronts and a black glass insert.
      for(const [material,y,h,inset] of [[black,.014,.066,0],[walnut,.616,.041,0],[lacquer,.658,.01,.052]]){
        const shape=new T.Shape(),k=.307-inset,f=.392-inset;
        shape.moveTo(-j*k,.379-inset);
        shape.lineTo(j*(.056-inset),.379-inset);
        shape.lineTo(j*k,.127-inset);
        shape.lineTo(j*k,-f+.132);
        shape.quadraticCurveTo(j*k,-f,j*(k-.13),-f);
        shape.lineTo(-j*(k-.094),-f);
        shape.quadraticCurveTo(-j*k,-f,-j*k,-f+.11);
        shape.closePath();
        const part=extrude(stand,material,shape,h,0,.004);
        part.rotation.x=-pi/2;part.position.y=y;
      }
      for(const sign of [-1,1]){
        box(stand,black,sign*.219,.34,sign===j?-.136:-.312,.061,.549,.086,.011);
        rod(stand,m.bronze,.009,[sign*.222,.081,.364],[sign*.222,.616,.364]);
      }
      box(stand,m.glass,0,.345,.379,.441,.537,.008);
      box(stand,black,0,.345,-.256,.419,.537,.034,.005);
      for(const sign of [-1,1])box(stand,m.glass,sign*.259,.345,.092,.008,.533,.526);
      // A sea fan and a rough mineral bed behind the glass.
      const coral=[m.trim,m.bronze,m.cream];
      for(let i=0;i<58;i++){
        const a=random()*tau,r=.192*Math.sqrt(random());
        const stone=mesh(stand,new T.IcosahedronGeometry(.024+random()*.027,1),
          coral[i%3],r*Math.cos(a),.101+.072*(1-r/.192),.122+r*Math.sin(a));
        stone.scale.y=.78+random()*.87;
      }
      function sprig(p,a,length,depth){
        const q=[p[0]+length*Math.sin(a),p[1]+length*Math.cos(a),p[2]+(random()-.5)*length*.8];
        rod(stand,coral[depth%3],.002+depth*.0016,p,q);
        if(depth)for(const sign of [-1,1])sprig(q,a+sign*(.15+.46*random()),length*(.63+random()*.21),depth-1);
      }
      for(let k=0;k<8;k++)sprig([(k-3.5)*.023,.125,.055+k*.021],(k-3.5)*.167,.087+random()*.033,4);
      if(j<0)bust(stand);
      else book(stand);
    }
    box(g,trim,0,1.554,.041,1.611,1.016,.073,.014);
    box(g,walnut,0,1.554,.083,1.566,.979,.025,.006);
    box(g,m.lining,0,1.554,.097,1.508,.936,.012);
    box(g,black,0,1.554,.107,1.337,.793,.012);
    plane(g,basic(0xeddfcf,sky(true)),0,1.554,.114,1.318,.775);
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
    const b=group(g,0,.673,.072,.31);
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
    const frame=group(g,0,.67,-.053,-.26);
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
    box(g,m.groove,0,.682,.251,.353,.023,.184,.01);
    for(let i=0;i<3;i++)for(let j=0;j<2;j++){
      const x=(i-1)*.093,z=.213+j*.079;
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
    const ship=group(top,0,1.294,0,.165);
    ship.rotation.z=.051;ship.rotation.x=.072;
    lathe(ship,brass,-.079,0,0,[[0,-.042],[.037,-.041],[.066,-.024],[.164,-.014],
      [.184,-.005],[.183,.009],[.128,.016],[.089,.024],[.044,.027],[.031,.039],[0,.04]]);
    for(const r of [.17,.119,.064]){
      mesh(ship,new T.TorusGeometry(r,.0018,8,64),brassEdge,-.079,.027-r*.092,0).rotation.x=pi/2;
    }
    for(let i=0;i<36;i++){
      const a=tau*i/36,cs=Math.cos(a),sn=Math.sin(a);
      rod(ship,brassEdge,.00065,[-.079+.094*cs,.024,.094*sn],[-.079+.166*cs,.012,.166*sn]);
      box(group(ship,-.079+.184*cs,0,.184*sn,-a),brassEdge,0,0,0,.002,.003,.009);
    }
    lathe(ship,brass,-.079,.039,0,[[0,0],[.024,0],[.02,.006],[.016,.007],[.013,.012],[0,.013]]);
    ball(ship,brass,.095,-.007,0,.128,.037,.066);
    for(const i of [-1,1])for(const j of [-1,1]){
      box(ship,brass,.132,i*.048,j*.061,.043,.108,.016,.005).rotation.x=i*j*.488;
      const pod=group(ship,.168,i*.089,j*.09);
      box(pod,brass,0,0,0,.227,.036,.041,.014);
      box(pod,brassEdge,.012,0,j*.021,.172,.012,.002);
      box(pod,brassEdge,.108,0,0,.011,.024,.047,.005);
      ball(pod,brass,-.109,0,0,.02,.016,.018);
      for(let k=0;k<5;k++)box(pod,brass,.035+k*.012,0,j*.022,.004,.015,.002);
      box(pod,brass,-.006,0,j*.022,.06,.003,.002);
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
  return {sky,terminal,model,aquarium,lounge,shelf,chair};
}
