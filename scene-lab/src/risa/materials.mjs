// A small palette of generated textiles and surfaces. No reference stills are
// mapped onto the scene. All canvas coordinates here are in texture pixels.
const diamondsPerRepeat=6;

// One row of twelve full diamonds spans the exposed floor at the east bed.
// Anchor the first point at the rug and keep that scale across both terraces.
export function tileFloor(map,width,depth,rugEdge,bedEdge) {
  const diagonal=(bedEdge-rugEdge)/12;
  const repeat=diagonal*diamondsPerRepeat;
  map.repeat.set(width/repeat,depth/repeat);
  map.offset.set(-((width/2+rugEdge)-diagonal/2)/repeat,-depth/2/repeat);
}

export function risaMaterials(T) {
  let state = 471;
  const random = () => (state = Math.imul(1664525, state) + 1013904223 >>> 0) / 4294967296;
  function texture(w, h, paint, repeatX = 1, repeatY = 1) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    paint(canvas.getContext('2d',{willReadFrequently:true}), w, h);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(repeatX, repeatY);
    map.anisotropy = 4;
    return map;
  }
  function grain(c, amount, threads = 0) {
    const {width, height} = c.canvas;
    const im = c.getImageData(0, 0, width, height);
    for (let i=0; i<im.data.length; i+=4) {
      const f = (random()-.5)*amount + threads*((i/4%2) + (Math.floor(i/4/width)%2) - 1);
      for (let j=0; j<3; j++) im.data[i+j] += f;
    }
    c.putImageData(im, 0, 0);
  }
  function oval(c, x, y, w, h, rot, color) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, w, h, rot, 0, Math.PI*2);
    c.fill();
  }
  function poly(c, points, color) {
    c.beginPath();
    for (const p of points) c.lineTo(...p);
    c.fillStyle = color;
    c.fill();
  }
  const mat = (color, map, extra) => new T.MeshStandardMaterial({color, map: map || null, roughness: .83, ...extra});
  const stucco = texture(512,512,c=>{
    c.fillStyle='#f3eee9'; c.fillRect(0,0,512,512);
    for(let i=0;i<1800;i++) {
      const x=random()*512,y=random()*512,r=2+random()*16;
      const wash=c.createRadialGradient(x,y,0,x,y,r);
      wash.addColorStop(0,i%2?'#aa876409':'#ffffff32');
      wash.addColorStop(1,i%2?'#aa876400':'#ffffff00');
      c.fillStyle=wash; c.fillRect(x-r,y-r,2*r,2*r);
    }
    grain(c, 22);
  }, 2, 2);
  const weave = texture(256,256,c=>{
    c.fillStyle='#e5e3de'; c.fillRect(0,0,256,256);
    grain(c, 25, 23);
  }, 3, 3);
  const wood = texture(512,512,c=>{
    c.fillStyle='#e3be98'; c.fillRect(0,0,512,512);
    for(let i=0; i<620; i++) {
      const x=random()*512, wave=random()*2.2;
      c.beginPath();
      for(let j=0; j<=64; j++) c.lineTo(x+wave*Math.sin(j*.19635+x)+2*Math.sin(x+j*.09817),j*8);
      c.strokeStyle='rgba(91,46,27,'+random()*.14+')'; c.lineWidth=random()*1.9; c.stroke();
    }
    grain(c, 14);
  });
  const floral = texture(1024,1024,c=>{
    c.fillStyle='#eee2c9'; c.fillRect(0,0,1024,1024);
    for (const [x,y] of [[122,160],[622,85],[395,543],[933,585],[174,950],[695,960]]) {
      const saved=state;
      for(let ox=-1; ox<=1; ox++) for(let oy=-1; oy<=1; oy++) {
        state=saved;
        c.save(); c.translate(x+ox*1024,y+oy*1024);
        for (let i=0; i<14; i++) {
          c.save();
          c.rotate(random()*6.28);
          const s=170+random()*195, w=18+random()*34;
          c.fillStyle=['#223831','#50654a','#274643','#7c8156','#404c32'][i%5];
          c.beginPath(); c.moveTo(15,0);
          c.bezierCurveTo(s*.5,-w,s*.7,-w*1.7,s,-w*.38);
          c.bezierCurveTo(s*.7,w*.9,s*.6,w,15,0); c.fill();
          c.strokeStyle='#c2b986a6'; c.lineWidth=2;
          c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(s*.5,-w*.6,s,-w*.38); c.stroke();
          c.restore();
        }
        for(let j=0; j<44; j++) {
          c.save();
          const a=random()*6.28, r=Math.sqrt(random())*153, v=16+random()*22;
          c.translate(Math.cos(a)*r, Math.sin(a)*r*.87);
          const color=['#742738','#a83f4c','#cc7368','#efb4a0','#f6d7b6','#913540'][Math.floor(random()*6)];
          for(let i=0; i<5; i++) {
            c.rotate(1.2566);
            oval(c, v*.73,0,v,v*.61,0,'#552027');
            oval(c, v*.66,0,v*.92,v*.49,0,color);
            oval(c, v*1.25,0,v*.22,v*.36,0,'#ffeece66');
          }
          oval(c,0,0,v*.32,v*.32,0,'#f0c479');
          c.restore();
        }
        c.restore();
      }
    }
    grain(c,18,12);
  });
  const rug = texture(768,1024,c=>{
    c.fillStyle='#686680'; c.fillRect(0,0,768,1024);
    c.fillStyle='#ebdabc'; c.fillRect(18,18,732,988);
    c.fillStyle='#a79eac'; c.fillRect(28,28,712,968);
    poly(c,[[28,28],[740,28],[740,130],[28,850]],'#ceae9e');
    poly(c,[[28,510],[28,994],[740,994],[740,740]],'#899395');
    poly(c,[[28,130],[620,130],[620,225],[216,225]],'#ca8167');
    for(let i=0; i<5; i++) {
      const dx=i*93;
      poly(c,[[62+dx,128],[153+dx,128],[108+dx,188]],'#e4c4a3');
    }
    oval(c,525,314,57,57,0,'#f6dfa0');
    oval(c,180,810,97,97,0,'#d5ad87');
    poly(c,[[740,320],[700,217],[740,184]],'#f7e6b7');
    poly(c,[[215,893],[640,557],[640,893]],'#737b92');
    for(let i=0; i<3; i++) { c.fillStyle='#e2cfb9'; c.fillRect(330,893+i*18,350,6); }
    grain(c,23,10);
  });
  function tapestry(index) {
    return texture(256,768,c=>{
      const colors=['#85947b','#e1c596','#a0a78e','#bf7655'];
      const ink=['#692e35','#3c5062','#424344','#702935'][index];
      c.fillStyle=colors[index]; c.fillRect(0,0,256,768);
      for(const y of [28,85,152,590,675,731]) {
        c.fillStyle=ink; c.fillRect(0,y,256,13);
        c.fillStyle='#f2ddad'; c.fillRect(0,y+17,256,4);
        c.fillStyle='#a96a47'; c.fillRect(0,y+26,256,8);
      }
      for(const y of [222,552]) for(let x=0; x<=256; x+=32)
        poly(c,[[x,y-14],[x+16,y],[x,y+14],[x-16,y]], ink);
      c.fillStyle='#f0dcb8'; c.fillRect(28,258,200,258);
      for(let j=0; j<4; j++){
        c.fillStyle=[ink,'#bc8953',colors[index],ink][j];
        for(let i=0; i<8; i++) {
          const r=9*(i+1)*(1-j*.23);
          c.fillRect(128-r,280+26*j+i*(13-2*j),2*r,207-j*52-2*i*(13-2*j));
        }
      }
      grain(c,32,17);
    });
  }
  const floor = texture(768,768,(c,w,h)=>{
    c.fillStyle='#eae3d6'; c.fillRect(0,0,w,h);
    const tile=w/diamondsPerRepeat, half=tile/2;
    for(let i=0;i<=w;i+=tile) for(let j=0;j<=h;j+=tile) {
      poly(c,[[i-half,j],[i,j-half],[i+half,j],[i,j+half]],'#e1d9ca');
      c.closePath(); c.lineWidth=.85; c.strokeStyle='#b6ad9950'; c.stroke();
    }
    grain(c,14,4);
  });
  // Each leaf uses half the sheet. Bend the long fibres around knots
  // before laying in their growth rings and darker cores.
  const portalGrain = texture(512,1024,(c,w,h)=>{
    const wash=c.createLinearGradient(0,0,w,0);
    ['#d3b893','#f1debf','#d7b991','#ecd5b1','#d9bf99','#f1dfbf','#d5b891']
      .forEach((color,i)=>wash.addColorStop(i/6,color));
    c.fillStyle=wash; c.fillRect(0,0,w,h);
    const knots=[];
    for(let i=0;i<50;i++) {
      const x=(i%2)*w/2+18+random()*(w/2-36);
      const y=(Math.floor(i/2)+.28+random()*.44)*h/25;
      const r=i%3===0?7+2.4*Math.cos(i):2+1.5*Math.sin(i)**2;
      knots.push({x,y,r,length:r*(1.6+.52*Math.cos(5*i))});
      // Smaller pin knots sometimes cluster beside a larger one.
      if(r>4) knots.push({x:x+2.4*r*Math.sign(Math.cos(4*i)),y:y+2*r*Math.sin(i),r:r*.34,length:r*.65});
    }
    // A few pronounced growth lines run the height of each panel.
    // Carry the finer fibres along the same slow bends, then divert
    // them around each knot. Let the grain straighten at the joint.
    function fibreX(x,y,local) {
      const fade=Math.sin(2*Math.PI*x/w)**2;
      const bend=12*Math.sin(.009*y+.016*x+(x<w/2?0:1))+5*Math.cos(.016*y-.024*x);
      const grainX=x+fade*bend+1.6*Math.sin(x*.072+y*.011)+.65*Math.cos(y*.023+x*.02);
      let dx=0;
      for(const k of local) {
        const u=(grainX-k.x)/k.r, v=(y-k.y)/k.length;
        if(Math.abs(v)<8) dx+=k.r*1.58*Math.tanh(u*1.45)*Math.exp(-.14*u*u-.075*v*v);
      }
      return grainX+dx;
    }
    function fibre(x) {
      const local=knots.filter(k=>Math.abs(x-k.x)<6*k.r+18);
      c.beginPath();
      for(let y=0;y<=h;y+=4) c.lineTo(fibreX(x,y,local),y);
    }
    for(let i=0;i<w*2;i++) {
      fibre(i/2);
      c.strokeStyle=i%2?'rgba(255,249,228,'+random()*.31+')':'rgba(107,68,36,'+random()*.38+')';
      c.lineWidth=.42+random()*.94; c.stroke();
    }
    for(const x of [52,103,119,183,219,298,358,412,431,476]) {
      fibre(x);
      c.strokeStyle='#9152242b'; c.lineWidth=7; c.stroke();
      c.strokeStyle='#6938179c'; c.lineWidth=2+Math.cos(x); c.stroke();
    }
    // Cathedral grain. Each signed length grows a set of nested rings
    // up or down from its tip, fading into the long fibres of the leaf.
    c.lineJoin='round';
    for(const [x,tip,run,spread] of [
      [72,286,-240,24], [157,465,276,29], [68,683,-195,21], [145,842,230,34],
      [342,214,-255,28], [382,552,-289,25], [314,715,-185,20], [453,506,371,27]
    ]) {
      const stain=c.createLinearGradient(0,tip,0,tip+run);
      stain.addColorStop(0,'#52270ac9');
      stain.addColorStop(.42,'#743f1f8a');
      stain.addColorStop(1,'#8c543000');
      c.strokeStyle=stain;
      for(let ring=0;ring<4;ring++) {
        c.beginPath();
        for(let j=-64;j<=64;j++) {
          const t=Math.abs(j)/64;
          const y=tip+run*(ring*.092+(1-ring*.092)*t);
          const offset=spread*(1-ring*.19)*Math.sign(j)*t*(1.8-.8*t);
          c.lineTo(fibreX(x+offset,y,knots),y);
        }
        c.lineWidth=[3.6,1.5,2.3,1][ring];
        c.stroke();
      }
    }
    for(const {x,y,r,length} of knots) {
      oval(c,x,y,r*1.35,length*1.7,.02,'#94552535');
      oval(c,x,y,r*1.15,length*1.43,.02,'#ffe4bb85');
      oval(c,x,y,r,length,.055,'#89552db3');
      oval(c,x,y,r*.75,length*.74,.06,'#c0976d');
      oval(c,x+r*.16,y,r*.55,length*.6,.1,'#5e3219e6');
    }
    grain(c,12);
  });
  const spot = texture(128,128,c=>{
    const g=c.createRadialGradient(64,64,1,64,64,64);
    for (const [at,a] of [[0,1],[.33,.66],[.65,.2],[1,0]]) g.addColorStop(at,'rgba(255,255,255,'+a+')');
    c.fillStyle=g; c.fillRect(0,0,128,128);
  });
  // A soft rectangular footprint reaches the corners under a bed or column.
  const footprint = texture(128,128,c=>{
    c.fillStyle='#fff';
    for (let i=0;i<18;i++) {
      c.globalAlpha=.085;
      const inset=7+i*1.42;
      c.beginPath();
      c.roundRect(inset,inset,128-2*inset,128-2*inset,19-i*.83);
      c.fill();
    }
  });
  return {
    mat, texture, grain, random, spot, footprint, stucco, weave,
    plaster:mat(0xeee3d3,stucco,{bumpMap:stucco,bumpScale:.0016}), ivory:mat(0xfff5e3,stucco), shade:mat(0xbcae9e,stucco),
    portalWood:mat(0xffffff,portalGrain), walnut:mat(0x80604b,wood,{roughness:.53}),
    teak:mat(0xb28b66,wood,{roughness:.48}), cane:mat(0xd7be8c,wood),
    bronze:mat(0xd5a774,null,{roughness:.29, metalness:.53}),
    floral:mat(0xffffff,floral,{bumpMap:weave,bumpScale:.0012}),
    linen:mat(0xffedcf,weave), floor:mat(0xffffff,floor,{roughness:.53}),
    damask:mat(0xffffff,rug), tapestry:[0,1,2,3].map(i=>mat(0xffffff,tapestry(i)))
  };
}
