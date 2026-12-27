import { bulwark, liftLobby, conferenceLobby, readyLobby, escapeLobby } from './bridge-plan.mjs';

const vaultNose=.902, vaultWidth=2.272, spring=2.915, browRise=.34, domeRise=.81;
// The central panes are flat. A crease leads into a descending arc
// with its steepest section tucked into the cornice.
function shoulder(u,flat){
  const r=Math.min(1,Math.max(0,(Math.abs(u)-flat)/(1-flat)));
  return .21*(1-r)+.79*Math.sqrt(Math.max(0,1-r*r));
}
export function viewerCrown(x){
  return spring+browRise*shoulder(x/vaultWidth,.502);
}

// A tapered barrel vault over the viewer joins a half ellipse over tactical.
// All the trim uses the same surface as the diffusers, even at the shoulder.
export function bridgeVault(s,ceiling,{hull,casework,edge,umber,luminous,stars}){
  const {pi,T,mesh,mat,basic,texture,gradient,group,box,patch,tube,rounded,extrude,lathe}=s;
  const centre=6.712,depth=3.74,radius=3.863;
  const path=(count,point)=>Array.from({length:count+1},(_,i)=>point(i/count));
  const width=t=>radius-(radius-vaultWidth)*(1-t)**1.87;
  const distance=centre-vaultNose;
  const mix=(a,b,f)=>a+(b-a)*f;
  function height(x,z){
    const t=Math.min(1,(z-vaultNose)/distance);
    if(z>=centre)return spring+domeRise*shoulder(Math.hypot(x/radius,(z-centre)/depth),.43);
    if(t===0)return viewerCrown(x);
    return spring+mix(browRise,domeRise,t*(2-t))*shoulder(x/width(t),.502-.072*t*t);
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

  // The longitudinal beam broadens at the grille and sweeps into the
  // forward pair of shoulders. The cross ribs terminate at its outer lips.
  const hub=1.607, hubY=3.51;
  const spineGrade=.087;
  const spineY=z=>3.223+spineGrade*(z-vaultNose);
  const spineWidth=z=>.523+.018*(z-vaultNose)+.325*Math.min(1,Math.max(0,(z-3.214)/.756))+
    .654*Math.max(0,z-4.871);
  function spine(u,v,lift=0){
    const z=mix(vaultNose,5.403,v);
    return [(2*u-1)*spineWidth(z),spineY(z)+lift,z];
  }
  patch(ceiling,hull,2,64,(u,v)=>spine(u,v));
  for(const side of [0,1]){
    patch(ceiling,hull,1,64,(u,v)=>spine(side,v,.246*u));
    tube(ceiling,casework,.017,path(52,t=>spine(side,t,.009)),false,72);
  }
  for(const t of [.071,.184,.297,.41,.523]){
    const z=vaultNose+distance*t,stop=spineWidth(z)/width(t),crease=.502-.072*t*t;
    for(const side of [-1,1]){
      // Preserve the bend where the flat pane meets the shoulder.
      const rib=[...path(10,u=>fore(side*mix(stop,crease,u),t,.011)),
        ...path(36,u=>{
          const r=Math.sin(pi*u/2);
          return fore(side*mix(crease,1,r),t-(.04+.105*t)*r*(2-r),.011);
        }).slice(1)];
      tube(ceiling,edge,.019,rib,false,68);
    }
  }
  // Pitch the light and the grille with the beam. The dark slats sit
  // inside a broad softly bevelled opening.
  function fitting(z){
    const g=group(ceiling,0,spineY(z),z);
    g.rotation.x=pi/2-Math.atan(spineGrade);
    return g;
  }
  const lamp=fitting(2.215);
  extrude(lamp,edge,rounded(0,0,.516,2.201,.105),.019,0,.015);
  extrude(lamp,luminous,rounded(0,0,.448,2.149,.091),.015,.025,.007);
  const vent=fitting(4.373),grille=mat(0x3e2b2b,.63);
  function grilleFrame(m,w,h,depth,z,bevel){
    const rim=extrude(vent,m,rounded(0,0,w,h,.145),depth,z,bevel);
    const p=rim.geometry.attributes.position;
    for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)*(1+.235*p.getY(i)));
    rim.geometry.computeVertexNormals();
  }
  grilleFrame(edge,1.072,1.25,.023,0,.017);
  grilleFrame(grille,.983,1.165,.014,.032,.006);
  for(let i=-13;i<=13;i++){
    const w=(.98-.123*Math.max(0,Math.abs(i)-11)**2/4)*(1+.235*i*.042);
    box(vent,umber,0,i*.042,.055,w,.017,.026,.007);
  }

  // Unwrap each of the three fans between the broad structural members.
  // A rib starts on a circle and ends on either the ellipse or the straight
  // fore section. Using one perimeter coordinate keeps the split continuous.
  function spoke(inner,outer,v,drop){
    const t=1-(1-v)**2;
    const extra=Math.max(0,Math.abs(outer)-pi/2);
    const a=Math.sign(outer)*Math.min(Math.abs(outer),pi/2);
    const [x,,z]=extra?fore(Math.sign(outer),1-extra*depth/distance):stern(1,a);
    const px=mix(hub*Math.sin(inner),x,t),pz=mix(centre+hub*Math.cos(inner),z,t);
    return [px,height(px,pz)-drop,pz];
  }
  for(const side of [-1,1]){
    for(const [inner,outer] of [[.78,.772],[2.514,2.185]]){
      function beam(u,v,lift=0){
        const flare=.104+.112*Math.max(0,1-v/.119);
        const p=spoke(side*(inner+u*flare),side*(outer+u*.081),v,.08);
        p[1]+=.147*lift-.121*Math.max(0,1-v/.23);
        return p;
      }
      patch(ceiling,hull,12,52,(u,v)=>beam(2*u-1,v));
      for(const j of [-1,1]){
        patch(ceiling,hull,1,52,(u,v)=>beam(j,v,u));
        tube(ceiling,casework,.014,path(48,t=>beam(j,t,.05)),false,72);
      }
    }
  }
  for(const [a,b,c,d] of [[-2.514,-.78,-2.185,-.772],[-.78,.78,-.772,.772],[.78,2.514,.772,2.185]]){
    for(const k of [.25,.75]){
      const fork=.226;
      function rib(offset,t){
        const spread=Math.max(0,(t-fork)/(1-fork));
        // Each pair pinches at the crossbar, then splays into two
        // separate curved outer panels.
        const split=.034+.031*Math.max(0,1-t/fork)+.088*spread*(2-spread);
        return spoke(mix(a,b,k+offset*split),mix(c,d,k+offset*split),t,.014);
      }
      for(const side of [-1,1]){
        tube(ceiling,edge,.017,path(12,u=>rib(side,fork*u)),false,20);
        tube(ceiling,edge,.017,path(44,u=>rib(side,mix(fork,1,u))),false,68);
      }
      tube(ceiling,edge,.015,path(6,t=>rib(2*t-1,fork)),false,10);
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
  for(const a of [-2.318,-1.642,-.976,-.012,.976,1.642,2.318]){
    const port=group(skylight,hub*Math.sin(a),.103,hub*Math.cos(a),a);
    box(port,casework,0,0,.014,.242,.099,.028,.013);
    box(port,grille,0,0,.031,.206,.066,.013,.005);
    for(let j=-1;j<=1;j++)box(port,edge,0,.017*j,.039,.195,.005,.004);
  }
  // The perimeter moulding dies into the viewer at both ends. There is
  // no transverse tube cutting across the brow of the viewer.
  const rim=[...path(48,u=>fore(1,u)),...path(128,u=>stern(1,pi*(.5-u))).slice(1),
    ...path(48,u=>fore(-1,1-u)).slice(1)];
  // A moulded cove under the diffusers turns continuously from the
  // sides of the viewer into the round cornice above the rear stations.
  const roll=[[.014,.048],[-.032,.029],[-.052,.008],[-.056,-.029],
    [-.029,-.068],[.021,-.089],[.073,-.081],[.125,-.052],[.183,-.012],[.206,.007]];
  patch(ceiling,hull,rim.length-1,roll.length-1,(u,v)=>{
    const i=Math.round(u*(rim.length-1)),[x,y,z]=rim[i];
    const [a,,b]=rim[Math.max(0,i-1)],[c,,d]=rim[Math.min(rim.length-1,i+1)];
    const [r,h]=roll[Math.round(v*(roll.length-1))],f=r/Math.hypot(c-a,d-b);
    return [x+f*(d-b),y+h,z-f*(c-a)];
  });
  tube(ceiling,edge,.011,rim.map(([x,y,z])=>[x,y-.084,z]),false,288);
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
