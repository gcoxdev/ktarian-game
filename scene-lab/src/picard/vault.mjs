import { bulwark, displaySeamOffset, liftLobby, conferenceLobby, readyLobby, escapeLobby } from './bridge-plan.mjs';

const vaultNose=.902, vaultWidth=2.272, spring=2.915, browRise=.323, domeRise=.81;
// The central panes are flat. A crease leads into a descending arc
// with its steepest section tucked into the cornice.
function shoulder(u,flat,slope=.21){
  const r=Math.min(1,Math.max(0,(Math.abs(u)-flat)/(1-flat)));
  return slope*(1-r)+(1-slope)*Math.sqrt(Math.max(0,1-r*r));
}
const creaseAt=t=>.56-.13*t*t;
const shoulderAt=(u,t)=>shoulder(u,creaseAt(t),.58-.37*t*t);
export function viewerCrown(x){
  return spring+browRise*shoulderAt(x/vaultWidth,0);
}

// A tapered barrel vault over the viewer joins a half ellipse over tactical.
// All the trim uses the same surface as the diffusers, even at the shoulder.
export function bridgeVault(s,ceiling,{hull,casework,edge,umber,luminous,stars},brow){
  const {pi,T,mesh,mat,basic,texture,gradient,group,box,patch,tube,extrude,lathe}=s;
  const centre=6.712,depth=3.55,radius=3.79,hub=1.607,hubY=3.51;
  const path=(count,point)=>Array.from({length:count+1},(_,i)=>point(i/count));
  const width=t=>radius-(radius-vaultWidth)*(1-t)**1.87;
  const distance=centre-vaultNose;
  const mix=(a,b,f)=>a+(b-a)*f;
  function height(x,z){
    const t=Math.min(1,(z-vaultNose)/distance);
    if(z>=centre)return spring+domeRise*shoulder(Math.hypot(x/radius,(z-centre)/depth),.43);
    if(t===0)return viewerCrown(x);
    // The flat centre reaches its full height at the front of the ring.
    const rise=Math.max(0,Math.min(1,(z-1)/(centre-hub-1)));
    return spring+mix(browRise,domeRise,rise*(2-rise))*shoulderAt(x/width(t),t);
  }
  function fore(u,t,drop=0){
    const x=width(t)*u,z=vaultNose+distance*t;
    return [x,height(x,z)-drop,z];
  }
  function stern(u,a){
    const x=radius*u*Math.sin(a),z=centre+depth*u*Math.cos(a);
    return [x,height(x,z),z];
  }
  const diffuser=basic(0xffffff,texture(8,256,(c,w,h)=>{
    gradient(c,w,h,[[0,'#ffdf91'],[.026,'#fff0b9'],[.16,'#fffdf6'],[.54,'#ffffff'],[1,'#fff6d8']]);
  }),{side:T.DoubleSide});
  diffuser.map.wrapT=T.ClampToEdgeWrapping;
  for(const side of [-1,1]){
    patch(ceiling,diffuser,44,64,(u,v)=>fore(side*Math.sin(v*pi/2),u));
  }
  patch(ceiling,diffuser,128,48,(u,v)=>stern(Math.sin(v*pi/2),(u-.5)*pi));

  // Follow the diffuser at a constant depth. The lower face runs from
  // the 3.031 m lip of the viewer to the underside of the circular frame.
  const beamDepth=spring+domeRise-(hubY+.008);
  const spineY=z=>height(0,z)-beamDepth;
  const spineWidth=z=>mix(.555,.85,Math.max(0,Math.min(1,(z-3.24)/.76)));
  const edgeRows=[];
  const grille=mat(0x24161a,.74,null,{side:T.DoubleSide});
  const lampStart=1.121,lampEnd=3.255,ventStart=3.555,ventEnd=5.015;
  function beamPoint(x,z,lift=0){return [x,spineY(z)+lift,z]}
  // Build the underside in strips around two actual holes. The same
  // rounded contour defines each opening, its return and its inset face.
  function opening(start,end,r,halfWidth,lift,material,name){
    function contour(t,inset){
      const z=start+r+(end-start-2*r)*Math.max(0,Math.min(1,(t-.2)/.6));
      const a=pi/2*(Math.min(0,t*5-1)+Math.max(0,t*5-4));
      return [halfWidth(z)-r+(r-inset)*Math.cos(a),z+(r-inset)*Math.sin(a)];
    }
    const n=70,bevel=.018;
    for(let i=1;i<=n;i++)edgeRows.push(contour(i/n,0)[1]);
    for(const side of [-1,1]){
      patch(ceiling,hull,1,n,(u,v)=>{
        const [x,z]=contour(v,0);
        return beamPoint(side*mix(x,spineWidth(z),u),z);
      }).name='Spine underside';
    }
    const profile=[[0,0],[.006,.001],[.012,.004],[.016,.01],[bevel,.018],[bevel,lift]];
    patch(ceiling,hull,2*n+2,profile.length-1,(u,v)=>{
      const [offset,y]=profile[Math.round(v*(profile.length-1))];
      const i=Math.round(u*(2*n+2))%(2*n+2);
      const [x,z]=contour(i<=n?i/n:(2*n+1-i)/n,offset);
      return beamPoint(i<=n?x:-x,z,y);
    });
    patch(ceiling,material,2,n,(u,v)=>{
      const [x,z]=contour(v,bevel);
      return beamPoint((2*u-1)*x,z,lift);
    }).name=name;
  }
  function crossPiece(z0,z1){
    edgeRows.push(...path(12,t=>mix(z0,z1,t)).slice(edgeRows.length?1:0));
    patch(ceiling,hull,4,12,(u,v)=>{
      const z=mix(z0,z1,v);
      return beamPoint((2*u-1)*spineWidth(z),z);
    }).name='Spine underside';
  }
  crossPiece(vaultNose,lampStart);
  opening(lampStart,lampEnd,.105,()=>.232,.142,luminous,'Recessed strip');
  crossPiece(lampEnd,ventStart);
  const ventWidth=z=>spineWidth(z)-.39;
  opening(ventStart,ventEnd,.098,ventWidth,.129,grille,'Grille recess');
  // Trim the back edge to the ring so the broad shoulders meet it flush.
  const join=x=>centre-Math.sqrt((hub-.015)**2-x*x);
  patch(ceiling,hull,64,5,(u,v)=>{
    const x=(2*u-1)*spineWidth(ventEnd);
    return beamPoint(x,mix(ventEnd,join(x),v));
  }).name='Spine underside';
  // Share the exact underside vertices at the bends. Round off the edge
  // within the side profile so there is no separate projecting trim.
  edgeRows.push(...path(5,t=>mix(ventEnd,join(spineWidth(ventEnd)),t)).slice(1));
  const edgeProfile=[[0,0],[.006,.001],[.01,.004],[.012,.009],[.012,beamDepth+.005]];
  for(const side of [-1,1]){
    patch(ceiling,hull,edgeProfile.length-1,edgeRows.length-1,(u,v)=>{
      const [dx,dy]=edgeProfile[Math.round(u*(edgeProfile.length-1))];
      const z=edgeRows[Math.round(v*(edgeRows.length-1))];
      return beamPoint(side*(spineWidth(z)+dx),z,dy);
    }).name='Spine side';
  }
  for(let i=0;i<34;i++){
    const z=mix(ventStart+.055,ventEnd-.055,i/33);
    const w=ventWidth(z)-.018;
    box(ceiling,umber,0,spineY(z)+.113,z,2*w,.032,.018,.005).name='Grille slat';
  }

  // Project the forward display seam along the sloping side wall. Space
  // the ribs evenly up to that plane, including the bends at the rim.
  const [[x1,z1],[x2,z2]]=bulwark;
  const firstRib=vaultNose+.70;
  const lastRib=(z1+z2)/2-displaySeamOffset*(z2-z1)/Math.hypot(x2-x1,z2-z1);
  for(let i=0;i<5;i++){
    const z=mix(firstRib,lastRib,i/4),t=(z-vaultNose)/distance;
    const stop=spineWidth(z)/width(t),crease=creaseAt(t);
    for(const side of [-1,1]){
      const rib=[...path(10,u=>fore(side*mix(stop,crease,u),t,.011)),
        ...path(36,u=>fore(side*mix(crease,1,Math.sin(pi*u/2)),t,.011)).slice(1)];
      tube(ceiling,edge,.02,rib,false,68).name='Vault cross rib';
    }
  }

  // Measure the half-width along both the hub and the rim in metres, so
  // each hourglass narrows at its waist before flaring at the other end.
  const firstLocker=(bulwark[1][1]+bulwark[2][1])/2;
  const rear=[.693,.701],forward=[2.142,pi/2+(centre-firstLocker)/depth];
  function spoke(inner,outer,t,offset,drop){
    const from=inner+offset/hub,to=outer+offset/depth;
    const extra=Math.abs(to)-pi/2;
    const [x,,z]=extra>0?fore(Math.sign(to),1-extra*depth/distance):stern(1,to);
    const px=mix((hub-.009)*Math.sin(from),x,t),pz=mix(centre+(hub-.009)*Math.cos(from),z,t);
    return [px,height(px,pz)-drop,pz];
  }
  const radial=v=>1-(1-v)**2,waist=.36;
  for(const side of [-1,1]){
    for(const [inner,outer] of [rear,forward]){
      function beam(u,v,lift=0){
        const t=radial(v);
        const narrow=Math.max(0,1-t/waist),spread=Math.max(0,(t-waist)/(1-waist));
        const half=.14+.196*narrow**1.35+.19*spread**1.45;
        const drop=.116+.092*narrow**2-.075*spread**6;
        const p=spoke(side*inner,side*outer,t,u*half,drop);
        p[1]+=lift*(drop+.009);
        return p;
      }
      patch(ceiling,hull,12,64,(u,v)=>beam(2*u-1,v)).name='Solid hourglass';
      for(const j of [-1,1]){
        patch(ceiling,hull,1,64,(u,v)=>beam(j,v,u));
        tube(ceiling,casework,.011,path(64,t=>beam(j,t,.077)),false,88);
      }
    }
  }
  // One pair of outlined panels over the aft bank and another on each
  // side. Place the crossbar at exactly the same radius as the solid waist.
  const mirror=pair=>pair.map(a=>-a);
  for(const [[a,b],[c,d]] of [[mirror(forward),mirror(rear)],[mirror(rear),rear],[rear,forward]]){
    for(const k of [.317,.683]){
      function rib(side,t){
        const spread=Math.max(0,(t-waist)/(1-waist));
        const half=t<waist?mix(.21,.099,t/waist):mix(.099,.564,spread*(1.46-.46*spread));
        return spoke(mix(a,c,k),mix(b,d,k),t,side*half,.015);
      }
      for(const side of [-1,1]){
        tube(ceiling,edge,.017,path(12,u=>rib(side,waist*u)),false,20).name='Hourglass upper rib';
        tube(ceiling,edge,.017,path(44,u=>rib(side,mix(waist,1,radial(u)))),false,68);
      }
      tube(ceiling,edge,.015,path(6,t=>rib(2*t-1,waist)),false,10).name='Hourglass crossbar';
    }
  }

  // Annular frame with a deep inner reveal. Only the glass covers the
  // centre so the view up into the recess works from oblique angles too.
  const windowMap=stars.clone();windowMap.repeat.set(.45,.96);
  const sky=basic(0xffffff,windowMap,{side:T.DoubleSide});
  const skylight=group(ceiling,0,hubY,centre);
  lathe(skylight,mat(0xa2855a,.92,null,{side:T.DoubleSide}),0,0,0,[[1.094,.148],[1.099,.111],[1.155,.104],[1.205,.077],
    [1.257,.014],[1.27,.003],[1.572,.003],[1.602,.008],[1.616,.03],[1.616,.23]]);
  const glass=mesh(skylight,new T.CircleGeometry(1.115,144),sky,0,.143,0);
  glass.rotation.x=pi/2;
  for(const [r,y,w,m] of [[1.607,.029,.011,casework],[1.27,.007,.007,edge],
    [1.15,.104,.009,umber],[1.102,.111,.011,casework]]){
    const circle=mesh(skylight,new T.TorusGeometry(r,w,10,144),m,0,y,0);
    circle.rotation.x=pi/2;
  }
  for(const a of [-2.46,-1.412,-.976,-.012,.976,1.412,2.46]){
    const port=group(skylight,hub*Math.sin(a),.103,hub*Math.cos(a),a);
    box(port,casework,0,0,.014,.228,.099,.028,.013);
    box(port,grille,0,0,.031,.206,.066,.013,.005);
    for(let j=-1;j<=1;j++)box(port,edge,0,.017*j,.039,.195,.005,.004);
  }
  // Keep each light edge straight or bowed as built. Use distance along
  // the wall to pair it with the much smoother outline of the diffuser.
  // Subdivide long chords so the upper lip stays round over the monitors.
  // Offsetting adjacent light strips into the room gives them a small
  // overlap. Join those endpoints before lofting to avoid folded faces.
  const wall=[];
  for(const point of brow){
    const last=wall.at(-1);
    if(last&&Math.hypot(point[0]-last[0],point[2]-last[2])<.018){
      wall[wall.length-1]=point.map((x,k)=>(x+last[k])/2);
    }else wall.push(point);
  }
  const base=[wall[0]],arc=[0];
  for(let i=1;i<wall.length;i++){
    const a=wall[i-1],b=wall[i];
    const span=Math.hypot(b[0]-a[0],b[2]-a[2]),steps=Math.ceil(span/.072);
    for(let j=1;j<=steps;j++){
      const t=j/steps;
      base.push([mix(a[0],b[0],t),mix(a[1],b[1],t*t*(3-2*t)),mix(a[2],b[2],t)]);
      arc.push(arc.at(-1)+span/steps);
    }
  }
  const rearLength=pi*depth,run=distance*2+rearLength;
  const rim=arc.map(s=>{
    const t=s*run/arc.at(-1);
    if(t<distance)return fore(1,t/distance);
    if(t>distance+rearLength)return fore(-1,(run-t)/distance);
    return stern(1,pi/2-(t-distance)/depth);
  });
  // A quarter ellipse starts upright at the wall, then flattens under
  // the vault. Roll the same surface up into the thin diffuser bead.
  const bevel=22,roll=[[-.016,-.069],[-.031,-.062],[-.044,-.047],
    [-.048,-.029],[-.045,-.012],[-.034,-.003],[-.021,.001],[.012,.024]];
  // At the viewer, turn the cove down into the two door jambs. Ease
  // the extra height out along the wall and keep the rim tangent flat.
  const fromEnd=arc.map(s=>Math.min(s,arc.at(-1)-s));
  const turn=fromEnd.map(s=>Math.max(0,1-s/.41)**2);
  const lip=fromEnd.map(s=>(1+Math.cos(pi*Math.min(1,s/1.6)))/2);
  const lipDrop=.082,lipDepth=.17;
  function covePoint(i,j){
    const [x,y,z]=rim[i],[a,b,c]=base[i];
    if(j<=bevel){
      const t=j*pi/(2*bevel),w=Math.cos(t);
      return [mix(x,a,w),mix(b-.35*turn[i],y-.071-lipDrop*lip[i],Math.sin(t)),
        mix(z+lipDepth*lip[i],c+.107*turn[i],w)];
    }
    const [p,,q]=rim[Math.max(0,i-1)],[r,,s]=rim[Math.min(rim.length-1,i+1)];
    const [offset,h]=roll[j-bevel-1],scale=offset/Math.hypot(r-p,s-q);
    const f=lip[i]*(1-(j-bevel)/roll.length);
    return [x+scale*(s-q),y+h-lipDrop*f,z-scale*(r-p)+lipDepth*f];
  }
  const rows=bevel+roll.length;
  patch(ceiling,hull,rim.length-1,rows,(u,v)=>
    covePoint(Math.round(u*(rim.length-1)),Math.round(v*rows))).name='Vault cove';
  // Return the curved ends into the viewer surround and close the
  // underside of each jamb where it meets the light over the doorway.
  for(const side of [-1,1]){
    const at=k=>side>0?k:rim.length-1-k;
    const [x,,z]=covePoint(at(0),0);
    const foot=[x,-.02,z],back=vaultNose-.028;
    patch(ceiling,hull,rows+1,1,(u,v)=>{
      const j=Math.round(u*(rows+1))-1;
      const [a,b,c]=j<0?foot:covePoint(at(0),j);
      return [a,b,mix(c,back,v)];
    }).name='Viewer cove return';
    const steps=turn.findIndex((_,i)=>turn[at(i)]===0);
    patch(ceiling,hull,steps+1,1,(u,v)=>{
      const k=Math.round(u*(steps+1))-1;
      const [a,b,c]=k<0?foot:covePoint(at(k),0);
      return [a+side*.092*v,b,c-.065*v];
    });
    patch(ceiling,hull,1,1,(u,v)=>[x+side*.092,mix(foot[1],base[at(0)][1],v),mix(z-.065,back,u)]);
  }
  tube(ceiling,umber,.011,rim.map(([x,y,z])=>[x,y+.017,z]),false,288);
  const reverse=points=>points.slice().reverse();
  const perimeter=[...escapeLobby.outline,...bulwark.slice(1,-1),
    ...conferenceLobby.outline,[2.971,11.51],[-2.971,11.51],...liftLobby.outline,
    ...reverse(bulwark.slice(1,-1)).map(([x,z])=>[-x,z]),...readyLobby.outline,
    ...reverse(rim).map(([x,,z])=>[x,z])];
  function plan(points){return points.map(([x,z])=>new T.Vector2(x,-z))}
  const top=new T.Shape(plan(perimeter));
  const outside=extrude(ceiling,hull,top,.163,0);
  outside.rotation.x=-pi/2;outside.position.y=spring;
  return diffuser;
}
