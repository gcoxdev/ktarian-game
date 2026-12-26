import { roomPlan } from './settings.mjs';

// The sky is distant. The palms, parasol, deck and furniture are modelled
// at room scale so their silhouettes move independently as the camera moves.
export function makeTerrace(T,m,outside,{group,item,mesh,box,plane,ball,cylinder,tube,turned,patch,shadow,cushion}) {
  const {random,mat,teak,cane,walnut,bronze,plaster,ivory}=m;
  const pi=Math.PI, tau=2*pi;
  const skyMap=m.texture(4096,1024,(c,w,h)=>{
    const horizon=628;
    const grad=c.createLinearGradient(0,0,0,h);
    for(const [pos,col] of [[0,'#070e24'],[.36,'#1e274a'],[.5,'#454f79'],[.56,'#79769b'],
      [.615,'#e8ac9e'],[.616,'#384064'],[1,'#0e1227']]) grad.addColorStop(pos,col);
    c.fillStyle=grad; c.fillRect(0,0,w,h);
    function glow(x,y,size,color) {
      const light=c.createRadialGradient(x,y,0,x,y,size);
      light.addColorStop(0,color); light.addColorStop(1,'transparent');
      c.fillStyle=light; c.fillRect(x-size,y-size,2*size,2*size);
    }
    for(let i=0;i<1950;i++) {
      const x=random()*w,y=random()*h*.54;
      c.fillStyle='rgba(236,245,255,'+random()*.65+')';
      c.fillRect(x,y,.45+random(),.8);
      if(i%26===0) glow(x,y,3,'#eef4ff54');
    }
    const water=c.createLinearGradient(0,horizon,0,h);
    water.addColorStop(0,'#505475'); water.addColorStop(.26,'#252f57'); water.addColorStop(1,'#131b31');
    c.fillStyle=water; c.fillRect(0,horizon,w,h-horizon);
    for(let i=0;i<22000;i++) {
      const f=random()**2;
      c.fillStyle=i%3?'#101a351d':'#b3c3e821';
      c.fillRect(random()*w,horizon+(h-horizon)*f,2+random()*(9+f*55),.4+f*2);
    }
    // Layered, hazier ridges in the distance. Each octave wraps at the seam.
    for(let j=0;j<4;j++) {
      const phase=random()*tau;
      c.beginPath(); c.moveTo(0,horizon);
      for(let i=0;i<=w;i++) {
        const a=i*tau/w;
        let ridge=0;
        for(let k=0;k<8;k++) ridge+=Math.sin((9+j*3)*(2**k)*a+phase*(k+1))*.51**k;
        c.lineTo(i,horizon-Math.max(0,89-22*j+(33-6*j)*ridge+Math.cos(a*5+phase)*27));
      }
      c.lineTo(w,horizon); c.fillStyle=['#565279','#3b4169','#282e52','#151f39'][j]; c.fill();
    }
    // Clusters of shore lights with broken reflections below them.
    c.globalCompositeOperation='lighter';
    for(let i=0;i<94;i++) {
      const cx=random()*w, spread=17+random()*68;
      glow(cx,horizon-8,spread*.55,'#e9a8801c');
      const count=8+Math.floor(random()*41);
      for(let j=0;j<count;j++) {
        const x=cx+(random()-random())*spread, y=horizon-2-28*random()**2;
        const amber=random()<.56;
        glow(x,y,1.6+random()*4.5,amber?'#ffcb843e':'#9bbdff50');
        c.fillStyle=amber?'#ffd993ad':'#dfefffaf';
        c.fillRect(x,y,.6+random()*1.4,.8+random());
        if(j%4===0) for(let k=0;k<22;k++) {
          const t=random()**2;
          c.fillStyle=amber?'#ffb26829':'#acdfff20';
          c.fillRect(x-3+(random()-.5)*(6+t*20),horizon+65*t,1+random()*6,.9);
        }
      }
    }
    c.globalCompositeOperation='source-over';
    m.grain(c,5);
  });
  // Clamp the two caps to the matching edges of the panorama, including
  // when the observer looks straight up from a terrace threshold.
  skyMap.wrapT=T.ClampToEdgeWrapping;
  const panorama=new T.CylinderGeometry(29,29,32,128,1,false);
  const {normal,uv}=panorama.attributes;
  for(let i=0;i<uv.count;i++) if(normal.getY(i)!==0)
    uv.setXY(i,0,normal.getY(i)>0?1:0);
  const sky=mesh(outside,panorama,
    new T.MeshBasicMaterial({side:T.BackSide,map:skyMap}),0,4.44,0);
  for(const dir of [-1,1]) {
    const terrace=group(outside,0,0,dir*4.6,dir<0?0:pi);
    const deck=plane(terrace,m.floor,0,-.006,-1.71,9,3.42);
    deck.rotation.x=-pi/2;
    // Match the scale and phase of the interior tile at both thresholds.
    const uv=deck.geometry.attributes.uv;
    for(let i=0;i<uv.count;i++) {
      const depth=uv.getY(i)*3.42/roomPlan.depth;
      uv.setXY(i,.5-dir*(uv.getX(i)-.5)*9/(2*roomPlan.halfWidth),dir<0?1+depth:-depth);
    }
    box(terrace,plaster,0,.258,-3.329,9,.545,.24);
    box(terrace,ivory,0,.535,-3.326,9,.09,.31);
    for(const x of [-3.67,3.67]) box(terrace,plaster,x,.28,-1.78,.235,.557,3.47);
  }

  const canopy=item('Terrace parasol',-.956,0,-6.112);
  const frame=mat(0x514541,null,{roughness:.39,metalness:.35});
  const seam=mat(0x797082,m.weave);
  const canvas=[0x34304c,0x393752].map(color=>mat(color,m.weave,{side:T.DoubleSide}));
  const panels=10, sector=tau/panels;
  cylinder(canopy,frame,0,1.326,0,.022,2.652);
  for(const y of [.856,1.82,2.585]) cylinder(canopy,bronze,0,y,0,.046,.061);
  turned(canopy,frame,0,0,0,[[.32,0],[.319,.03],[.29,.055],[.075,.09],[.05,.15],[.05,.24],[.02,.25]]);
  // Each fabric gore is tensioned between curved ribs. Both its sag and
  // the concave perimeter go to zero on the sewn radial edges.
  function cloth(u,v) {
    const a=sector*u, slack=Math.sin(pi*u);
    const r=(.038+v*1.234)*(1-.052*slack*v);
    const y=2.624-.402*v-.174*v*v-.061*slack*Math.sin(v*2.47);
    return [r*Math.cos(a),y,r*Math.sin(a)];
  }
  for(let j=0;j<panels;j++) {
    const panel=group(canopy,0,0,0,j*sector+.07);
    const fabric=canvas[j%2];
    patch(panel,fabric,14,18,cloth);
    const edge=(u,v)=>{
      const [x,y,z]=cloth(u,1);
      return [x,y-(.073+.032*Math.sin(pi*u))*v,z];
    };
    patch(panel,fabric,20,3,edge);
    tube(panel,seam,.005,Array.from({length:11},(_,i)=>edge(i/10,1)));
    const rib=Array.from({length:9},(_,i)=>cloth(0,i/8));
    tube(panel,seam,.005,rib);
    tube(panel,frame,.012,rib.map(([x,y,z])=>[x,y-.016,z]));
    tube(panel,frame,.009,[[.018,1.833,0],[.266,2.054,0],[rib[4][0],rib[4][1]-.016,0]]);
    ball(panel,bronze,...rib[8],.016);
  }
  turned(canopy,bronze,0,2.598,0,[[.095,0],[.084,.021],[.035,.046],[.03,.084],[0,.101]]);
  cylinder(canopy,frame,0,.767,0,.112,.082,.25);
  cylinder(canopy,teak,0,.809,0,.565,.05,.567,64);
  cylinder(canopy,walnut,0,.837,0,.539,.012,.539,64);
  for(let i=-8;i<=8;i++) {
    const z=i*.062;
    const plank=(u,v)=>{
      const depth=z+(.5-v)*.058;
      return [(2*u-1)*Math.sqrt(.528**2-depth*depth),.849,depth];
    };
    patch(canopy,teak,1,6,plank);
  }
  mesh(canopy,new T.TorusGeometry(.541,.016,8,64),teak,0,.837,0).rotation.x=pi/2;
  shadow(canopy,0,.003,0,3.5,2.68,.52);
  const pad=mat(0x526d8c,m.weave);
  for(const side of [-1,1]) {
    const seat=group(canopy,side*.928,0,0,-side*pi/2);
    shadow(seat,0,.002,0,.96,.88,.61);
    box(seat,walnut,0,.351,0,.54,.064,.522);
    cushion(seat,pad,0,.435,.014,.535,.127,.527);
    for(const s of [-1,1]) {
      tube(seat,teak,.022,[[s*.246,0,-.25],[s*.246,.35,-.245],[s*.246,.748,-.283],[s*.246,1.04,-.346]]);
      tube(seat,teak,.024,[[s*.245,0,.238],[s*.245,.351,.218],[s*.245,.648,.213]]);
      tube(seat,teak,.024,[[s*.245,.646,.247],[s*.245,.647,.09],[s*.245,.67,-.276]]);
      box(seat,walnut,s*.246,.181,0,.025,.024,.47);
    }
    for(let i=0;i<12;i++) {
      const y=.548+i*.044, z=-.183-.154*y;
      patch(seat,i===11?teak:cane,10,8,(u,v)=>[
        (u-.5)*.484,y+.019*Math.sin(tau*v),z-.041*Math.sin(pi*u)+.009*Math.cos(tau*v)]);
    }
  }

  const bark=m.texture(256,512,(c,w,h)=>{
    c.fillStyle='#856d59'; c.fillRect(0,0,w,h);
    for(let i=0;i<22;i++) {
      const y=i*h/22, a=random()*tau;
      c.beginPath();
      for(let x=0;x<=w;x+=2) c.lineTo(x,y+5*Math.sin(x*tau/w+a)+3*random());
      c.lineWidth=5+random()*6; c.strokeStyle='#452f28ab'; c.stroke();
      c.lineWidth=2; c.strokeStyle='#d5bb9777'; c.stroke();
    }
    m.grain(c,55);
  },1,3);
  const trunk=mat(0x706775,bark);
  const frond=mat(0xffffff,null,{side:T.DoubleSide,vertexColors:true,roughness:.68});
  const stalk=mat(0x3d4833);
  // Each feather grows out of the tangent of a bent midrib. Build a single
  // indexed mesh per crown to avoid thousands of separate leaf objects.
  function palm(x,z,h,scale,lean) {
    const g=group(outside,x,h,z);
    g.scale.setScalar(scale);
    patch(g,trunk,20,90,(u,v)=>{
      const base=1-v, a=tau*u;
      const r=.095+.069*base+.009*Math.sin(v*77*pi)+.002*Math.sin(7*a);
      return [r*Math.sin(a)+lean*(base*2-base*base),-6*base,r*Math.cos(a)-.36*base];
    });
    const positions=[],uv=[],indices=[],colors=[];
    const leaf=new T.Color();
    for(let i=0;i<18;i++) {
      // Upright younger leaves and progressively longer, drooping old fronds.
      const age=i/17, azimuth=i*2.4+random()*.45;
      const sin=Math.sin(azimuth), cos=Math.cos(azimuth);
      const length=1.47+1.27*Math.sin(age*2.18)+random()*.51;
      const angle=1.57-age*1.26+random()*.27, bend=.98+age*.76+random()*.46;
      const sway=(random()-.5)*.62, offset=.15-age*.27;
      function spine(v) {
        const a=angle-bend*v;
        const r=length*(Math.sin(angle)-Math.sin(a))/bend;
        const y=offset+length*(Math.cos(a)-Math.cos(angle))/bend;
        return [cos*r-sin*sway*v*v,y,sin*r+cos*sway*v*v];
      }
      const rib=Array.from({length:13},(_,k)=>spine(k/12));
      tube(g,stalk,.014,rib.slice(0,8),9);
      tube(g,stalk,.006,rib.slice(7),6);
      const n=26+Math.floor(random()*9);
      for(const side of [-1,1]) for(let k=0;k<n;k++) {
        const v=.115+.875*(k+random()*.64)/n;
        const [px,py,pz]=spine(v), a=angle-bend*v;
        const size=Math.sin(pi*v)**.63;
        const reach=(.33+random()*.27)*size, drop=(.14+random()*.34+age*.28)*size;
        const forward=(.13+.25*v+random()*.13)*size;
        const width=(.029+random()*.021)*size;
        const start=positions.length/3;
        leaf.setHex([0x274336,0x314936,0x334e42,0x294638,0x515630][Math.floor(random()*5)]);
        leaf.multiplyScalar((.7+random()*.47)*(1-age*.38));
        for(let j=0;j<=5;j++) {
          const t=j/5, sweep=side*reach*(1.33*t-.33*t*t);
          for(let b=-1;b<=1;b++) {
            const edge=width*b*(1-t**1.55), s=t*forward+edge;
            const r=s*Math.cos(a)+.066*t;
            const y=s*Math.sin(a)+.09*Math.sin(pi*t)*size-drop*t*t-Math.abs(edge)*.46;
            positions.push(px+r*cos-sin*sweep,py+y,pz+r*sin+cos*sweep);
            const shade=(.68+.48*t)*(b===0?1.23:1);
            colors.push(leaf.r*shade,leaf.g*shade,leaf.b*shade);
            uv.push((b+1)/2,t);
            if(j<5&&b<1) {
              const p=start+j*3+b+1;
              indices.push(p,p+1,p+3,p+3,p+1,p+4);
            }
          }
        }
      }
    }
    const crown=new T.BufferGeometry();
    crown.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    crown.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    crown.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    crown.setIndex(indices);
    crown.computeVertexNormals();
    mesh(g,crown,frond);
  }
  palm(2.42,-8.86,2.35,1.11,.87);
  palm(-2.94,-9.88,2.72,1.17,-.71);
  palm(8.6,-1.69,2.11,1.08,-.74);
  palm(9.63,1.25,2.69,1.22,.66);
  palm(-2.61,8.72,2.54,1.05,-.56);
  return sky;
}
