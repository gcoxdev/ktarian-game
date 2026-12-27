import { seededRandom } from '../game-support.mjs';

// Scene units. Dimensions are estimated from the proportions of TNG stills.
// The flat door pocket cuts across the front of a cylindrical passenger cab.
export const liftSize = {
  radius: 2.58, height: 4.65, doorHalfWidth: .98, doorHeight: 4.08,
  jambZ: 2.02, doorZ: 2.40, corridorZ: 2.72, corridorWidth: 5.30
};
export const liftTransitionSeconds = 5.4;

// Stop just past the middle of the hall. Keep the full door frame in view
// from this distance, with a little space above the lintel and below the sill.
const hallDistance = liftSize.corridorWidth * .58;
export const liftHallView = {
  y: 2.28,
  z: liftSize.corridorZ + hallDistance,
  fov: 2 * Math.atan((liftSize.height / 2 + .24) / hallDistance) * 180 / Math.PI
};

// Absolute progress keeps the walkthrough scrubber and live game in sync.
// Inside is the fraction of the walk from the corridor to the cabin.
export function liftPose(type, progress) {
  function ramp(start,end) {
    const t=Math.max(0,Math.min(1,(progress-start)/(end-start)));
    return t*t*(3-2*t);
  }
  if(type==='entry') {
    const turn=ramp(.55,.86);
    return {
      deck:11, doors:ramp(.04,.21)-ramp(.81,.98),
      inside:ramp(.19,.60), offset:turn, yaw:Math.PI*turn,
      cabinView:ramp(.74,.99), cabinLens:ramp(.19,.58)
    };
  }

  // Face the opening on the way out. Once stationary in the corridor,
  // turn to look back, then let the leaves meet and hold on the deck sign.
  return {
    deck:36, doors:ramp(.02,.17)-ramp(.815,.96),
    inside:1-ramp(.115,.50), offset:1-ramp(.115,.32),
    yaw:Math.PI*(1+ramp(.51,.795)),
    cabinView:1-ramp(.045,.30), cabinLens:1-ramp(.15,.50)
  };
}

