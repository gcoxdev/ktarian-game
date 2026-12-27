import { makeSceneStudio } from '../scene-lab/studio.mjs';
import { rise, bayWidth, sill, hullZ, perimeter, steps, barCanopy, barLightRow, doorCanopy, doorLight, outerBeamX, benchOutline, windowFasciaBottom } from './plan.mjs';
import { buildBar } from './bar.mjs';
import { furnishLounge } from './seating.mjs';

// Seamless layers of coarse mottling and fine pile. The large features
// stay visible after the fine grain has faded into the mipmaps.
function loungeFabric(s){
  return s.texture(512,512,(c,w,h)=>{
    c.fillStyle='#b2b2b2';c.fillRect(0,0,w,h);
    const swatch=document.createElement('canvas');
    for(const n of [8,16,32,64,128]){
      swatch.width=swatch.height=n+2;
      const ctx=swatch.getContext('2d');
      const grid=Array.from({length:n*n},()=>Math.floor(256*s.random()));
      for(let y=0;y<n+2;y++)for(let x=0;x<n+2;x++){
        const k=grid[(y%n)*n+x%n];
        ctx.fillStyle='rgb('+k+','+k+','+k+')';ctx.fillRect(x,y,1,1);
      }
      c.globalAlpha=.068;
      c.drawImage(swatch,1,1,n,n,0,0,w,h);
    }
    c.globalAlpha=1;
    s.grain(c,w,h,47,6);
  });
}

export function loungeLights(T,scene){
  const ambient=new T.HemisphereLight(0xfff9ee,0x96a7bd);
  const sun=new T.DirectionalLight(0xfff3e4);
  sun.position.set(-.95,8.5,-1.36);
  sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-7.8,right:7.8,bottom:-7.8,top:7.8,near:.3,far:14});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias=-.00028;sun.shadow.normalBias=.007;sun.shadow.radius=4;
  scene.add(ambient,sun);
  const lamps=[];
  function lamp(x,y,z,color,power,range){
    const bulb=new T.PointLight(color,power,range,1.55);
    bulb.position.set(x,y,z);
    scene.add(bulb);lamps.push([bulb,power]);
  }
  lamp(0,2.61,barLightRow,0xffdfae,1.75,4.6);
  for(const side of [-1,1]){
    lamp(side*3.18,3.24,-1.25,0xffeed8,2.62,5.9);
    lamp(side*doorLight[0],2.68,doorLight[1],0xffd69d,1.32,2.8);
  }
  // Fade the light cast on nearby surfaces with the fixture itself.
  const glows=new Map(),emission=new Map();
  scene.traverse(o=>{
    const m=o.material;
    if(o.userData.pass&&m?.blending===T.AdditiveBlending)glows.set(m,m.opacity);
    if(m?.emissive?.getHex())emission.set(m,m.emissiveIntensity);
  });
  return (level,strips)=>{
    ambient.intensity=1.76*level;sun.intensity=1.69*level;
    for(const [lamp,power] of lamps)lamp.intensity=power*strips;
    for(const [m,opacity] of glows)m.opacity=opacity*strips;
    for(const [m,power] of emission)m.emissiveIntensity=power*strips;
  };
}

