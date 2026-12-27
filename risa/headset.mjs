// Independent asset. Millimetres, local origin midway between the eyes,
// front is -Z. Both the turntable and the first-person take use this rig.
// All first-person views use the same eye relief and framing, even
// when the room camera uses metres and the rig uses millimetres.
export function headsetView(aspect){
  return {distance:64,fov:Math.max(54,360*Math.atan(.78/aspect)/Math.PI)};
}
export function makeRisaHeadset(T) {
  const scene=new T.Scene(), mount=new T.Group(), device=new T.Group();
  scene.add(mount);
  mount.add(device);
  const V=(...p)=>new T.Vector3(...p);
  const shell=new T.MeshPhongMaterial({color:0x8382a3, specular:0x9f9cae, shininess:52});
  const edge=new T.MeshPhongMaterial({color:0x403e59, specular:0x777792, shininess:64});
  const rubber=new T.MeshPhongMaterial({color:0x1d1d2d,specular:0x090911,shininess:12});
  const inset=new T.MeshPhongMaterial({color:0x0c0c1a,specular:0x494863,shininess:92});
  const silver=new T.MeshPhongMaterial({color:0xafadbf,specular:0xffffff,shininess:80});
  const band=new T.MeshPhongMaterial({color:0x373548,specular:0xc7bed1,shininess:52});
  const led=new T.MeshBasicMaterial();
  const glass=new T.MeshPhongMaterial({color:0xb8cee6,transparent:true,opacity:.36,
    specular:0xffffff,shininess:68,depthWrite:false});
  const glint=new T.MeshBasicMaterial({color:0xfff9ef,transparent:true,opacity:.6});
  const pieces=[shell,edge,rubber,inset,silver,band,led,glass,glint].map(m=>[m,m.opacity]);
  const make=(parent,shape,material,x=0,y=0,z=0)=>{
    const o=new T.Mesh(shape,material);
    o.position.set(x,y,z);
    parent.add(o);
    return o;
  };
  function line(g,mat,path,r) {
    const curve=new T.CatmullRomCurve3(path.map(p=>V(...p)));
    return make(g,new T.TubeGeometry(curve,44,r,12),mat);
  }
  function bead(parent,mat,x,y,z,w,h=w,d=w) {
    const o=make(parent,new T.SphereGeometry(1,32,18),mat,x,y,z);
    o.scale.set(w,h,d);
    return o;
  }
  // Each section is [z, y, half width, half height, fillet radius, bend].
  // Rotate the section around X through the elbow, keeping a flat side for
  // the lamp panel and carrying the rolled edges up into the spring sleeve.
  function casing(parent,material,sections,x=83) {
    const vertices=[],indices=[],segments=8,count=4*(segments+1);
    for(const [z,y,w,h,r,bend=0] of sections) {
      const start=vertices.length/3;
      for(let i=0;i<count;i++) {
        const k=Math.floor(i/(segments+1));
        const a=(k+(i%(segments+1))/segments)*Math.PI/2;
        const dx=(k===0||k===3?w-r:r-w)+r*Math.cos(a);
        const dy=(k<2?h-r:r-h)+r*Math.sin(a);
        vertices.push(x+dx,y+dy*Math.cos(bend),z-dy*Math.sin(bend));
        if(start) {
          const u=start+i,v=start+(i+1)%count;
          indices.push(u-count,v-count,u,v-count,v,u);
        }
      }
    }
    // Separate vertices give the end faces crisp normals.
    for(const first of [true,false]) {
      const base=vertices.length/3;
      const start=first?0:(sections.length-1)*count;
      vertices.push(...vertices.slice(3*start,3*(start+count)));
      for(let i=1;i<count-1;i++) {
        if(first) indices.push(base,base+i+1,base+i);
        else indices.push(base,base+i,base+i+1);
      }
    }
    const shape=new T.BufferGeometry();
    shape.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    shape.setIndex(indices);
    shape.computeVertexNormals();
    return make(parent,shape,material);
  }
  const upright=Math.PI/2, rear=92;
  // Thin flattened spring, just behind the ears, with a polished leading edge.
  const crown=make(device,new T.TorusGeometry(83,1.2,20,128,Math.PI),band,0,33,rear);
  crown.scale.z=2.15;
  crown.rotation.x=.055;
  const trim=make(device,new T.TorusGeometry(83,.27,8,128,Math.PI),silver,0,33,rear-2.49);
  trim.rotation.x=crown.rotation.x;

  function temple(g) {
    // A split nose around the clear arm, with the dark socket visible in the gap.
    casing(g,inset,[[15,0,5.1,2.4,1.5],[18,0,7.1,2.3,1.5],[28,0,7.94,1.16,.95],
      [30,0,7.94,.8,.78],[31,0,7.94,.18,.17]]);
    for(const sign of [-1,1]) {
      casing(g,shell,[[15,3.1*sign,5.6,1,.9],[15.3,3.32*sign,6.2,1.33,1.25],
        [16,3.6*sign,6.8,1.7,1.6],[18,3.81*sign,7.4,1.98,1.9],
        [21,3.85*sign,7.78,2.35,2.24],[25,3.86*sign,7.96,2.76,2.6],
        [30,3.48*sign,8,3.43,3.2],[32.3,3.5*sign,8,3.49,3.25]]);
    }
    // Narrow recessed joints delimit the panel on both sides of the indicator.
    for(const z of [32.3,59.3])
      casing(g,edge,[[z,0,7.82,6.83,3.1],[z+.7,0,7.82,6.83,3.1]]);
    casing(g,shell,[[33,0,7.88,6.88,3.1],[33.2,0,8,7,3.1],
      [59.1,0,8,7,3.1],[59.3,0,7.88,6.88,3.1]]);
    // Place the recessed seam just behind the trailing edge of the band.
    const seam=rear+5.65;
    casing(g,shell,[[60,0,8,7,3.1],[68,0,7.9,6.78,3.2],[78,0,7.37,6.48,3.48],
      [89,0,6.97,6.09,3.58],[seam-.2,.11,6.64,5.78,3.35],[seam,.11,6.52,5.66,3.23]]);
    casing(g,edge,[[seam,.11,6.44,5.58,3.15],[seam+.7,.12,6.41,5.55,3.12]]);
    casing(g,shell,[[seam+.7,.12,6.49,5.63,3.2],[seam+.9,.12,6.6,5.74,3.31],
      [104,.2,6.43,5.59,3.1],
      [108.25,.2,6.35,5.54,3],[108.78,.2,6.17,5.36,2.82],[109,.2,5.64,4.83,2.29]]);
    // Trace the forward arc with horizontal slices. The rear edge can now
    // meet the temple almost vertically, independent of the front radius.
    const elbow=[[rear-8,4,5.45,12.95,3.5,upright]];
    for(let i=0;i<=18;i++) {
      const f=i/18,a=f*upright;
      const radius=15.4-(5.08-.38*f);
      const front=rear-15.4+radius*Math.sin(a), back=rear+4.7+.25*(1-f);
      elbow.push([(front+back)/2,16-radius*Math.cos(a),5.45-1.75*f,(back-front)/2,3.5-.6*f,upright]);
    }
    elbow.push([rear,27,3.3,4.46,2.8,upright],[rear,31,3.1,4.3,2.7,upright]);
    casing(g,shell,elbow);
    casing(g,silver,[[rear,31,3.1,4.3,2.7,upright],[rear,32.1,3.1,4.3,2.7,upright]]);
    casing(g,edge,[[rear,32.1,3.05,4.25,2.7,upright],[rear+.2,39,2.45,3.5,2.3,upright],
      [rear+.27,39.5,2,3.2,1.9,upright]]);
    // Soft inner contact pad following the taper of the housing.
    casing(g,rubber,[[24,-1,.5,2,.45],[25,-1,2.1,4,2],[27,-1,3.1,5.27,3],
      [31,-1,3.95,6.3,3.9],[42,-1,4.6,7,4.5],[63,-1,4.6,7,4.5],
      [73,-1,3.95,6.25,3.9],[77,-.7,3,5.01,2.95],[79,-.4,1.95,3.6,1.9],
      [80,0,.5,2,.45]],74);

    // On the outside face, panel-local +X points forward (-Z).
    const triangle=new T.Shape();
    triangle.moveTo(-35,3.43);
    triangle.quadraticCurveTo(-35,6.1,-37.85,4.85);
    triangle.lineTo(-55.1,-2.02);
    triangle.bezierCurveTo(-57.55,-3.02,-57.26,-5,-54.53,-5);
    triangle.lineTo(-37.65,-5);
    triangle.quadraticCurveTo(-35,-5,-35,-2.55);
    triangle.closePath();
    for(const [mat,x,bevel] of [[edge,90.91,.53],[inset,91.15,.13]]) {
      const cover=new T.ExtrudeGeometry(triangle,{depth:.12,curveSegments:10,
        bevelSize:bevel,bevelThickness:.15,bevelSegments:4});
      make(g,cover,mat,x).rotation.y=upright;
    }
    make(g,new T.TorusGeometry(2.14,.27,12,48),edge,91.52,-1.65,39).rotation.y=upright;
    bead(g,led,91.53,-1.65,39,.59,1.93,1.93);
    bead(g,glint,92.07,-.94,38.41,.12,.29,.35);
  }

  const tipCanvas=document.createElement('canvas');
  tipCanvas.width=tipCanvas.height=96;
  const c=tipCanvas.getContext('2d'), spot=c.createRadialGradient(48,48,1,48,48,48);
  for(const [p,color] of [[0,'#fff7de'],[.08,'#ff9487'],[.24,'#ff3232ab'],[.56,'#ed0c0c46'],[1,'#ed080800']])
    spot.addColorStop(p,color);
  c.fillStyle=spot;
  c.fillRect(0,0,96,96);
  const lensMap=new T.CanvasTexture(tipCanvas);
  const flare=new T.SpriteMaterial({map:lensMap,blending:T.AdditiveBlending,depthWrite:false,transparent:true});
  const hot=new T.MeshBasicMaterial({color:0xff332d,transparent:true,depthWrite:false});
  const haze=new T.MeshBasicMaterial({color:0xff1208,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
  const optics=[];
  for(const side of [-1,1]) {
    const g=new T.Group();
    g.scale.x=side;
    device.add(g);
    temple(g);
    const hinge=new T.Group();
    g.add(hinge);
    const emitter=new T.Group();
    g.add(emitter);
    make(emitter,new T.CylinderGeometry(1.92,1.72,4.8,32),silver,0,0,.4).rotation.x=upright;
    make(emitter,new T.CylinderGeometry(1.8,1.92,1.2,32),inset,0,0,3.4).rotation.x=upright;
    make(emitter,new T.TorusGeometry(1.52,.21,10,32),silver,0,0,3.97);
    bead(emitter,hot,0,0,4,1.31,1.31,.54);
    const eye=V(31.5,0,0);
    const beam=new T.Group();
    g.add(beam);
    for(const [material,r] of [[hot,.48],[haze,1.86],[haze,3.49]])
      make(beam,new T.CylinderGeometry(r,r*.33,1,24),material,0,.5,0);
    const glows=[14,18].map(w=>{
      const sp=new T.Sprite(flare); sp.scale.setScalar(w); g.add(sp); return sp;
    });
    optics.push({hinge,emitter,beam,glows,eye});
  }
  // The two blooms start at the projected eye positions. Measure distance in
  // screen heights, then expand to the farthest corner even on a portrait view.
  const exposure=new T.ShaderMaterial({
    transparent:true,depthTest:false,depthWrite:false,
    uniforms:{spread:{value:0},intensity:{value:0},eyeX:{value:0}},
    vertexShader:`
      varying vec2 screen;
      varying float aspect;
      varying float eye;
      uniform float eyeX;
      void main() {
        screen = position.xy;
        aspect = projectionMatrix[1][1] / projectionMatrix[0][0];
        eye = eyeX * projectionMatrix[0][0];
        gl_Position = vec4(screen, 0., 1.);
      }`,
    fragmentShader:`
      varying vec2 screen;
      varying float aspect;
      varying float eye;
      uniform float spread;
      uniform float intensity;
      void main() {
        vec2 offset = vec2((abs(screen.x) - eye) * aspect, screen.y);
        float d = length(offset);
        float reach = length(vec2(max(eye, 1. - eye) * aspect, 1.));
        float radius = mix(.06, 1.4 * reach, spread);
        float coverage = 1. - smoothstep(.72 * radius, 1.55 * radius, d);
        float halo = exp(-3.5 * d * d);
        float core = exp(-55. * d * d);
        vec3 red = vec3(.91 + .09 * halo, .014, .019)
                 + vec3(0., .12, .045) * halo + vec3(0., .25, .14) * core;
        gl_FragColor = vec4(red, coverage * intensity);
      }`
  });
  const wash=make(scene,new T.PlaneGeometry(2,2),exposure);
  wash.frustumCulled=false;
  wash.renderOrder=1000;
  let lastFit='';
  function update(controls,pose,previewCamera=null) {
    const {separation,elevation,power}=controls;
    const fit=separation+','+elevation;
    for(const {hinge,emitter,beam,glows,eye} of optics) {
      if(lastFit!==fit) {
        for(const o of hinge.children) o.geometry.dispose();
        hinge.clear();
        const x=separation/2;
        const path=[[83,0,16],[82,0,11],[78,elevation*.16,3],[x+13,elevation,-55],
          [x+5,elevation,-65],[x,elevation,-66],[x,elevation,-61]];
        line(hinge,glass,path,1.65);
        line(hinge,glint,path.map(([u,v,w])=>[u,v+1.19,w]),.31);
        line(hinge,edge,path.slice(0,2),2.06);
        emitter.position.set(x,elevation,-61);
        emitter.quaternion.setFromUnitVectors(V(0,0,1),eye.clone().sub(emitter.position).normalize());
        beam.position.copy(emitter.position).lerp(eye,.068);
        beam.quaternion.setFromUnitVectors(V(0,1,0),eye.clone().sub(beam.position).normalize());
        glows[0].position.copy(beam.position);
      }
      beam.scale.y=beam.position.distanceTo(eye)*pose.ray;
      glows[1].position.copy(beam.position).lerp(eye,pose.ray);
      glows[1].visible=pose.ray>.01;
      beam.visible=pose.ray>.01;
    }
    lastFit=fit;
    led.color.set(0x394534).lerp(new T.Color(0xe4ff70),pose.light);
    hot.opacity=pose.glow*power*.0096;
    haze.opacity=pose.glow*power*.0014;
    flare.opacity=pose.glow*power*.009;
    for(const [material,base] of pieces) {
      material.opacity=base*pose.opacity;
      material.transparent=material.opacity<1;
      material.depthWrite=!material.transparent;
    }
    mount.visible=pose.opacity>.001;
    wash.visible=!!previewCamera && pose.red>0 && power>0;
    if(wash.visible) {
      exposure.uniforms.eyeX.value=optics[0].eye.x/previewCamera.position.z;
      exposure.uniforms.spread.value=pose.spread;
      exposure.uniforms.intensity.value=pose.red*Math.min(1,power/90);
    }
  }
  const fill=new T.HemisphereLight(0xfff8ee,0xb9add6,1.46);
  scene.add(fill);
  for(const [x,y,z,color] of [[-2,4,-3,0xfff4ee],[1,2,3,0xbdbbff],[3,1,-2,0xffdac6]]) {
    const key=new T.DirectionalLight(color,1.46);
    key.position.set(x,y,z); scene.add(key);
  }
  return { scene, mount, update };
}
