import { perimeter,offsetPath,runs,walls,wallByName,bridgeX } from './plan.mjs';

// The perimeter starts at the sofa. Each strip follows the same rounded
// turns as the floor, including the reverse bend beside the display stand.
export function buildOfficeShell(s,decor,materials,ceiling){
  const {T,scene,pi,group,mesh,box,mat,basic,rounded,extrude,plane,glow,batch,palette:m}=s;
  const {rose,trim,black,strip,panelMap}=materials;
  const shell=group(scene),passages=group(ceiling),leaves=[];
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
    const half=width/2,b=window?.073:0;
    const outline=rounded(0,(h+.073-b)/2,width+.146,h+.073+b,.078);
    outline.holes.push(rounded(0,h/2,width,h,.071));
    extrude(g,gold,outline,.032,-.008,.003);
    const y0=window?0:-.08;
    for(const j of [-1,1]){
      const x=j*(half+.035);
      for(let y=y0+.096;y<h-.032;y+=.043)box(g,edge,x,y,.025,.066,.0037,.002);
      box(g,edge,j*(half+.069),h/2,.026,.007,h-.061,.009);
      for(const y of [.22*h,.716*h]){
        const face=group(g,x,y,.028);
        box(face,gold,0,0,0,.074,.111,.012,.004);
        for(const k of [-1,1])box(face,edge,0,k*.02,.008,.071,.006,.004).rotation.z=k*j*.48;
      }
      for(const y of (window?[0,h]:[h])){
        box(g,gold,x,y+(y?.02:-.02),.031,.082,.073,.017,.009).rotation.z=pi/4;
        box(g,edge,x,y+(y?.02:-.02),.043,.05,.05,.004).rotation.z=pi/4;
      }
      if(!window)box(g,gold,j*(half+.028),.035,.007,.094,.07,.069,.008);
    }
    for(const y of (window?[-.036,h+.036]:[h+.036]))
      for(let x=-half+.034;x<half;x+=.041)box(g,edge,x,y,.026,.0035,.064,.002);
  }

  function doorway(root,center,bridge){
    const g=group(root,center,0,0),width=bridge?.974:.956,h=2.107;
    const hall=group(g);
    const lining=mat(0xb08251,.79,panelMap);
    box(hall,lining,0,h/2,-1.196,width+.13,h+.04,.065);
    box(hall,m.carpet,0,-.025,-.604,width+.18,.051,1.21);
    box(hall,lining,0,h+.022,-.57,width,.057,1.18);
    for(const sign of [-1,1]){
      box(hall,lining,sign*(width/2+.048),h/2,-.591,.096,h,1.189);
      const x=sign*.096;
      const tall=sign<0?1.47:1.11;
      box(hall,m.bronze,x,1.254,-1.093,.095,tall,.146,.008);
      box(hall,m.lamp,x,1.254,-1.012,.071,tall-.324,.028,.006);
      glow(hall,x,1.25,-.983,.388,tall+.35,.43,0xffda82);
      if(bridge){
        const widthLeaf=width/2,leaf=group(g,sign*width/4,0,-.114);
        leaves.push({leaf,width,sign});
        box(leaf,mat(0x827763,.53,panelMap),0,h/2,0,widthLeaf-.005,h,.068,.011);
        box(leaf,trim,-sign*(widthLeaf/2-.011),h/2,.034,.014,h,.007);
      }
    }
    if(bridge){
      const hood=group(ceiling,bridgeX,0,wallByName.bridge.z);
      box(hood,upper,0,2.31,.104,1.291,.251,.24,.051);
      for(const [y,material] of [[2.225,warm],[2.386,strip]])
        box(hood,material,0,y,.131,1.292,.036,.214,.017);
      box(hood,copper,0,2.304,.128,1.296,.103,.223,.038);
      box(hood,trim,0,2.157,.074,1.235,.072,.197,.019);
    }else{
      box(hall,black,-width/2,.986,-.382,.037,.541,.316,.017);
      const light=new T.PointLight(0xffde96,1.37,2.16,1.5);
      light.position.set(.055,1.62,-.704);hall.add(light);
    }
    passages.attach(hall);
    surround(g,width,h);
    return [center-width/2,center+width/2,h];
  }
  function windowBay(root){
    const c=.206,w=.594,low=.282,high=2.103;
    const port=group(root,c,low,0);
    surround(port,w,high-low,true);
    const sky=mesh(ceiling,new T.SphereGeometry(14,64,32),basic(0xfffaff,decor.sky(),{side:T.BackSide}));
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
      panel(-half,l);panel(r,half);panel(l,r,h);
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
  return value=>{
    for(const {leaf,width,sign} of leaves)leaf.position.x=sign*width*(.25+value*.5);
  };
}