export function makeLounge(T,walkthrough=false){
  const glowLevel={value:1};
  // Broad luminous ceiling, reflected strips on polished objects, local
  // falloff at the plinths and a cool pool of light by the windows.
  function finish(shader){
    shader.uniforms.glowLevel=glowLevel;
    shader.vertexShader='varying vec3 world;\n'+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\nworld=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader='uniform float glowLevel; varying vec3 world;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float h=world.y;
      float rim=1.-max(dot(normalize(vViewPosition),normal),0.);
      float bar=1.-smoothstep(1.85,2.65,abs(world.x));
      float back=smoothstep(2.65,4.8,world.z);
      float bay=smoothstep(2.4,4.2,-world.z);
      float x=abs(world.x);
      float wing=smoothstep(2.4,3.2,x)*smoothstep(1.5,2.7,world.z);
      float jamb=abs(4.56+.0667*(world.z-1.64)-x);
      float corner=min(jamb,abs(4.32-.088*(x-3.26)-world.z));
      float post=abs(mod(x,4.62)-2.31);
      float lintel=exp(-5.*abs(h-3.08));
      // Light falls off under the window heads, at each upright, and
      // inside the two entrance alcoves.
      outgoingLight*=1.-bay*(.48*lintel+.24*exp(-5.*post));
      outgoingLight*=1.-wing*(.24*exp(-6.*corner)+.37*smoothstep(1.97,2.65,h));
      outgoingLight*=.73+.27*smoothstep(0.,.48,min(h,abs(3.61-h)));
      outgoingLight+=diffuseColor.rgb*glowLevel*(vec3(.072,.099,.15)*bay+vec3(.38,.29,.18)*bar*back*exp(-2.5*abs(h-2.25)));
      float sillLight=exp(-3.*abs(h-.88))*exp(-2.*post)*bay;
      outgoingLight+=glowLevel*diffuseColor.rgb*vec3(1.18,.84,.42)*sillLight;
      // Keep the foot of the hull and the upholstery in contact with
      // the carpet. Let the ceiling fixtures catch the upper reveals.
      float toe=max(0.,world.z+3.58-.0104*x*x);
      outgoingLight*=1.-.49*bay*exp(-7.*(toe+abs(h-.254)));
      outgoingLight+=glowLevel*diffuseColor.rgb*vec3(.28,.225,.137)*bay*lintel*exp(-.86*abs(world.z+4.35));
      float bench=smoothstep(5.,6.18,abs(world.x))*smoothstep(.72,2.91,h);
      outgoingLight+=diffuseColor.rgb*glowLevel*bench*vec3(.46,.44,.39);
      if(roughness>.8)outgoingLight+=.085*sqrt(diffuse)*rim*rim;
      if(roughness<.56){
        vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        float bands=smoothstep(.28,.61,r.y)+1.8*exp(-64.*abs(.23-abs(r.x)))+.88*exp(-29.*abs(.12-r.y));
        float pane=1.-smoothstep(.02,.19,abs(r.y+.21));
        bands+=metalness*(.65*pane+1.24*exp(-95.*abs(.67-abs(r.z))));
        outgoingLight+=glowLevel*(.57-roughness)*(.14+metalness*1.12+.52*rim*rim)*vec3(1.,.95,.84)*bands;
      }
      #include <opaque_fragment>`);
  }
  const s=makeSceneStudio(T,finish);
  const {scene,group,mesh,box,patch,basic,mat,extrude,texture,random,pi,tau,batch,palette}=s;
  const shell=group(scene),roof=group(scene),furniture=group(scene),sky=group(scene);
  const wall=mat(0xd0b796,.78,palette.cream.map,{side:T.DoubleSide}),trim=mat(0xa28c76,.58,null,{side:T.DoubleSide});
  const edge=mat(0x665345,.45),steel=mat(0xbeb6a4,.21,null,{metalness:.77,side:T.DoubleSide});
  const blue=basic(0xacf1ff,null,{side:T.DoubleSide}),warm=basic(0xffefbc),ivory=basic(0xfff9df);
  const tableLight=basic(0xfffef2,texture(256,256,(c,w,h)=>{
    c.fillStyle='#bab09c';c.fillRect(0,0,w,h);
    for(let i=0;i<23;i++){
      c.beginPath();c.roundRect(i,i,w-2*i,h-2*i,30-i);
      c.fillStyle=i<6?'#fffbe53c':'#ffffff1e';c.fill();
    }
  }));
  const opal=basic(0xfffce7,texture(4,128,(c,w,h)=>{
    s.gradient(c,w,h,[[0,'#fff1bd'],[.33,'#fffef0'],[.57,'#fff9da'],[1,'#c9a883']]);
  }));
  const cream=basic(0xf5eecf,null,{side:T.DoubleSide}),light=basic(0xfffce8,null,{side:T.DoubleSide});
  const pile=loungeFabric(s);
  const carpet=mat(0xdcdad5,.95,pile,{bumpMap:palette.carpet.map,bumpScale:.00062,side:T.DoubleSide});
  const emerald=basic(0xffffff,texture(8,128,(c,w,h)=>{
    s.gradient(c,w,h,[[0,'#77714d'],[.25,'#1b8155'],[.49,'#25e692'],[.66,'#0a9451'],[1,'#053529']]);
  }),{side:T.DoubleSide});
  // Give each reflector the same falloff. A single light source in
  // the row illuminates the counter and the relief behind it.
  const well=basic(0xffffff,texture(8,128,(c,w,h)=>{
    s.gradient(c,w,h,[[0,'#fff0ba'],[.32,'#f4cd94'],[.91,'#966947'],[1,'#59422d']]);
  }),{side:T.DoubleSide});
  const mats={emerald,wall,trim,steel,edge,warm,ivory,cream,blue,light,pile,tableLight,opal,well};
  // Filtered star texture on one distant sphere. A single sky keeps the
  // constellations continuous through the nine recessed window openings.
  const stars=texture(4096,2048,(c,w,h)=>{
    c.fillStyle='#030614';c.fillRect(0,0,w,h);
    const colors=['#a5bbef','#ffdda9','#fff9e3','#fff','#c0d3ff'];
    for(let i=0;i<126000;i++){
      const x=random()*w,y=random()*h,r=.24+random()**4*1.28;
      c.globalAlpha=.28+random()*.72;c.fillStyle=colors[i%5];
      c.beginPath();c.arc(x,y,r,0,tau);c.fill();
      if(i%91===0){
        const fill=c.createRadialGradient(x,y,.01,x,y,r*5);
        fill.addColorStop(0,'#fff');fill.addColorStop(.24,'#a2c7ff88');fill.addColorStop(1,'#90bcff00');
        c.fillStyle=fill;c.fillRect(x-r*5,y-r*5,r*10,r*10);
      }
    }
  });
  mesh(sky,new T.SphereGeometry(28,96,48),basic(0xffffff,stars,{side:T.BackSide}));
  function slab(g,path,y,m){
    const shape=new T.Shape(path.map(([x,z])=>new T.Vector2(x,-z)));
    const geo=new T.ShapeGeometry(shape);
    const {uv,position:p}=geo.attributes;
    for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/1.45,p.getY(i)/1.45);
    geo.rotateX(-pi/2);return mesh(g,geo,m,0,y,0);
  }
  slab(shell,perimeter,0,carpet);
  // Two carpeted bullnoses with a recessed blue diffuser under each one.
  const apron=steps.map(([x,z])=>[x*.991,z+.274]);
  const leftBench=benchOutline.map(([x,z])=>[-x,z]),rightBench=benchOutline.slice().reverse();
  const halo=basic(0x5adfff,texture(8,128,(c,w,h)=>s.gradient(c,w,h,[[0,'#ffffffdd'],[1,'#ffffff00']])),
    {transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
  // A lamp gradient ends at the edge of its surface. Wrapping it would
  // repeat the bright side as a thin line along the dark edge.
  for(const m of [halo,well,opal,emerald])m.map.wrapT=T.ClampToEdgeWrapping;
  for(const [i,path] of [apron,steps].entries()){
    const y=i*rise/2;
    slab(shell,[[6.94,-3.63],[-6.94,-3.63],...leftBench,...path,...rightBench],y+rise/2,carpet);
    function strip(m,a,b,d,e){
      patch(shell,m,path.length-1,1,(u,v)=>{
        const [x,z]=path[Math.round(u*(path.length-1))];
        return [x,y+a+(b-a)*v,z+d+(e-d)*v];
      });
    }
    strip(blue,0,.066,-.022,-.022);
    strip(trim,.066,.085,-.022,.006);
    strip(carpet,.085,.118,.006,.006);
    strip(carpet,.118,rise/2,.006,0);
    strip(halo,.002,.002,.239,-.022);
  }
  // A faint reflection of each bay's overhead panel in the curved glass.
  // Reflect only the fixture, so the star field remains continuous.
  const glazing=basic(0xd6ddff,null,{transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  glazing.onBeforeCompile=shader=>{
    shader.uniforms.glowLevel=glowLevel;
    const varyings='varying vec3 panePoint, paneNormal;\n';
    shader.vertexShader=varyings+shader.vertexShader.replace('#include <project_vertex>',`
      panePoint=(modelMatrix*vec4(position,1.)).xyz;
      paneNormal=mat3(modelMatrix)*normal;
      #include <project_vertex>`);
    shader.fragmentShader=varyings+'uniform float glowLevel;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 eye=normalize(panePoint-cameraPosition), n=normalize(paneNormal);
      vec3 ray=reflect(eye,n);
      vec3 ceiling=panePoint+ray*(3.08-panePoint.y)/max(.01,ray.y);
      float bay=4.62*floor(panePoint.x/4.62+.5);
      float lx=ceiling.x-bay;
      float lz=ceiling.z+4.393-.0104*bay*bay-.0208*bay*lx;
      float panel=(1.-smoothstep(1.2,1.42,abs(lx)))*(1.-smoothstep(.52,.73,abs(lz)));
      float rim=1.-abs(dot(n,eye));
      diffuseColor.a=glowLevel*(.014+.084*rim*rim+.066*panel*smoothstep(0.,.15,ray.y));
      #include <opaque_fragment>`);
  };
  // Build the wall as short strips between the panes. A single triangulated
  // sheet with nine holes would put long chords across the curved glass.
  function pane(g,x,width,left,right){
    const lo=.868,hi=2.966,r=.155,n=10;
    function border(inset,depth){
      const a=width/2-inset,b=r-inset*.56,top=hi-inset,bottom=lo+inset;
      const profile=[];
      function corner(y,angle){
        for(let i=0;i<=n;i++){
          const t=angle+pi*i/(2*n);
          profile.push([a-b+b*Math.cos(t),y+b*Math.sin(t),depth]);
        }
      }
      corner(bottom+b,-pi/2);
      for(let i=1;i<40;i++)profile.push([a,bottom+b+(top-bottom-2*b)*i/40,depth]);
      corner(top-b,0);
      const path=profile.map(([d,y])=>[x+d,y,depth]);
      for(let i=1;i<=16;i++)path.push([x+(a-b)*(1-i/8),top,depth]);
      for(const [d,y] of profile.slice(0,-1).reverse())path.push([x-d,y,depth]);
      for(let i=1;i<=16;i++)path.push([x+(a-b)*(i/8-1),bottom,depth]);
      return {path,profile};
    }
    function surface(m,cols,rows,point){
      const o=patch(g,m,cols,rows,(u,v)=>{
        const [a,y,d=0]=point(u,v);
        return [a,y,hullZ(a,y)+d];
      });
      const {position:p,uv}=o.geometry.attributes;
      for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i),p.getY(i)-.42*p.getZ(i));
    }
    const rings=[[0,0],[.012,.006],[.026,.003],[.04,-.012],[.05,-.037],
      [.063,-.17],[.069,-.18],[.077,-.19]].map(p=>border(...p));
    surface(glazing,8,32,(u,v)=>[x+(u-.5)*(width-.09),lo+.04+(hi-lo-.08)*v,-.194]);
    const {path,profile}=rings[0];
    for(const [m,from,count] of [[wall,0,3],[trim,3,2],[wall,5,1],[edge,6,1]]){
      surface(m,path.length-1,count,(u,v)=>rings[from+Math.round(v*count)].path[Math.round(u*(path.length-1))]);
    }
    for(const side of [-1,1]){
      const end=side<0?left:right;
      surface(wall,4,profile.length-1,(u,v)=>{
        const [d,y]=profile[Math.round(v*(profile.length-1))];
        const a=x+side*d;
        return [a+(end-a)*u,y];
      });
    }
    const mid=width/2-r;
    const xs=[left,x-mid,x+mid,right];
    for(let i=0;i<3;i++){
      const point=u=>xs[i]+(xs[i+1]-xs[i])*u,cols=i===1?16:4;
      surface(wall,cols,14,(u,v)=>[point(u),.22+(.68-.22)*v]);
      surface(wall,cols,6,(u,v)=>[point(u),.68+(lo-.68)*v]);
      surface(wall,cols,6,(u,v)=>[point(u),hi+(3.16-hi)*v]);
    }
  }
  edge.side=T.DoubleSide;
  // Continue the window gallery one bay past each end brace. These short
  // glimpses are only visible through the two triangular openings.
  for(let bay=-2;bay<=2;bay++){
    const x=bay*bayWidth,outer=Math.abs(bay)===2,g=outer?roof:shell;
    pane(g,x,1.94,x-1.057,x+1.057);
    for(const sign of [-1,1]){
      const a=x+sign*1.057,b=x+sign*bayWidth/2;
      pane(g,x+sign*1.587,.887,Math.min(a,b),Math.max(a,b));
    }
    // Stop the soffit at the hull on both sides of the bend.
    patch(roof,trim,36,1,(u,v)=>{
      const a=x+bayWidth*(u-.5);
      return [a,3.082,hullZ(a,3.082)-.012+2.718*v];
    });
    const z=sill(x)-.813;
    const panels=group(roof,x,0,z,-Math.atan(.0208*x));
    box(panels,edge,0,3.077,0,2.58,.012,1.27);
    for(let j=0;j<4;j++)box(panels,warm,(j-1.5)*.633,3.065,0,.611,.014,1.215);
    if(outer){
      patch(roof,trim,32,1,(u,v)=>{
        const a=x+bayWidth*(u-.5);
        return [a,.219+2.87*v,sill(a)+.065];
      });
      const end=x+Math.sign(x)*bayWidth/2;
      patch(roof,trim,1,40,(u,v)=>{
        const y=.218+2.88*v,z=hullZ(end,y);
        return [end,y,z+(sill(end)+.07-z)*u];
      });
    }
  }
  // In a transverse section, positive local X runs out toward the stars.
  // The narrow diagonal between the cutouts climbs from the upper
  // part of the hull to the soffit, clear of the vertical post.
  for(const side of [-1,1])for(const outer of [false,true]){
    const x=side*bayWidth*(outer?1.5:.5),z=sill(x)+.178;
    const rib=new T.Shape();
    rib.moveTo(0,.224);rib.lineTo(0,3.148);
    for(let j=60;j>=0;j--){
      const y=.224+2.924*j/60;
      rib.lineTo(z-hullZ(x,y)+.035,y);
    }
    rib.closePath();
    const high=new T.Path();
    high.moveTo(.747,2.961);high.lineTo(2.14,2.961);
    high.quadraticCurveTo(2.302,2.961,2.271,2.777);
    high.quadraticCurveTo(2.158,2.232,1.944,2.011);
    high.quadraticCurveTo(1.863,1.928,1.763,2.01);
    high.lineTo(.66,2.895);high.quadraticCurveTo(.596,2.961,.747,2.961);
    const low=new T.Path();
    low.moveTo(.149,1.113);low.lineTo(.149,2.796);
    low.quadraticCurveTo(.149,2.991,.282,2.885);
    low.lineTo(1.522,1.89);low.quadraticCurveTo(1.627,1.8,1.492,1.668);
    low.lineTo(.31,.99);low.quadraticCurveTo(.149,.903,.149,1.113);
    rib.holes.push(high,low);
    const girder=extrude(shell,wall,rib,.122,0,.016);
    girder.rotation.y=pi/2;girder.position.set(x-.061,0,z);
    box(shell,wall,x,1.784,z+.031,.215,3.12,.244,.028);
    s.glow(shell,x,.826,z+.161,.31,1.48,.42,0xffe0a7);
  }
  // The substantial beams sit on the window posts. Thin transverse
  // rafters span each luminous bay and meet the sides of these beams.
  slab(roof,[[6.98,-3.535],[-6.98,-3.535],[-6.75,1.61],[-4.67,1.76],
    [-4.67,4.24],[-2.42,4.79],[2.42,4.79],[4.67,4.24],[4.67,1.76],[6.75,1.61]],3.55,cream);
  // Outer beams land partway along the angled front face of the door
  // canopies. The two inner beams continue through to the bar.
  for(const side of [-1,1])for(const outer of [false,true]){
    const x=side*(outer?outerBeamX:bayWidth/2);
    // Seat both corners of the beam inside the sloping face, allowing
    // for the width of the mouldings and the bevel.
    const [[a,b],[c,d]]=outer?doorCanopy.slice(1,3):barCanopy;
    const slope=(d-b)/(c-a);
    const end=b+slope*(Math.abs(x)-a)+Math.abs(slope)*.12+.025;
    const front=sill(x)+(outer?.383:.18);
    const g=group(roof,x,0,(front+end)/2),length=end-front;
    // Include the lower two mouldings in the height at the window.
    const bottom=outer?windowFasciaBottom+.042:2.76;
    box(g,wall,0,(3.57+bottom)/2,0,.233,3.57-bottom,length,.017);
    for(const sign of [-1,1])box(g,edge,sign*.117,bottom+.126,0,.006,.016,length);
    box(g,trim,0,bottom-.015,0,.184,.039,length,.008);
    box(g,wall,0,bottom-.036,0,.139,.012,length);
  }
  for(let bay=-1;bay<=1;bay++){
    const x=bay*bayWidth,z=sill(x)+.29;
    const fascia=group(roof,x,0,z,-Math.atan(.0208*x));
    box(fascia,wall,0,windowFasciaBottom+.507/2,0,4.681,.507,.237,.014);
    for(const depth of [-1.623,.119]){
      const length=4.412;
      const span=group(roof,x,3.473,depth);
      box(span,trim,0,0,0,length,.156,.119,.008);
      box(span,wall,0,-.079,0,length,.02,.137,.009);
    }
  }
  const leaves=walkthrough?[]:null;
  buildBar(s,{shell,roof,furniture,mats,leaves});
  furnishLounge(s,{shell,furniture,mats});
  for(const g of [roof,shell,furniture])batch(g);
  // Only the furnishings interrupt the broad overhead light. Including
  // the luminous ceiling or the sky here would shade the entire lounge.
  furniture.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.castShadow=true});
  const lighting=loungeLights(T,scene);
  return {scene,slideDoor(open){
    for(const {leaf,sign} of leaves??[])leaf.position.x=sign*.69*open;
  },prepare(plan,level,strips){
    roof.visible=sky.visible=!plan;
    lighting(level,strips);
    glowLevel.value=strips;
    for(const m of [blue,warm,cream,light,ivory,emerald,tableLight,opal,well]){
      m.userData.base??=m.color.clone();
      m.color.copy(m.userData.base).multiplyScalar(strips+.12*level*Math.max(0,1-strips));
    }
    halo.opacity=.6*strips;
  }};
}