export function createTurbolift(THREE) {
  const cab = new THREE.Group();
  const { radius, height, doorHalfWidth: half, doorHeight: top, jambZ, doorZ, corridorZ } = liftSize;
  const random = seededRandom(1136);

  function mesh(geometry, material, x = 0, y = 0, z = 0, parent = cab) {
    const item = new THREE.Mesh(geometry, material);
    item.position.set(x, y, z);
    parent.add(item);
    return item;
  }
  function box(w, h, d, x, y, z, material, parent) {
    return mesh(new THREE.BoxGeometry(w, h, d), material, x, y, z, parent);
  }
  function finish(color, roughness = .76, map = null) {
    return new THREE.MeshStandardMaterial({ color, roughness, map, side: THREE.DoubleSide });
  }
  function unlit(color, map = null) {
    return new THREE.MeshBasicMaterial({ color, map, toneMapped: false, side: THREE.DoubleSide });
  }
  function texture(width, height, paint) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    paint(canvas.getContext('2d'), width, height);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }
  function gradient(ctx, width, height, stops, across = false) {
    const fill = ctx.createLinearGradient(0, 0, across ? width : 0, across ? 0 : height);
    for (const [t, color] of stops) fill.addColorStop(t, color);
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, width, height);
  }
  // Narrow variations across the finish catch light like painted metal.
  function satin(ctx,w,h,grain=10) {
    const pixels=ctx.getImageData(0,0,w,h);
    for(let y=0;y<h;y++) {
      const brush=(random()-.5)*grain*.35;
      for(let x=0;x<w;x++) {
        const value=brush+(random()-.5)*grain;
        const i=4*(x+w*y);
        for(let c=0;c<3;c++) pixels.data[i+c]+=value;
      }
    }
    ctx.putImageData(pixels,0,0);
  }

  // Small threads and edge shading on the removable wall pads. The ceiling
  // light and the blue wash from the recesses fall off toward the floor.
  function pad(lit) {
    return unlit(0xffffff, texture(512, 320, (ctx, w, h) => {
      gradient(ctx, w, h, lit
        ? [[0,'#394555'],[.025,'#8e9eb5'],[.16,'#68647a'],[.62,'#524d59'],[.96,'#403a41'],[1,'#2d2931']]
        : [[0,'#25202b'],[.08,'#4b4148'],[.68,'#3b333c'],[.94,'#302a33'],[1,'#1e1820']]);
      const pixels = ctx.getImageData(0, 0, w, h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const thread = Math.sin(x * 1.8 + y * .72) * Math.cos(y * 2.3) * 21 + (random() - .5) * 14;
          const shadow = 1 - .38 * Math.exp(-Math.min(x, w - x) / 16);
          const i = (y * w + x) * 4;
          for (let c = 0; c < 3; c++) pixels.data[i + c] = (pixels.data[i + c] + thread) * shadow;
        }
      }
      ctx.putImageData(pixels, 0, 0);
    }));
  }
  const lower = pad(false), upper = pad(true);
  const shell = finish(0xa8a294);
  const trim = finish(0xb2aa9b, .48);
  const edge = finish(0x726556, .55);
  const slot = finish(0x221c21);
  const alloy = finish(0xbcb8b0,.34,texture(128,256,(ctx,w,h)=>{
    gradient(ctx,w,h,[[0,'#8b8991'],[.07,'#f4f1ec'],[.31,'#d9d6cf'],[.94,'#aca69e'],[1,'#79736d']]);
    satin(ctx,w,h);
  }));
  alloy.metalness=.28;
  const cove = finish(0xc4bfba,.55,texture(128,256,(ctx,w,h)=>{
    gradient(ctx,w,h,[[0,'#898786'],[.22,'#b0b1b4'],[.84,'#e7f4ff'],[1,'#afdafe']]);
    satin(ctx,w,h,6);
  }));
  cove.emissive.setHex(0x21283a);
  const blade = finish(0xafa696, .52, texture(16,64,(ctx,w,h) => {
    gradient(ctx,w,h,[[0,'#635e55'],[.38,'#b6b4af'],[1,'#faf9f7']]);
  }));
  const ice = unlit(0xffffff, texture(32, 128, (ctx, w, h) => {
    gradient(ctx,w,h,[[0,'#588398'],[.08,'#c2faff'],[.24,'#8ddcff'],[.85,'#8294a8'],[1,'#636978']]);
    gradient(ctx,w,h,[[0,'#14192570'],[.14,'#14192500'],[.86,'#14192500'],[1,'#14192570']],true);
  }));
  const lamp = unlit(0xfff4de);
  const carpet = finish(0x684142, 1, texture(512,512,(ctx,w,h) => {
    ctx.fillStyle = '#dddddd';
    ctx.fillRect(0,0,w,h);
    for (let i = 0; i < 90000; i++) {
      ctx.fillStyle = random() < .5 ? '#ffffff66' : '#00000035';
      ctx.fillRect(random()*w,random()*h,1.3,1.8);
    }
  }));

  // The lower walls are vertical. Above the light coves the roof curves
  // inward. Use a continuous liner under the fitted panels to seal the joints.
  const start = Math.acos(jambZ / radius);
  const arc = Math.PI * 2 - start * 2;
  const bays = 7;
  const step = arc / bays;
  function band(from, length, y0, y1, r0, r1, material) {
    const geo = new THREE.CylinderGeometry(r1, r0, y1-y0, Math.max(2, Math.ceil(length*32)), 1, true, from, length);
    return mesh(geo, material, 0, (y0+y1)/2);
  }
  band(start, arc, -.05, 4.28, radius+.055, radius+.055, slot);
  const gap = .046;
  const wall = [
    // Y interval, lower and upper radii, finish.
    [.72, .79, 2.45, 2.55, trim],
    [.79, 1.94, 2.58, 2.58, lower],
    [1.94, 2.08, 2.54, 2.54, alloy],
    [2.08, 2.82, 2.58, 2.58, upper],
    [2.82, 2.99, 2.56, 2.56, ice],
    [2.99, 3.05, 2.56, 2.43, shell],
    [3.05, 3.34, 2.43, 2.40, cove],
    [3.34, 3.54, 2.40, 2.50, trim],
    [3.54, 3.71, 2.50, 2.50, ice],
    [3.71, 3.76, 2.50, 2.38, shell],
    [3.76, 4.28, 2.38, 2.29, cove]
  ];
  for (let j = 0; j < 4; j++) {
    const y = .05 + j*.17;
    wall.push([y,y+.135,2.44,2.57,blade], [y-.025,y,2.46,2.44,edge]);
  }
  for (let i = 0; i < bays; i++) {
    const angle = start + i * step;
    for (const layer of wall) band(angle + gap/2, step-gap, ...layer);
  }
  // Solid tapered uprights with a pair of bevels where they turn into the roof.
  const ribHalfWidth = .041, ribBevel = .014;
  const ribFace = [[2.39,0],[2.39,.76],[2.51,.81],[2.51,2.78],
    [2.36,3.36],[2.32,3.76],[2.23,4.28]];
  const profile = new THREE.Shape();
  profile.moveTo(...ribFace[0]);
  for (const point of ribFace.slice(1)) profile.lineTo(...point);
  profile.lineTo(2.65,4.28);
  profile.lineTo(2.65,0);
  profile.closePath();
  const ribGeometry = new THREE.ExtrudeGeometry(profile, {
    depth:2*ribHalfWidth, bevelThickness:ribBevel, bevelSize:ribBevel, bevelSegments:3
  });
  for (let i = 0; i <= bays; i++) {
    const angle = start + i*step;
    const rib = mesh(ribGeometry, trim, Math.cos(angle)*ribHalfWidth,0,-Math.sin(angle)*ribHalfWidth);
    rib.rotation.y = angle - Math.PI/2;
  }
  // Meet the jamb-facing side of each upright behind its bevel. Extending
  // a panel to the center of the rib can cut through the face at the coves.
  function jambRow(sign,r,y) {
    const i = ribFace.findIndex(([,height]) => height >= y);
    const [r0,y0] = ribFace[i-1], [r1,y1] = ribFace[i];
    const face = r0 + (r1-r0)*(y-y0)/(y1-y0);
    const end = Math.max(r,face+ribBevel);
    const side = ribHalfWidth+ribBevel;
    const sin = Math.sin(start), cos = Math.cos(start);
    return [
      sign*1.13, y, jambZ-.095 + (r-radius)*.62,
      sign*(end*sin-side*cos), y, end*cos+side*sin
    ];
  }
  function circle(r, y, material) {
    mesh(new THREE.CircleGeometry(r, 96),material,0,y).rotation.x = -Math.PI/2;
  }
  circle(radius+.035, -.006, carpet);
  const tau = Math.PI*2;
  band(0,tau,4.24,4.3,2.4,2.27,trim);
  band(0,tau,4.3,4.34,2.27,2.23,slot);
  band(0,tau,4.34,4.4,2.23,2.17,lamp);
  band(0,tau,4.4,4.52,2.17,2.04,trim);
  band(0,tau,4.52,4.59,2.04,1.84,shell);
  band(0,tau,4.59,height,1.84,1.69,edge);
  circle(1.71,height,lamp);
  circle(1.32,height-.012,trim);
  circle(1.26,height-.016,shell);
  circle(.99,height-.023,edge);
  circle(.96,height-.026,lamp);

  // Both reveals extend to the floor, with rounded headers.
  function portal(z, width, depth, opening, h, corner, material, parent = cab) {
    const shape = new THREE.Shape();
    shape.moveTo(-width, 0);
    shape.lineTo(-width, height+.38);
    shape.lineTo(width, height+.38);
    shape.lineTo(width, 0);
    shape.lineTo(opening, 0);
    shape.lineTo(opening, h-corner);
    shape.quadraticCurveTo(opening,h,opening-corner,h);
    shape.lineTo(-opening+corner,h);
    shape.quadraticCurveTo(-opening,h,-opening,h-corner);
    shape.lineTo(-opening,0);
    shape.closePath();
    mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelSize:.018, bevelThickness:.018, bevelSegments:3 }), material, 0,0,z,parent);
  }
  portal(jambZ-.055,1.145,.18,half+.09,top+.085,.07,trim);
  portal(jambZ+.11,1.72,.17,half,top,.21,alloy);
  portal(doorZ+.105,1.82,.16,half,top,.2,alloy);
  portal(corridorZ-.09,1.34,.13,half+.055,top+.04,.21,trim);
  portal(corridorZ-.18,10,.13,1.30,top+.28,.33,shell);
  // Recessed runner between the two threshold plates.
  box(2.3,.026,.75,0,-.01,doorZ,alloy);
  box(2.1,.007,.177,0,.005,doorZ,slot);
  for(const sign of [-1,1]) {
    for(const offset of [.118,.176,.234,.292])
      box(2.1,.01,.013,0,.006,doorZ+offset*sign,edge);
  }
  const hallWidth=liftSize.corridorWidth, hallCenter=corridorZ+hallWidth/2, farZ=corridorZ+hallWidth;
  const passageHalf=hallWidth/2-.64;
  const pile=texture(384,384,(ctx,w,h)=>{
    ctx.fillStyle='#e6e5e6';ctx.fillRect(0,0,w,h);
    satin(ctx,w,h,36);
  });
  pile.wrapS=pile.wrapT=THREE.RepeatWrapping;
  pile.repeat.set(12,2);
  const hallFloor=finish(0x627787,1,pile);
  const floorEdge=finish(0xc6bcac,1,pile);
  const panelSkin=texture(256,512,(ctx,w,h)=>{
    gradient(ctx,w,h,[[0,'#9b928c'],[.05,'#e4dfd8'],[.27,'#f9f8f7'],[.76,'#e6e0da'],[.98,'#c8bfb8'],[1,'#8a8280']]);
    gradient(ctx,w,h,[[0,'#32272588'],[.012,'#fffefa26'],[.04,'#fffefa00'],
      [.96,'#fffefa00'],[.992,'#42312b24'],[1,'#31272281']],true);
    satin(ctx,w,h);
  });
  const hallPanel=finish(0xc9bfac,.67,panelSkin);
  const rail=finish(0x83453e,.39);
  // A continuous blue center strip runs through the narrower bulkhead.
  const runnerHalf=passageHalf-.38;
  box(20,.06,hallWidth+.1,0,-.045,hallCenter,floorEdge);
  box(28,.01,2*runnerHalf,4,-.016,hallCenter,hallFloor);
  box(20,1,hallWidth+.1,0,5.2,hallCenter,shell);
  for (const sign of [-1,1]) {
    box(.032,4.69,.02,sign*1.57,2.345,corridorZ-.04,edge);
    for (const x of [2.05,3.55,5.05,6.55,8.05,9.55]) {
      box(1.47,4.66,.09,sign*(x+.26),2.33,corridorZ-.004,hallPanel);
      box(1.47,.18,.03,sign*(x+.26),.2,corridorZ+.045,ice);
      box(1.47,.065,.035,sign*(x+.26),1.89,corridorZ+.045,edge);
    }
    box(8.82,.085,.12,sign*6.07,1.89,corridorZ+.107,rail);
    box(.04,.09,.125,sign*1.66,1.89,corridorZ+.107,alloy);
    for (const [y0,y1,r0,r1,material] of wall) {
      const panel = new THREE.BufferGeometry();
      panel.setAttribute('position',new THREE.Float32BufferAttribute([
        ...jambRow(sign,r0,y0), ...jambRow(sign,r1,y1)
      ],3));
      panel.setAttribute('uv',new THREE.Float32BufferAttribute([0,0, 1,0, 0,1, 1,1],2));
      panel.setIndex([0,1,2, 2,1,3]);
      panel.computeVertexNormals();
      mesh(panel,material);
    }
    box(.092,4.28,.36,sign*1.105,2.14,jambZ-.13,trim);
    box(.40,.72,.015,sign*1.35,.36,jambZ+.006,slot);
  }

  // The exit faces the opposite wall before turning down the corridor.
  const farWall = finish(0xc6bba7,.67,panelSkin);
  farWall.emissive.setHex(0x493e36);
  box(22,5,.35,0,2.45,farZ+.25,edge);
  for (let x = -9; x <= 9; x += 1.8) {
    box(1.78,1.4,.15,x,1.15,farZ,farWall);
    box(1.78,2.42,.15,x,3.17,farZ,farWall);
    box(1.78,.19,.18,x,.3,farZ-.01,ice);
    box(1.78,.2,.18,x,4.42,farZ-.01,lamp);
  }
  box(21,.085,.12,0,1.89,farZ-.11,rail);
  const lightOffset=.97;
  for (const sign of [-1,1]) {
    box(19,.12,.72,0,4.64,hallCenter+sign*lightOffset,alloy);
    box(19,.036,.57,0,4.57,hallCenter+sign*lightOffset,lamp);
    for(let x=-8;x<=8;x+=2) box(.021,.05,.59,x,4.572,hallCenter+sign*lightOffset,edge);
  }

  // Continue the hall through a lit bulkhead in the direction of the turn.
  // Local +Z faces the viewer and local X runs across the passage.
  const passage=new THREE.Group();
  passage.rotation.y=-Math.PI/2;
  passage.position.set(9.5,0,hallCenter);
  cab.add(passage);
  const panel=(w,h,d,x,y,z,material)=>box(w,h,d,x,y,z,material,passage);
  portal(-.52,hallWidth/2+.1,.46,passageHalf,4.04,.65,edge,passage);
  portal(-.08,hallWidth/2+.1,.12,passageHalf+.19,4.22,.78,shell,passage);
  const span=passageHalf*2+.28;
  panel(span,.06,8,0,-.046,-4.4,floorEdge);
  panel(span,.14,8,0,4.11,-4.45,trim);
  panel(span,4.3,.2,0,2.1,-8.25,farWall);
  for(const sign of [-1,1]) {
    panel(.16,4.3,8,sign*(passageHalf+.08),2.1,-4.4,trim);
    panel(.08,.15,8,sign*(passageHalf-.005),.34,-4.4,ice);
    panel(.09,.09,8,sign*(passageHalf-.035),1.89,-4.4,rail);
    panel(.34,.09,8,sign*lightOffset,4,-4.4,lamp);
    panel(.98,3.53,.11,sign*.5,1.76,-8.12,edge);
    panel(.09,3.53,.14,sign*1.04,1.76,-8.1,slot);
    panel(.08,3.14,.1,sign*(passageHalf+.33),2.02,.05,ice);
  }
  panel(2.16,.11,.13,0,3.59,-8.1,lamp);
  const hallLight=new THREE.PointLight(0xffefda,25,12,1.7);
  hallLight.position.set(5.8,3.9,hallCenter);
  const endLight=new THREE.PointLight(0xcad9ff,16,7,1.7);
  endLight.position.set(13.9,3.5,hallCenter);
  cab.add(hallLight,endLight);

  const doorMaterial = finish(0xc08b70,.56,texture(256,768,(ctx,w,h) => {
    gradient(ctx,w,h,[[0,'#a68878'],[.16,'#f4ddd0'],[.45,'#f9e6d6'],[.89,'#efdbce'],[1,'#b4998a']]);
    gradient(ctx,w,h,[[0,'#56372c77'],[.015,'#fff9dc24'],[.06,'#fff7e000'],
      [.88,'#fff7e000'],[.989,'#ffecd020'],[1,'#52372fa1']],true);
    satin(ctx,w,h,13);
  }));
  // Shade the moving leaves in the stationary frame, as they pass behind it.
  doorMaterial.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 doorPoint;\n'+shader.vertexShader.replace(
      '#include <project_vertex>', '#include <project_vertex>\ndoorPoint = (modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader='varying vec3 doorPoint;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>', `
        float jamb = ${half} - abs(doorPoint.x);
        float height = min(doorPoint.y, ${top} - doorPoint.y);
        outgoingLight *= (.53+.47*smoothstep(0.,.21,jamb))*(.60+.40*smoothstep(0.,.26,height));
        float bands = exp(-5.*abs(doorPoint.y-2.91)) + exp(-5.*abs(doorPoint.y-3.62));
        outgoingLight += vec3(.022,.033,.048)*bands*smoothstep(.52,1.,abs(doorPoint.x));
        #include <opaque_fragment>`);
  };
  const doors = [];
  const labels = [];
  function signLabel(map, w, h, x, y, z, parent, deck) {
    const label = mesh(new THREE.PlaneGeometry(w,h),unlit(0xffffff,map),x,y,z,parent);
    label.material.transparent = true;
    label.material.depthWrite = false;
    label.material.side = THREE.FrontSide;
    if (deck) labels.push({deck,label});
    return label;
  }
  // Carry the deck number across the corridor, in sight while walking out.
  for (const deck of [11,36]) {
    const map = texture(640,192,(ctx,w,h) => {
      ctx.fillStyle = '#3e2823';
      ctx.beginPath();
      ctx.roundRect(0,0,w,h,48);
      ctx.fill();
      ctx.fillStyle = '#eda775';
      for (const x of [73,91,w-99,w-81]) ctx.fillRect(x,0,8,h);
      ctx.fillStyle = '#fff3db';
      ctx.font = '130px "Ktarian Turbolift Label"';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('DECK ' + deck,w/2,h*.53,w-240);
    });
    signLabel(map,1.36,.408,0,2.92,farZ-.09,cab,deck).rotation.y = Math.PI;
  }
  for (const sign of [-1,1]) {
    const door = new THREE.Group();
    doors.push(door);
    cab.add(door);
    door.position.z = doorZ;
    box(half+.05,top+.052,.13,sign*(half+.062)/2,top/2,0,doorMaterial,door);
    box(.064,top+.03,.016,sign*.037,top/2,.07,finish(0xa47761),door);
    box(.052,top+.03,.016,sign*.031,top/2,-.069,finish(0x976552,.47),door);
    box(.008,top+.03,.14,sign*.004,top/2,0,slot,door);
    // The small deck number stays with the left leaf when the doors part.
    const left = sign < 0;
    const w = left ? .166 : .565;
    for (const deck of left ? [11,36] : [0]) {
      const map = texture(Math.round(w*1024),162,(ctx,width,h) => {
        ctx.fillStyle = '#56352c';
        ctx.beginPath();
        ctx.roundRect(0,0,width,h,left ? [56,0,0,56] : [0,56,56,0]);
        ctx.fill();
        ctx.fillStyle = '#fff3db';
        ctx.font = '112px "Ktarian Turbolift Label"';
        ctx.textBaseline = 'middle';
        ctx.textAlign = left ? 'right' : 'left';
        ctx.fillText(left ? String(deck) : 'TURBOLIFT',left ? width-36 : 27,h*.53);
        for (const x of [5,20]) ctx.fillRect(left ? width-x-4 : x,0,5,h);
      });
      signLabel(map,w,.16,sign*(w/2+.009),3.15,.081,door,deck);
    }
  }

  // A common backlit keypad behind smoked glass on each side of the frame.
  const keypad = unlit(0xffffff,texture(256,448,(ctx,w,h)=>{
    ctx.fillStyle='#140f14';
    ctx.fillRect(0,0,w,h);
    const amber=['#ffbc78','#ed8454','#d98868','#ffdfa1'];
    ctx.font='bold 24px "Ktarian Turbolift Label"';
    ctx.textAlign='right';
    for(let i=0;i<9;i++) {
      const y=13+i*47;
      ctx.fillStyle=amber[i%4];
      ctx.beginPath();
      ctx.roundRect(11,y,39,40,[14,0,0,14]);
      ctx.fill();
      ctx.fillRect(56,y,107,40);
      ctx.fillStyle=amber[(i+1)%4];
      ctx.fillRect(170,y,75,40);
      ctx.fillStyle='#47221c';
      ctx.fillText(String(10+i*3),154,y+30);
      ctx.fillText(String(12+i*3),236,y+30);
      ctx.fillRect(61,y+7,17+i*3,3);
    }
    const sheen=ctx.createLinearGradient(0,0,w,h);
    for (const [t,color] of [[0,'#fffde530'],[.38,'#fffde509'],[.39,'#ffffff00'],[1,'#250e1740']])
      sheen.addColorStop(t,color);
    ctx.fillStyle=sheen;
    ctx.fillRect(0,0,w,h);
  }));
  function controlPanel(x,y,z,yaw) {
    const panel = new THREE.Group();
    panel.position.set(x,y,z);
    panel.rotation.y = yaw;
    cab.add(panel);
    const frame = new THREE.Shape();
    frame.moveTo(-.15,-.21);
    frame.lineTo(-.15,.21);
    frame.quadraticCurveTo(-.15,.26,-.08,.26);
    frame.lineTo(.08,.26);
    frame.quadraticCurveTo(.15,.26,.15,.21);
    frame.lineTo(.15,-.21);
    frame.quadraticCurveTo(.15,-.26,.08,-.26);
    frame.lineTo(-.08,-.26);
    frame.quadraticCurveTo(-.15,-.26,-.15,-.21);
    mesh(new THREE.ExtrudeGeometry(frame,{depth:.038,bevelSize:.015,bevelThickness:.015,bevelSegments:3}),trim,0,0,0,panel);
    box(.248,.443,.014,0,0,.055,slot,panel);
    mesh(new THREE.PlaneGeometry(.221,.40),keypad,0,0,.064,panel);
  }
  controlPanel(1.35,2.46,jambZ-.12,Math.PI);
  controlPanel(1.89,2.45,corridorZ+.044,0);

  const ceilingLight = new THREE.PointLight(0xfff1e8, 10, 6.6, 1.65);
  ceilingLight.position.set(.15,4.15,-.1);
  const fill = new THREE.PointLight(0xcad9ff, 4, 5.2, 1.7);
  fill.position.set(-.9,2.15,.06);
  const corridorLight = new THREE.PointLight(0xffeddd, 22, 7, 1.65);
  corridorLight.position.set(.18,3.65,5.5);
  cab.add(ceilingLight,fill,corridorLight);

  function setDoors(progress) {
    const offset = THREE.MathUtils.smoothstep(progress, 0, 1) * (half+.035);
    doors[0].position.x = -offset;
    doors[1].position.x = offset;
  }
  function setDeck(deck) {
    for (const item of labels) item.label.visible = item.deck === deck;
  }
  setDeck(11);
  return { cab, setDeck, setDoors };
}
