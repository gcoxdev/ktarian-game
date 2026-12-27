import { deckLabel } from './displays.mjs';
import { readyDoor } from './bridge-plan.mjs';
import { alcovePath,perimeter,offsetPath,runs,walls,wallByName,bridgeX,washroom } from './plan.mjs';

// The perimeter starts at the sofa. Each strip follows the same rounded
// turns as the floor, including the reverse bend beside the display stand.
export function buildOfficeShell(s,decor,materials,ceiling,connector){
  const {T,scene,pi,group,mesh,box,mat,basic,rounded,extrude,plane,glow,batch,palette:m}=s;
  const {rose,trim,black,strip,panelMap}=materials;
  const shell=group(scene),passages=group(ceiling),leaves=[],privacy=[];
  const gold=mat(0xdab775,.39),edge=mat(0x97764a,.46);
  const copper=mat(0x844b33,.37),upper=mat(0x592d30,.84);
  const cream=basic(0xffdfb6),warm=basic(0xfff8e2),blue=basic(0x88bfff);
  const path=points=>new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)));
  function slab(parent,material,points,y,depth){
    const o=extrude(parent,material,path(points),depth,0);
    o.rotation.x=-pi/2;o.position.y=y;
  }
  slab(shell,m.carpet,perimeter,-.064,.064);
  slab(ceiling,cream,offsetPath(perimeter,-.04),2.927,.058);
  // Keep the ends of the rounded walls visible in the overhead cutaway.
  const top=path(offsetPath(perimeter,-.103));
  top.holes.push(path(perimeter));
  const capWall=extrude(shell,trim,top,.022,0);
  capWall.rotation.x=-pi/2;capWall.position.y=2.143;

  // Sweep a closed profile around the room. Faces use real distances for
  // the panel texture so the fabric grain stays fine around the bends.
  function band(g,material,bottom,height,inset,first=0,last=perimeter.length){
    const points=offsetPath(perimeter,inset),n=last-first;
    const geo=new T.PlaneGeometry(1,1,n,1);
    const {position,uv}=geo.attributes;
    let distance=0;
    for(let j=0;j<=n;j++){
      const [x,z]=points[(first+j)%points.length];
      if(j){
        const [a,b]=points[first+j-1];
        distance+=Math.hypot(x-a,z-b);
      }
      for(let k=0;k<2;k++){
        const idx=j+k*(n+1);
        position.setXYZ(idx,x,bottom+(1-k)*height,z);
        uv.setXY(idx,distance/1.1,1-k);
      }
    }
    geo.computeVertexNormals();mesh(g,geo,material);
  }
  const rim=path(offsetPath(perimeter,-.025));
  rim.holes.push(path(offsetPath(perimeter,.074)));
  const lip=extrude(ceiling,trim,rim,.019,0);
  lip.rotation.x=-pi/2;lip.position.y=2.175;
  for(const [material,bottom,h,d] of [
    [black,2.18,.252,.055],[warm,2.207,.037,.063],[copper,2.255,.098,.069],
    [strip,2.365,.041,.065],[blue,2.406,.011,.064],[upper,2.43,.423,.038],
    [rose,2.853,.08,.045]
  ])band(ceiling,material,bottom,h,d);
  const cap=path(offsetPath(perimeter,.034));cap.holes.push(path(offsetPath(perimeter,.068)));
  const reveal=extrude(ceiling,trim,cap,.008,0);
  reveal.rotation.x=-pi/2;reveal.position.y=2.424;

  // Chamfered brass fittings on the ribbed jambs. The window closes the
  // profile along the bottom, while both doorways continue to floor level.
  function surround(g,width,h,window=false){
    const half=width/2;
    const outline=new T.Shape();
    if(window){
      rounded(0,h/2,width+.146,h+.146,.078,outline);
      outline.holes.push(rounded(0,h/2,width,h,.071));
    }else{
      const w=half+.073,a=half-.009,top=h-.009;
      outline.moveTo(-w,0);outline.lineTo(-w,h-.064);
      outline.quadraticCurveTo(-w,h+.073,-half+.065,h+.073);
      outline.lineTo(half-.065,h+.073);outline.quadraticCurveTo(w,h+.073,w,h-.064);
      outline.lineTo(w,0);outline.lineTo(a,0);outline.lineTo(a,top-.071);
      outline.quadraticCurveTo(a,top,a-.071,top);outline.lineTo(-a+.071,top);
      outline.quadraticCurveTo(-a,top,-a,top-.071);outline.lineTo(-a,0);outline.closePath();
    }
    extrude(g,gold,outline,.029,-.008,.002);
    const y0=window?0:-.08;
    for(const j of [-1,1]){
      const x=j*(half+.035);
      for(let y=y0+.096;y<h-.032;y+=.043)box(g,edge,x,y,.025,.057,.0037,.003);
      box(g,edge,j*(half+.069),h/2,.026,.007,h-.061,.009);
      for(const y of [.22*h,.716*h]){
        const face=group(g,x,y,.031);
        box(face,gold,0,0,0,.074,.111,.012,.004);
        for(const k of [-1,1])box(face,edge,0,k*.02,.008,.071,.006,.004).rotation.z=k*j*.48;
      }
      for(const y of (window?[0,h]:[h])){
        box(g,gold,x,y+(y?.02:-.02),.035,.082,.073,.017,.009).rotation.z=pi/4;
        box(g,edge,x,y+(y?.02:-.02),.047,.05,.05,.004).rotation.z=pi/4;
      }
      if(!window)box(g,gold,j*(half+.028),.035,.007,.094,.07,.069,.008);
    }
    for(const y of (window?[-.036,h+.036]:[h+.036]))
      for(let x=-half+.034;x<half;x+=.041)box(g,edge,x,y,.025,.0035,.061,.003);
  }

  function privacyScreen(g,h,lining){
    const gate=group(g,washroom.door,0,washroom.centre,-pi/2);
    const half=washroom.width/2,side=.557-half,clear=h-.081;
    const lintel=group(gate);
    box(lintel,lining,0,h-.041,0,1.114,.082,.13);
    box(lintel,edge,0,clear-.006,0,washroom.width,.012,.119);
    passages.attach(lintel);
    for(const sign of [-1,1]){
      const x=sign*(half+side/2);
      box(gate,lining,x,clear/2,0,side,clear,.13,.008);
      box(gate,edge,sign*(half+.012),clear/2,0,.022,clear,.138,.006);
      // Three narrow leaves stack in each jamb without protruding
      // through the thin wall beside the aquarium.
      const width=half/3;
      for(let i=0;i<3;i++){
        const leaf=group(gate);
        box(leaf,lining,0,clear/2,0,width,clear-.007,.027,.002);
        if(!i)box(leaf,m.bronze,-sign*(width/2-.004),clear/2,0,.009,clear-.008,.031,.002);
        for(const part of leaf.children)part.userData.keep=true;
        privacy.push({leaf,closed:sign*(i+.5)*width,open:x,track:(i-1)*.028});
      }
    }
    box(gate,m.bronze,0,.003,0,washroom.width,.006,.099,.003);
    decor.washstand(group(g,washroom.back,0,washroom.centre,-pi/2));
    const light=new T.PointLight(0xfff5e3,1.02,1.79,1.6);
    light.position.set(1.407,1.828,washroom.centre);g.add(light);
  }

  function replicatorBay(g,h){
    const lining=mat(0xb59866,.76,panelMap);
    const [l,r]=[alcovePath[0][0],alcovePath[2][0]];
    const depth=-alcovePath[1][1],entry=-alcovePath[3][1];
    slab(g,m.carpet,alcovePath,-.052,.052);
    const lid=group(g);
    slab(lid,lining,alcovePath,h,.04);
    box(lid,m.trim,1.434,h-.014,washroom.centre,.317,.028,.837,.014);
    box(lid,m.lamp,1.434,h-.029,washroom.centre,.277,.012,.789,.006);
    passages.attach(lid);
    box(g,lining,(l+r)/2,h/2,-depth-.04,r-l+.16,h,.08);
    box(g,lining,r+.04,h/2,-(depth+entry)/2,.08,h,depth-entry);
    box(g,lining,(r-l)/2,h/2,-entry+.04,r+l,h,.08);
    box(g,lining,-l+.04,h/2,-entry/2,.08,h,entry);
    box(g,m.groove,.426,h/2,-depth+.002,.005,h,.004);
    privacyScreen(g,h,lining);
    // Two staggered lights on the far wall, offset from the side recess.
    for(const sign of [-1,1]){
      const x=sign*.107,tall=sign<0?1.421:1.093;
      box(g,m.bronze,x,1.18,-depth+.047,.094,tall,.096,.008);
      box(g,m.lamp,x,1.206,-depth+.103,.072,tall-.372,.02,.007);
      box(g,m.trim,x,1.18+tall/2-.031,-depth+.101,.075,.061,.013,.006).rotation.x=-.31;
      glow(g,x,1.19,-depth+.122,.335,tall+.186,.35,0xffebaa);
    }
    // A real opening through the side wall. The serving shelf extends a
    // little into the room while the illuminated cavity lies behind it.
    const unit=group(g,l,1.185,-.677,pi/2);
    const surround=rounded(0,h/2-1.185,depth,h,.003);
    surround.holes.push(rounded(0,0,.756,.659,.067));
    extrude(unit,lining,surround,.074,-.074);
    const rim=rounded(0,0,.806,.709,.078);
    rim.holes.push(rounded(0,0,.707,.605,.058));
    extrude(unit,m.bronze,rim,.063,-.041,.007);
    const throat=rounded(0,0,.763,.672,.065);
    throat.holes.push(rounded(0,0,.698,.589,.056));
    extrude(unit,black,throat,.289,-.28,.004);
    box(unit,black,0,0,-.285,.76,.65,.022,.009);
    box(unit,m.pewter,0,-.295,-.068,.72,.034,.398,.015);
    box(unit,m.black,0,-.274,-.065,.618,.011,.331,.005);
    box(unit,warm,0,.28,-.113,.529,.014,.087,.006);
    glow(unit,0,.261,-.086,.699,.168,.39,0xffe0a3);
    box(unit,black,0,.195,-.257,.562,.094,.033,.013);
    for(let i=0;i<9;i++)box(unit,i%3?cream:blue,(i-4)*.056,.195,-.238,.043,.022,.005,.002);
    const light=new T.PointLight(0xffde96,1.47,2.36,1.5);
    light.position.set(.055,1.62,-.801);g.add(light);
  }

  function doorway(root,center,bridge){
    const g=group(root,center,0,0),width=bridge?readyDoor.width:.956,h=readyDoor.height;
    // The jambs, door leaves and threshold remain visible from both rooms.
    // Keep the leaves out of the static shell batch, including their trim.
    surround(g,width,h);
    if(!bridge){
      replicatorBay(g,h);
      return [center-width/2,center+width/2,h];
    }
    const hall=group(connector,bridgeX,0,wallByName.bridge.z),depth=readyDoor.depth;
    const lining=mat(0xb08251,.79,panelMap);
    box(hall,m.carpet,0,-.025,-depth/2,width+.18,.05,depth+.001);
    box(ceiling,lining,bridgeX,h+.024,wallByName.bridge.z-depth/2,width,.049,depth+.026);
    for(const sign of [-1,1]){
      box(hall,lining,sign*(width/2+.048),h/2,-depth/2,.096,h,depth+.005);
      const widthLeaf=width/2,leaf=group(hall,sign*width/4,0,-depth/2);
      leaves.push({leaf,width,sign});
      box(leaf,mat(0x978771,.53,panelMap),0,h/2,0,widthLeaf-.005,h,.068,.011);
      // Seal both faces of the bridge connection behind the rounded skins.
      box(leaf,trim,0,h/2,0,widthLeaf+.008,h+.02,.038+sign*.002);
      box(leaf,trim,-sign*(widthLeaf/2-.011),h/2,.034,.014,h,.007);
      box(leaf,trim,-sign*(widthLeaf/2-.01),h/2,-.034,.017,h,.005);
      deckLabel(s,leaf,-sign,'READY ROOM',-sign*width/4,1.608,-.038,true);
    }
    const hood=group(ceiling,bridgeX,0,wallByName.bridge.z);
    box(hood,upper,0,2.31,.104,1.291,.251,.24,.051);
    for(const [y,material] of [[2.225,warm],[2.386,strip]])
      box(hood,material,0,y,.131,1.292,.036,.214,.017);
    box(hood,copper,0,2.304,.128,1.296,.103,.223,.038);
    box(hood,trim,0,2.157,.074,1.235,.072,.197,.019);
    return [center-width/2,center+width/2,h];
  }
  function windowBay(root){
    const c=.206,w=.594,low=.282,high=2.103;
    const port=group(root,c,low,0);
    surround(port,w,high-low,true);
    const sky=mesh(ceiling,new T.SphereGeometry(26,64,32),basic(0xfffaff,decor.sky(),{side:T.BackSide}));
    sky.material.map.repeat.set(6,3);
    for(let i=0;i<10;i++){
      const dx=w+.038-.014*i,dy=high-low+.035-.014*i;
      const frame=rounded(0,(high-low)/2,dx,dy,.05);
      frame.holes.push(rounded(0,(high-low)/2,dx-.049,dy-.049,.032));
      extrude(port,i===0?m.bronze:i%2?black:m.pewter,frame,.032,-.034-i*.027,.0014);
    }
    for(const j of [-1,1])for(const y of [.28,.896,1.575])
      box(port,m.groove,j*(w/2-.015),y,-.031,.007,.167,.023,.003);
    return [c-w/2,c+w/2,high,low];
  }

  walls.forEach(({name,x,z,yaw,length:w},i)=>{
    const side=group(shell,x,0,z,yaw),half=w/2;
    function panel(l,r,low=0,high=2.188){
      if(r<=l)return;
      const n=Math.max(1,Math.round((r-l)/.371)),h=high-low;
      box(side,trim,(l+r)/2,(low+high)/2,-.062,r-l,h,.092);
      for(let k=0;k<n;k++)
        box(side,rose,l+(k+.5)*(r-l)/n,(low+high)/2,-.034,(r-l)/n-.0035,h,.067,.009);
      if(!low)box(side,copper,(l+r)/2,.034,.009,r-l,.068,.021,.004);
    }
    let opening;
    if(name==='bridge')opening=doorway(side,bridgeX-x,true);
    if(name==='alcove')opening=doorway(side,0,false);
    if(name==='port')opening=windowBay(side);
    if(opening){
      const [l,r,h,bottom]=opening;
      // Keep the wall backing clear of the inset jamb and header faces.
      const gap=bottom?0:.014;
      panel(-half,l-gap);panel(r+gap,half);panel(l-gap,r+gap,h+gap);
      if(bottom)panel(l,r,0,bottom);
    }else panel(-half,half);
    const first=runs[i]+1,last=runs[i+1]??perimeter.length;
    band(shell,rose,.064,2.128,0,first,last);
    band(shell,copper,0,.068,.017,first,last);
    const middle=perimeter[Math.round((first+last)/2)%perimeter.length];
    const run=perimeter[first],end=perimeter[last%perimeter.length];
    const len=Math.hypot(end[0]-run[0],end[1]-run[1]);
    if(len>.485){
      const yawCorner=-Math.atan2(end[1]-run[1],end[0]-run[0]);
      const seam=group(shell,middle[0],0,middle[1],yawCorner);
      box(seam,trim,0,1.132,.001,.006,2.122,.004);
    }
    for(let k=0;k<Math.ceil(w/1.36);k++)
      box(group(ceiling,x,0,z,yaw),trim,-half+w*k/Math.ceil(w/1.36),2.55,.058,.013,.735,.031,.003);
  });
  batch(shell);
  return (value,open)=>{
    for(const {leaf,width,sign} of leaves)leaf.position.x=sign*(width*.25+value*(width*.5+.006));
    for(const panel of privacy){
      panel.leaf.position.z=panel.track*Math.min(1,open*8);
      panel.leaf.position.x=panel.closed+(panel.open-panel.closed)*Math.max(0,(open*8-1)/7);
    }
  };
}
