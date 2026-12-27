// The whole arrangement moves with the original table in saved room layouts.
// Local +X is right in the opening shot, +Z is the near edge.
export function makeRisaTable(T,m,greens,{item,group,mesh,cylinder,ball,tube,patch,turned,shadow,exposure}) {
  const {mat,teak,walnut,cane,bronze,stucco,random}=m;
  const table=item('Round table',.165,0,-1.023);
  const pi=Math.PI;
  const dark=mat(0x583229,walnut.map,{roughness:.42});
  const sand=mat(0xdfc5a0,stucco,{roughness:.48});
  const stone=mat(0x41383a,stucco,{roughness:.39});
  function ring(g,material,r,y,width) {
    mesh(g,new T.TorusGeometry(r,width,8,64),material,0,y,0).rotation.x=pi/2;
  }
  shadow(table,0,.021,0,2.389,1.93,.71);
  turned(table,dark,0,0,0,[[0,.015],[.458,.015],[.48,.021],[.493,.038],[.486,.055],[.457,.069],[0,.069]]);
  ring(table,walnut,.465,.062,.008);
  for(let j=0;j<8;j++) {
    const leg=group(table,0,0,0,j*pi/4);
    tube(leg,walnut,.025,[[.364,.057,0],[.411,.175,0],[.449,.417,0]]);
    cylinder(leg,bronze,.37,.077,0,.031,.023);
  }
  ball(table,sand,0,.24,0,.175,.174,.175);
  turned(table,teak,0,0,0,[[0,.405],[.747,.405],[.774,.419],[.803,.444],[.811,.461],[.81,.471],
    [.797,.482],[.755,.484],[.731,.477],[0,.477]]);
  ring(table,cane,.799,.467,.014);
  ring(table,walnut,.754,.483,.009);
  cylinder(table,cane,0,.484,0,.741,.014,.741,80);
  const top=group(table,0,.491,0);

  // A low, rolled stoneware planter with pebbles visible between the leaves.
  const bowl=group(top,.083,0,-.123);
  shadow(bowl,0,.001,0,1.21,1.2,.91);
  turned(bowl,sand,0,0,0,[[0,0],[.292,0],[.331,.008],[.365,.028],[.376,.046],
    [.377,.076],[.37,.091],[.354,.101],[.331,.098],[.318,.088],[.308,.052],[0,.052]]);
  cylinder(bowl,stone,0,.067,0,.317,.035);
  const pebbles=[stone,mat(0x544443,stucco,{roughness:.49}),mat(0x29242a,stucco,{roughness:.43})];
  for(let i=0;i<46;i++) {
    const a=i*2.4, r=.281*Math.sqrt((i+.5)/46);
    const pebble=ball(bowl,pebbles[i%3],r*Math.cos(a),.112-.083*r,r*Math.sin(a),
      .038+.016*random(),.021+.014*random(),.031+.019*random());
    pebble.rotation.set(random()*.5,a*3,random()*.46);
  }
  // A low rosette. The outer leaves arch over the rim while the new growth
  // stands up in the middle. Fold each blade along its midrib.
  const blades=greens.map(leaf=>{
    const blade=leaf.clone();
    blade.color.lerp(new T.Color(0xa6ac5a),.31);
    blade.emissive.set(0x18200c);
    return blade;
  });
  for(let i=0;i<30;i++) {
    const t=i/29, a=i*2.4+random()*.32;
    const branch=group(bowl,0,.105,0,a);
    const reach=.09+.39*t+random()*.074;
    const rise=.33-.39*t+random()*.075;
    const width=.027+.044*t, twist=(random()-.5)*1.5;
    patch(branch,blades[i%blades.length],6,16,(u,v)=>{
      const w=width*Math.sin(pi*v)**.65, side=(2*u-1)*w;
      return [.016+reach*v, rise*v+.67*t*v*(1-v)+.41*Math.abs(side)+side*Math.sin(twist*v),
        side*Math.cos(twist*v)+.048*twist*Math.sin(v*pi)];
    });
  }

  // A narrow-necked glass bottle on a raised wooden saucer.
  const saucer=group(top,-.53,0,.08);
  shadow(saucer,0,.002,0,.712,.71,.81);
  turned(saucer,dark,0,0,0,[[0,0],[.144,0],[.158,.015],[.16,.038],[.194,.05],
    [.254,.081],[.273,.103],[.271,.111],[.258,.115],[.202,.093],[.146,.081],[0,.081]]);
  ring(saucer,walnut,.26,.108,.006);
  cylinder(saucer,teak,0,.091,0,.102,.02,.084);
  // Reflect the diffuser edges without a second pass over the room.
  const glass=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{risaLevels:{value:exposure}},
    vertexShader:`
      varying vec3 eye, surface;
      void main() {
        vec4 p = modelViewMatrix * vec4(position,1.);
        surface = normalMatrix * normal;
        eye = -p.xyz;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader:`
      varying vec3 eye, surface;
      uniform vec2 risaLevels;
      void main() {
        vec3 n = normalize(surface), v = normalize(eye);
        float edge = pow(1.-clamp(dot(n,v),0.,1.),2.5);
        vec3 r = reflect(-v,n) * mat3(viewMatrix);
        float streak = 1.-smoothstep(.01,.13,abs(abs(r.x)-.65));
        streak *= .34+.66*smoothstep(-.15,.85,r.y);
        vec3 reflection = (vec3(.75,.82,.86)+.82*streak)*risaLevels.x;
        gl_FragColor = vec4(reflection, .115+.46*edge+.42*streak);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const edge=mat(0xe9e2d4,null,{transparent:true,opacity:.59,roughness:.11,depthWrite:false});
  turned(saucer,glass,0,.101,0,[[0,0],[.054,0],[.063,.003],[.068,.012],[.069,.034],
    [.068,.129],[.066,.151],[.061,.173],[.049,.197],[.035,.22],[.03,.235],
    [.029,.251],[.029,.309],[.035,.316],[.035,.324],[.032,.328],[.026,.328],
    [.025,.322],[.025,.249],[.027,.232],[.031,.218],[.046,.195],[.057,.17],
    [.063,.146],[.064,.025],[.058,.019],[0,.018]]);
  ring(saucer,edge,.031,.427,.0036);
  ring(saucer,edge,.066,.114,.003);

  // Small floral offering near the camera.
  const dish=group(top,-.012,0,.475);
  dish.scale.z=.66;
  shadow(dish,0,.001,0,.63,.62,.73);
  turned(dish,walnut,0,0,0,[[0,0],[.144,0],[.212,.023],[.238,.04],[.229,.048],[.177,.029],[0,.016]]);
  ring(dish,bronze,.23,.043,.005);
  for(const [x,z,s] of [[-.127,.02,.68],[.109,-.044,.86],[-.024,.018,1]]) {
    const flower=group(dish,x,.028,z,x*5);
    flower.scale.set(s,s,s*1.3);
    for(let i=0;i<5;i++) {
      const petal=group(flower,0,0,0,i*2*pi/5);
      ball(petal,0xffebbd,.043,.021,0,.048,.012,.025).rotation.z=.35;
    }
    ball(flower,0xefad45,0,.018,0,.027,.022,.027);
  }

  // A carved horga'hn with an open diamond pedestal and paired temple pegs.
  const idol=group(top,.572,0,.15,-.45);
  idol.scale.setScalar(1.08);
  shadow(idol,0,.001,0,.26,.26,.76);
  const relief=mat(0xa5704c,walnut.map,{roughness:.56});
  turned(idol,dark,0,0,0,[[0,0],[.053,0],[.057,.007],[.038,.033],[.039,.041],[.031,.048],[0,.048]]);
  ring(idol,relief,.036,.039,.003);
  for(const side of [-1,1]) {
    const limb=group(idol,0,0,0,side<0?pi:0);
    tube(limb,dark,.014,[[.012,.041,0],[.041,.079,0],[.045,.09,0],[.016,.119,0],[.009,.15,0]]);
    tube(limb,dark,.011,[[0,.157,0],[.04,.155,0],[.043,.13,0]]);
    for(const [y,slope] of [[.238,0],[.194,.31]])
      cylinder(limb,dark,.054,y,0,.009,.047,.011,12).rotation.z=pi/2+slope;
  }
  const head=group(idol,0,.148,0);
  head.scale.z=.84;
  const carving=mat(0x714332,walnut.map,{roughness:.61,bumpMap:walnut.map,bumpScale:.001});
  turned(head,carving,0,0,0,[[0,0],[.026,.009],[.04,.026],[.05,.061],[.051,.096],
    [.049,.129],[.041,.154],[.03,.168],[0,.17]]);
  for(const y of [.091,.1,.11]) ring(head,relief,.05,y,.0024);
  for(const s of [-1,1]) {
    const eye=group(head,.022*s,.064,.045,.45*s);
    ball(eye,0x32191a,0,0,0,.016,.009,.002).rotation.z=.52*s;
    tube(eye,relief,.0028,[[-s*.016,.002,0],[0,.013,.001],[s*.014,.012,0]],7);
  }
  ball(head,relief,0,.069,.049,.005,.023,.005);
  return table;
}
