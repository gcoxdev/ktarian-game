// Local modelling tools. All textures, including the art and displays, are
// generated once on load. No images or fonts need to be fetched.
export function makeSceneStudio(T,finish) {
  let seed=3427;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const pi=Math.PI,tau=2*pi;
  const scene=new T.Scene(), items=new Map();
  const v=(x,y,z)=>new T.Vector3(x,y,z);
  function group(parent,x=0,y=0,z=0,yaw=0) {
    const g=new T.Group();
    parent.add(g);g.position.set(x,y,z);g.rotation.y=yaw;
    return g;
  }
  function item(name,x,y,z,yaw=0) {
    const root=group(scene,x,y,z,yaw);
    root.name=name;
    items.set(name,{root,yaw,home:root.position.clone()});
    return root;
  }
  function texture(w,h,paint,repeat=1) {
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    paint(canvas.getContext('2d'),w,h);
    const tex=new T.CanvasTexture(canvas);
    tex.colorSpace=T.SRGBColorSpace;
    tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(repeat,repeat);
    tex.anisotropy=4;
    return tex;
  }
  function gradient(c,w,h,colors,horizontal=false) {
    const fill=c.createLinearGradient(0,0,horizontal?w:0,horizontal?0:h);
    for(const [n,color] of colors) fill.addColorStop(n,color);
    c.fillStyle=fill;c.fillRect(0,0,w,h);
  }
  function grain(c,w,h,amount,thread=0) {
    const im=c.getImageData(0,0,w,h);
    for(let i=0;i<w*h;i++){
      const diff=amount*(random()-.5)+thread*((i%3===0?1:0)+(Math.floor(i/w)%3===0?1:0)-1);
      for(let j=0;j<3;j++) im.data[4*i+j]+=diff;
    }
    c.putImageData(im,0,0);
  }
  const noise=(level,weave=0)=>texture(384,384,(c,w,h)=>{
    c.fillStyle='#e8e6e6';c.fillRect(0,0,w,h);
    grain(c,w,h,level,weave);
  });
  const wallSkin=noise(18,4),pique=noise(43,17),pile=noise(78,12);
  const pool=texture(128,128,(c,w,h)=>{
    const fill=c.createRadialGradient(64,64,1,64,64,64);
    for(const [f,color] of [[0,'#fff'],[.32,'#ffffffc0'],[.6,'#ffffff53'],[1,'#ffffff00']])fill.addColorStop(f,color);
    c.fillStyle=fill;c.fillRect(0,0,w,h);
  });
  const footprint=texture(128,128,(c,w,h)=>{
    for(let i=0;i<30;i++) {
      c.fillStyle='rgba(255,255,255,'+(.085*i/30)+')';
      c.beginPath();c.roundRect(i,i,w-2*i,h-2*i,18);c.fill();
    }
  });
  const mat=(color,roughness=.78,map=null,options={})=>new T.MeshStandardMaterial({color,roughness,map,...options});
  const basic=(color,map=null,opts={})=>new T.MeshBasicMaterial({color,map,...opts});
  const textile=color=>mat(color,.88,pique,{bumpMap:pique,bumpScale:.00145});
  const palette={
    bronze:mat(0xb39e81,.36,null,{metalness:.43}),
    trim:mat(0xceba9f,.42,null,{metalness:.25}),
    groove:mat(0x473739,.54),
    cream:mat(0xe6ceb1,.76,wallSkin),sand:mat(0xbfa992,.75,wallSkin),
    lining:mat(0xb8a28d,.69,wallSkin),plum:mat(0x654854),dark:mat(0x2a202a),seal:mat(0x17131b),
    carpet:mat(0x833f51,.96,pile,{bumpMap:pile,bumpScale:.0026}),
    shell:mat(0xf4e5d6,.34), ash:mat(0x9b8f93,.53),
    steel:mat(0xcfcacf,.29,null,{metalness:.56}), gold:mat(0xe2ab6c,.27,null,{metalness:.55}),
    pewter:mat(0x777584,.32,null,{metalness:.46}), black:mat(0x17121c,.21,null,{metalness:.2}),
    glass:mat(0x847581,.16,null,{transparent:true,opacity:.26,side:T.DoubleSide,depthWrite:false}),
    lamp:basic(0xfff1d9), strip:basic(0xffcd91)
  };
  function mesh(g,geo,m,x=0,y=0,z=0) {
    const o=new T.Mesh(geo,m);
    if(m.isMeshStandardMaterial) {
      if(finish)m.onBeforeCompile=finish;
      o.receiveShadow=true;
    }
    o.position.set(x,y,z);
    g.add(o);return o;
  }
  function box(g,m,x,y,z,w,h,d,r=0) {
    // Odd segment counts leave one uninterrupted quad across the flat
    // face. Reserve the extra vertices for the highlight around the fillet.
    const steps=r>=.075?9:r>=.026?7:r>=.009?4:r?2:0;
    const n=2*steps+1,geo=new T.BoxGeometry(w,h,d,n,n,n);
    const {position:p,normal,uv}=geo.attributes;
    const common=m.map===wallSkin||m.map===pile||m.map===pique;
    if(common||r) {
      const a=v(w,h,d).multiplyScalar(.5);
      const radius=Math.min(r,a.x,a.y,a.z);
      const core=a.clone().subScalar(radius),neg=core.clone().negate();
      for(let i=0;i<p.count;i++) {
        const pt=v().fromBufferAttribute(p,i);
        const side=normal.getX(i),cap=normal.getY(i);
        if(radius){
          for(const k of ['x','y','z']){
            const t=Math.max(0,(n*Math.abs(pt[k])/a[k]-1)/(n-1));
            pt[k]=Math.sign(pt[k])*(core[k]+radius*Math.tan(pi/4*t));
          }
          const center=pt.clone().clamp(neg,core);
          const dir=pt.sub(center).normalize();
          normal.setXYZ(i,dir.x,dir.y,dir.z);
          center.addScaledVector(dir,radius);
          pt.copy(center);
          p.setXYZ(i,pt.x,pt.y,pt.z);
        }
        if(common)uv.setXY(i,side?pt.z:pt.x,cap?pt.z:pt.y);
      }
    }
    return mesh(g,geo,m,x,y,z);
  }
  const plane=(g,m,x,y,z,w,h)=>mesh(g,new T.PlaneGeometry(w,h),m,x,y,z);
  function ball(g,m,x,y,z,a,b=a,c=a) {
    const radius=Math.max(a,b,c);
    const sides=radius<.012?12:radius<.041?24:radius<.1?36:60;
    const o=mesh(g,new T.SphereGeometry(1,sides,sides/2),m,x,y,z);
    o.scale.set(a,b,c);return o;
  }
  const sides=r=>r>.44?144:r>.18?112:r>.08?80:r>.03?48:r>.01?28:16;
  const cylinder=(g,m,x,y,z,r,h,rt=r)=>mesh(g,new T.CylinderGeometry(rt,r,h,sides(Math.max(rt,r))),m,x,y,z);
  function lathe(g,m,x,y,z,profile) {
    return mesh(g,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),sides(Math.max(...profile.map(p=>p[0])))),m,x,y,z);
  }
  function tube(g,m,r,points,closed=false,n=20) {
    const curve=new T.CatmullRomCurve3(points.map(p=>v(...p)),closed);
    return mesh(g,new T.TubeGeometry(curve,r>.024?Math.max(n,64):n,r,r>.024?28:r>.009?18:8,closed),m);
  }
  function rod(g,m,r,a,b) {
    const start=v(...a),end=v(...b),center=end.clone().lerp(start,.5);
    const o=mesh(g,new T.CylinderGeometry(r,r,start.distanceTo(end),sides(r)),m,...center.toArray());
    o.quaternion.setFromUnitVectors(v(0,1,0),end.sub(start).normalize());
    return o;
  }
  function patch(g,m,cols,rows,point) {
    const geo=new T.PlaneGeometry(1,1,cols,rows);
    const {position,uv}=geo.attributes;
    for(let i=0;i<position.count;i++)position.setXYZ(i,...point(uv.getX(i),uv.getY(i)));
    geo.computeVertexNormals();return mesh(g,geo,m);
  }
  function rounded(x,y,w,h,r,path=new T.Shape()) {
    const l=x-w/2,b=y-h/2,t=y+h/2,k=x+w/2;
    path.moveTo(l+r,b);path.lineTo(k-r,b);path.absarc(k-r,b+r,r,-pi/2,0);
    path.lineTo(k,t-r);path.absarc(k-r,t-r,r,0,pi/2);
    path.lineTo(l+r,t);path.absarc(l+r,t-r,r,pi/2,pi);
    path.lineTo(l,b+r);path.absarc(l+r,b+r,r,pi,pi*1.5);
    path.closePath();return path;
  }
  function extrude(g,m,shape,depth,z,bevel=0) {
    const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:!!bevel,
      bevelSegments:bevel>.008?7:4,bevelSize:bevel,bevelThickness:bevel,curveSegments:28});
    return mesh(g,geo,m,0,0,z);
  }
  // Both the clipped doors and the oval grilles use the same fluted
  // moulding and raised two-piece fittings. Local +X points out of the opening.
  function frameTrim(g,w,h,oval=false) {
    function shoulder(r) {
      const x=w/2+r,top=h+r,cut=.044+(2-Math.SQRT2)*r;
      const path=new T.Shape();
      path.moveTo(-x,-.012);path.lineTo(-x,top-cut);path.lineTo(-x+cut,top);
      path.lineTo(x-cut,top);path.lineTo(x,top-cut);path.lineTo(x,-.012);
      return path;
    }
    const {trim,bronze,groove}=palette;
    for(const [outer,inner,depth,material] of [
      [.085,.001,.014,groove],[.082,.066,.022,bronze],[.063,.047,.026,trim],
      [.044,.028,.03,trim],[.026,.018,.027,bronze],[.012,.001,.035,bronze]
    ]){
      let rim;
      if(oval){
        const ring=r=>rounded(0,0,w+2*r,h+2*r,w/2+r-.0001);
        rim=ring(outer);rim.holes.push(ring(inner));
      }else{
        rim=shoulder(outer);
        for(const p of shoulder(inner).getPoints().reverse())rim.lineTo(p.x,p.y);
        rim.closePath();
      }
      extrude(g,material,rim,depth+.006,-.006,.0013);
    }
    function fitting(x,y,angle){
      const mount=group(g,x,y,.032);
      mount.rotation.z=angle;
      function trapezoid(inner,outer,wide,narrow,z,depth,material){
        const plate=new T.Shape();
        plate.moveTo(inner,-wide);plate.lineTo(outer,-narrow);
        plate.lineTo(outer,narrow);plate.lineTo(inner,wide);plate.closePath();
        extrude(mount,material,plate,depth,z,.0016);
      }
      trapezoid(-.041,.041,.094,.053,-.011,.014,bronze);
      trapezoid(-.039,.039,.089,.049,.003,.004,trim);
      // An opposing taper leaves a dark V-shaped seam with flat ends.
      trapezoid(-.038,.04,.018,.049,.007,.002,groove);
      trapezoid(-.036,.039,.013,.043,.009,.006,trim);
    }
    const positions=oval?[-.378,.378]:[.464,h-.374];
    for(const sign of [-1,1])for(const y of positions)
      fitting(sign*(w/2+.043),y,sign<0?pi:0);
    if(!oval)fitting(0,h+.043,pi/2);
  }
  const shades=new Map();
  function shadow(g,x,y,z,w,d,a=.68,square=false) {
    const k=a+'-'+square;
    if(!shades.has(k)) shades.set(k,basic(0x130d1b,square?footprint:pool,{transparent:true,opacity:a,depthWrite:false}));
    const o=plane(g,shades.get(k),x,y,z,w,d);o.rotation.x=-pi/2;
    o.userData.pass=true;return o;
  }
  function glow(g,x,y,z,w,h,a=.4,color=0xffb766) {
    const o=plane(g,basic(color,pool,{transparent:true,opacity:a,blending:T.AdditiveBlending,depthWrite:false}),x,y,z,w,h);
    o.userData.pass=true;return o;
  }
  // Merge static parts per material within each editable root. Keep moving
  // parts, glass and the soft contact shadows separate.
  function batch(root){
    const groups=new Map();
    root.updateWorldMatrix(true,true);
    const inv=root.matrixWorld.clone().invert();
    root.traverseVisible(o=>{
      if(!o.isMesh||o.material.transparent||o.userData.keep) return;
      if(!groups.has(o.material)) groups.set(o.material,[]);
      groups.get(o.material).push(o);
    });
    for(const [m,parts] of groups) {
      if(parts.length<2) continue;
      const geo=new T.BufferGeometry(),indices=[];
      const count=parts.reduce((s,o)=>s+o.geometry.attributes.position.count,0);
      for(const [key,stride] of [['position',3],['normal',3],['uv',2]])
        geo.setAttribute(key,new T.BufferAttribute(new Float32Array(count*stride),stride));
      let start=0;
      for(const o of parts) {
        const src=o.geometry;
        src.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));
        for(const [key,attr] of Object.entries(geo.attributes)) attr.array.set(src.attributes[key].array,start*attr.itemSize);
        if(src.index) for(const i of src.index.array) indices.push(i+start);
        else for(let i=0;i<src.attributes.position.count;i++) indices.push(i+start);
        start+=src.attributes.position.count;
        src.dispose();o.removeFromParent();
      }
      geo.setIndex(indices);mesh(root,geo,m);
    }
  }
  return {T,scene,items,palette,random,v,pi,tau,mat,basic,textile,texture,gradient,grain,
    group,item,mesh,box,plane,ball,cylinder,lathe,tube,rod,patch,rounded,extrude,frameTrim,shadow,glow,batch};
}
