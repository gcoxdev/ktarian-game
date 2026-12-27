import { deck, bathStart, hullZ, rightEnd, washroomPlan } from './plan.mjs';

// Fixed fixtures. Put the counter and shower tray below the floor-plan cut.
export function buildWashroom(s,walls,section) {
  const {T,pi,tau,scene,group,mesh,mat,basic,box,rod,cylinder,lathe,rounded,extrude,
    shadow,texture,gradient,grain,palette:m}=s;
  const porcelain=mat(0xf6efdf,.19),brass=mat(0xd6c5aa,.26,null,{metalness:.49});
  const putty=mat(0xa18b79,.7),smoke=mat(0x534857,.3),wash=mat(0x9ca8ae,.41);
  const light=basic(0xfff4db);
  const fixed=group(scene);
  // Local X runs along the wall to the right as seen from the bedroom.
  // The basin occupies the right half, leaving a drawer on the left.
  const unit=washroomPlan.vanity;
  const {width,depth,height,counter,drawers,mirrorWidth:w,mirrorHeight:h}=unit;
  const vanity=group(fixed,unit.x,0,unit.z,-pi/2);
  const frame=group(walls,unit.x,0,unit.z,-pi/2);
  const span=width-.006,lip=.025,front=depth-.023,kick=.087;
  const enamel=mat(0xc7b39a,.62,m.sand.map);
  shadow(vanity,0,.006,depth*.62,width*1.38,depth*2.3,.84,true);
  box(vanity,m.dark,0,kick/2,.11,span,kick,.22,.008);
  // Stop the solid cabinet below the bowl and close the top with a
  // shallow false front under the sink.
  const bottom=.165,largeRows=2,largeRatio=1.7;
  const small=(counter-lip-bottom)/(drawers.length+largeRows*(largeRatio-1));
  box(vanity,smoke,0,(kick+counter-lip-small)/2,(front-.014)/2,
    span,counter-lip-small-kick,front-.014,.007);
  box(vanity,enamel,0,(kick+bottom)/2,front/2,span,bottom-kick,front,.004);
  const inset=span-.055;
  for(const sign of [-1,1])
    box(vanity,enamel,sign*(inset+.0275)/2,(counter-lip+bottom)/2,front/2,
      .0275,counter-lip-bottom,front,.003);
  let y=bottom;
  for(const [i,count] of drawers.entries()){
    const row=small*(i<largeRows?largeRatio:1),top=i===drawers.length-1;
    const size=inset/(top?2:count);
    if(top){
      box(vanity,smoke,-inset/4,y+row/2,(front-.014)/2,size,row,front-.014);
      box(vanity,enamel,inset/4,y+row/2,front-.01,size,row,.02,.003);
    }
    for(let col=0;col<count;col++){
      const x=-inset/2+size*(col+.5);
      box(vanity,enamel,x,y+row/2,front-.007,size-.005,row-.005,.018,.003);
      // Small recessed pulls sit at the lower right of each flush face.
      const px=x+size/2-.018,py=y+.023;
      rod(vanity,brass,.0105,[px,py,front+.002],[px,py,front+.004]);
      rod(vanity,m.groove,.008,[px,py,front+.004],[px,py,front+.005]);
    }
    y+=row;
  }

  // The jambs and head are part of the end wall. Only the lining, lamp
  // and glass sit behind the opening, with the slab flush at its lip.
  box(frame,enamel,0,height/2,-.003,width+.036,height+.028,.02);
  box(frame,m.bronze,0,height-.006,.16,span-.15,.014,.126,.005);
  box(frame,light,0,height-.014,.16,span-.165,.009,.109,.004);

  // Recess the shallow oval washbasin into a thin slab. All plumbing
  // stays within the depth of the cabinet.
  const sink=span*.228,bowlZ=.178,ratio=.66;
  const slab=rounded(0,-depth/2,span-.002,depth-.008,.012);
  const sinkHole=new T.Path();
  sinkHole.absellipse(sink,-bowlZ,.123,.123*ratio,0,tau,true);
  slab.holes.push(sinkHole);
  const top=extrude(vanity,porcelain,slab,lip-.008,0,.004);
  top.rotation.x=-pi/2;top.position.y=counter-lip+.004;
  const ceramic=porcelain.clone();ceramic.side=T.DoubleSide;
  const basin=[[0,-.096]];
  for(let i=0;i<=30;i++){
    const angle=pi*i/60;
    basin.push([.017+.096*Math.sin(angle),-.004-.092*Math.cos(angle)]);
  }
  basin.push([.115,.001],[.119,.004],[.127,.004],[.132,.002],[.135,-.002],[.135,-.013]);
  lathe(vanity,ceramic,sink,counter,bowlZ,basin).scale.z=ratio;
  cylinder(vanity,m.steel,sink,counter-.095,bowlZ,.017,.006);
  for(let i=0;i<8;i++)cylinder(vanity,smoke,sink+.01*Math.cos(i*pi/4),
    counter-.092,bowlZ+.01*Math.sin(i*pi/4),.0015,.001);
  const tap=group(vanity,sink,counter,.058);
  lathe(tap,m.steel,0,0,0,[[0,0],[.026,0],[.026,.005],[.023,.01],[.016,.015],[.014,.039]]);
  s.tube(tap,m.steel,.012,[[0,.018,0],[0,.08,0],[0,.093,.011],[0,.097,.035],
    [0,.096,.076],[0,.089,.094],[0,.073,.099]],false,56);
  cylinder(tap,brass,0,.072,.099,.014,.012);
  cylinder(tap,smoke,0,.066,.099,.011,.002);
  for(const x of [-.061,.061]){
    lathe(tap,m.steel,x,0,.005,[[0,0],[.022,0],[.022,.005],[.016,.011],[.014,.021],
      [.019,.024],[.019,.034],[.016,.037],[0,.037]]);
    box(tap,m.steel,x+Math.sign(x)*.019,.03,.005,.054,.009,.014,.004);
    cylinder(tap,x>0?wash:m.plum,x,.037,.005,.009,.002);
  }

  const my=(counter+height-.05)/2;
  for(const [extra,z,material] of [[.047,.012,m.trim],[.035,.017,m.dark],[.012,.022,m.steel]]){
    extrude(frame,material,rounded(0,my,w+extra,h+extra,.037+extra/2),.008,z,.002);
  }
  const reflection=new T.WebGLRenderTarget(768,Math.round(768*h/w));
  const mirrorGeo=new T.ShapeGeometry(rounded(0,0,w,h,.037));
  const {position,uv}=mirrorGeo.attributes;
  for(let i=0;i<uv.count;i++)uv.setXY(i,.5-position.getX(i)/w,.5+position.getY(i)/h);
  const offset=.033;
  const mirror=mesh(frame,mirrorGeo,basic(0xe6ebff,reflection.texture),0,my,offset);
  mirror.userData.keep=true;
  const reflected=new T.PerspectiveCamera();
  reflected.rotation.y=pi/2;
  const surface=frame.position.x-offset;
  mirror.updateWorldMatrix(true,false);
  const bounds=new T.Box3().setFromObject(mirror);
  const frustum=new T.Frustum(), projection=new T.Matrix4();
  // The four edges of the mirror are an off-axis frustum. Its near plane
  // clips the wall behind the glass, even in the oblique bedroom views.
  function reflect(renderer,camera) {
    const {x,y,z}=camera.position,near=surface-x;
    if(near<.02)return;
    camera.updateMatrixWorld();
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    if(!frustum.setFromProjectionMatrix(projection).intersectsBox(bounds))return;
    const center=z-unit.z,dy=my-y;
    reflected.position.set(surface+near,y,z);
    reflected.projectionMatrix.makePerspective(center-w/2,center+w/2,dy+h/2,dy-h/2,near,120);
    reflected.projectionMatrixInverse.copy(reflected.projectionMatrix).invert();
    const saved=renderer.getRenderTarget();
    mirror.visible=false;
    renderer.setRenderTarget(reflection);
    renderer.render(scene,reflected);
    renderer.setRenderTarget(saved);
    mirror.visible=true;
  }

  // A single wall runs from the bedroom partition around the shower
  // entrance, turns back at the corner and continues behind the toilet.
  // Use the same footprint for the full-height wall and its plan cut.
  const {shower,head:wc}=washroomPlan;
  const {x:sx,z:sz,base,ceiling,screenTop,opening,face,right,liner}=shower;
  const tray=group(fixed,sx,0,sz),stall=group(walls,sx,0,sz);
  const half=opening/2,entryDepth=face-sz,corner=.045;
  // The horizontal dimensions of the tray and emitter rings are defined
  // on a 70 cm radius. Keep the floor height and overhead clearance fixed.
  const radial=shower.radius/.7,screenRadius=liner+.02;
  const pocket=liner+.011,cut=Math.asin(half/pocket);
  const footprint=new T.Shape();
  footprint.moveTo(bathStart,-hullZ(bathStart));
  footprint.lineTo(rightEnd,-hullZ(rightEnd));
  footprint.lineTo(rightEnd,-wc.wall);
  footprint.lineTo(right+corner,-wc.wall);
  footprint.quadraticCurveTo(right,-wc.wall,right,-wc.wall-corner);
  footprint.lineTo(right,corner-face);
  footprint.quadraticCurveTo(right,-face,right-corner,-face);
  footprint.lineTo(sx+half,-face);
  footprint.absarc(sx,-sz,pocket,cut-pi/2,pi*1.5-cut);
  footprint.lineTo(sx-half,-face);
  footprint.lineTo(bathStart,-face);
  footprint.closePath();
  for(const [root,material,y,h] of [[walls,m.cream,0,deck.height],[section,putty,1.19,.04]]){
    const wall=extrude(root,material,footprint,h,0);
    wall.rotation.x=-pi/2;wall.position.y=y;
  }
  const header=deck.height-ceiling,track=liner+.005;
  box(stall,m.cream,0,ceiling+header/2,(entryDepth+track)/2,opening,header,entryDepth-track);
  s.frameTrim(group(stall,0,0,entryDepth),opening,ceiling);
  const thresholdStart=.393*radial,thresholdEnd=entryDepth+.018;
  box(tray,m.pewter,0,base/2,(thresholdStart+thresholdEnd)/2,
    opening+.012,base,thresholdEnd-thresholdStart,.012);
  for(const z of [entryDepth-.052,entryDepth-.086])
    box(tray,brass,0,base,z,opening-.022,.004,.008,.002);
  function skirting(x,z,endX,endZ){
    const width=Math.hypot(endX-x,endZ-z);
    const trim=group(walls,(x+endX)/2,0,(z+endZ)/2,-Math.atan2(endZ-z,endX-x));
    box(trim,m.lining,0,.051,0,width,.102,.035,.009);
    shadow(trim,0,.005,-.01,width*1.17,.6,.68,true);
  }
  skirting(bathStart,face,sx-half-.079,face);
  skirting(sx+half+.079,face,right-.032,face);
  skirting(right,face-.032,right,wc.wall);
  skirting(right,wc.wall,rightEnd,wc.wall);
  const plate=group(tray);
  plate.scale.set(radial,1,radial);
  shadow(plate,0,.007,0,1.9,1.9,.83);
  lathe(plate,m.dark,0,0,0,[[0,0],[.674,0],[.683,.004],[.692,.014],[.694,.022],[.691,.032],[0,.032]]);
  lathe(plate,m.lining,0,0,0,[[0,.03],[.682,.03],[.688,.033],[.689,.041],[.686,.049],[.679,.055],
    [.666,.058],[.649,.058],[.644,.055],[.638,.053],[.615,.053],[.614,.06],[.605,base],[0,base]]);
  cylinder(plate,brass,0,.057,0,.651,.005);
  cylinder(plate,porcelain,0,base-.004,0,.607,.009);
  for(let j=0;j<5;j++){
    const rim=.187+.072*j;
    mesh(plate,new T.TorusGeometry(rim,.003,12,144),wash,0,base,0).rotation.x=-pi/2;
  }
  cylinder(plate,brass,0,base+.001,0,.108,.004);
  cylinder(plate,wash,0,base+.003,0,.097,.003);
  for(let i=0;i<24;i++){
    const a=tau*i/24;
    box(plate,m.steel,.555*Math.sin(a),base+.001,.555*Math.cos(a),.006,.003,i%3?.023:.041).rotation.y=a;
  }

  // The rear liner curves forward above shoulder level. Its rim and
  // every concentric emitter meet a single horizontal ceiling plane.
  const gap=Math.asin((half+.009)/liner);
  function band(g,material,r,from,to,bottom,upper,rows=1){
    const skin=material.clone();skin.side=T.DoubleSide;
    s.patch(g,skin,Math.ceil(192*(to-from)/tau),rows,(u,v)=>{
      const a=from+(to-from)*u,y=bottom+v*(upper-bottom);
      return [r*Math.sin(a),y,shower.liningZ(r*Math.cos(a),y)];
    });
  }
  band(stall,wash,liner,gap,tau-gap,.034,ceiling,48);
  for(const a of [gap,pi/2,pi*1.5,tau-gap]){
    const x=(liner-.01)*Math.sin(a),z=(liner-.01)*Math.cos(a);
    rod(stall,m.steel,.023,[x,.05,z],[x,ceiling,z]);
    const g=group(stall,x,0,z,a);
    const length=ceiling-.51;
    box(g,smoke,0,.34+length/2,-.036,.089,length,.046,.022);
    for(let j=0;j<12;j++){
      const y=.34+(j+.5)*length/12;
      box(g,brass,0,y,-.06,.053,.079,.01,.005);
      box(g,light,0,y,-.064,.038,.063,.01,.005);
    }
  }
  for(const y of [.124,.205,ceiling-.144,ceiling-.058])
    band(stall,brass,liner-.009,gap,tau-gap,y,y+.027);
  box(stall,wash,0,ceiling+.031,0,liner*2+.04,.062,2*track);
  const lampZ=.06;
  const emitter=group(stall);
  emitter.scale.set(radial,1,radial);
  cylinder(emitter,m.steel,0,ceiling-.003,lampZ,.382,.009);
  cylinder(emitter,light,0,ceiling-.008,lampZ,.366,.004);
  for(const r of [.112,.217,.318,.352]){
    mesh(emitter,new T.TorusGeometry(r,.006,12,128),brass,0,ceiling-.01,lampZ).rotation.x=pi/2;
  }
  // The curved screen retracts behind the doorway on both sides.
  band(stall,putty,screenRadius,-gap,gap,screenTop,ceiling);
  band(stall,brass,screenRadius+.002,-gap,gap,screenTop,screenTop+.012);
  const frost=texture(256,256,(c,w,h)=>{
    gradient(c,w,h,[[0,'#70676c'],[.21,'#c1c5c6'],[.57,'#8e949e'],[.91,'#dee2e3'],[1,'#989597']],true);
    grain(c,w,h,12);
  });
  const screen=mat(0xeae2db,.34,frost);
  const leaves=[-1,1].map(sign=>{
    const leaf=group(scene,sx,0,sz);
    band(leaf,screen,screenRadius,Math.min(0,sign*gap),Math.max(0,sign*gap),base,screenTop);
    for(const a of [sign*.012,sign*gap]){
      const x=screenRadius*Math.sin(a),z=screenRadius*Math.cos(a);
      rod(leaf,m.steel,.009,[x,base,z],[x,screenTop,z]);
    }
    return {leaf,sign};
  });
  const panel=group(stall,(half+.085+right-sx-corner)/2,0,entryDepth+.008);
  panel.scale.set(.79,1,.88);
  box(panel,putty,0,1.203,0,.151,.412,.072,.033);
  box(panel,m.black,0,1.203,.037,.124,.373,.021,.01);
  for(let i=0;i<7;i++){
    const y=1.338-.045*i;
    box(panel,i%3===0?m.strip:brass,-.009,y,.052,.072,.027,.006,.003);
    box(panel,i<3?wash:m.strip,.037,y,.052,.015,.021,.006,.003);
    box(panel,smoke,-.023,y,.055,.024,.004,.001);
  }

  // Lidded head with an unobstructed approach from the vanity.
  const head=group(fixed,wc.x,0,wc.z);
  head.scale.x=.791;
  shadow(head,0,.004,.576,1.59,1.755,.87,true);
  box(head,putty,0,.408,.312,.743,.777,.071,.034);
  box(head,m.dark,0,.431,.352,.622,.57,.044,.021);
  box(head,porcelain,0,.315,.512,.482,.245,.411,.117);
  const bowl=group(head,0,0,wc.bowlOffset);
  bowl.scale.z=wc.bowlDepth/.276;
  const profile=[[0,.146],[.067,.146]];
  for(let i=0;i<=36;i++){
    const a=pi*i/72;
    profile.push([.067+.209*Math.sin(a),.413-.267*Math.cos(a)]);
  }
  lathe(bowl,porcelain,0,0,0,[...profile,[.276,.426],[.274,.435],[.269,.44],[.257,.442],[0,.442]]);
  lathe(bowl,putty,0,0,0,[[0,.445],[.257,.445],[.267,.447],[.271,.453],[.271,.462],[.267,.468],[.257,.471],[0,.471]]);
  lathe(bowl,porcelain,0,0,0,[[0,.476],[.266,.476],[.273,.478],[.276,.482],[.276,.489],
    [.273,.495],[.266,.499],[.245,.502],[.185,.506],[.091,.509],[0,.51]]);
  for(const x of [-.119,.119]){
    box(head,brass,x,.458,.397,.05,.052,.074,.017);
    cylinder(head,m.steel,x,.478,.417,.018,.072).rotation.z=pi/2;
  }
  box(head,brass,0,.918,.32,.314,.124,.028,.013);
  box(head,smoke,0,.918,.334,.289,.101,.02,.01);
  for(const x of [-.066,.066])box(head,x>0?m.strip:brass,x,.918,.346,.104,.042,.01,.005);

  // A half pyramid cut parallel to its front face. The broad triangular
  // panel faces into the room, flanked by two half-width side facets.
  const sconce=group(walls,washroomPlan.right-.71,1.605,washroomPlan.insideFace-.002,pi);
  const rise=.294,wing=.165,reach=.117;
  const rim=[[-wing,0],[-wing,reach],[wing,reach],[wing,0]];
  for(let i=1;i<rim.length;i++){
    const [x,z]=rim[i-1],[endX,endZ]=rim[i];
    s.patch(sconce,putty,1,1,(u,v)=>{
      const scale=.065+.935*v;
      return [(x+u*(endX-x))*scale,rise*v,(z+u*(endZ-z))*scale];
    });
    rod(sconce,brass,.004,[x,rise,z],[endX,rise,endZ]);
  }
  box(sconce,light,0,rise,reach/2,2*wing,.005,reach,.002);
  cylinder(sconce,brass,0,-.012,.006,.012,.035,.016);
  s.glow(sconce,0,rise+.092,.012,1.03,.64,.61,0xffdd9c);
  s.batch(fixed);
  return {reflect,dispose:()=>reflection.dispose(),slide(open){
    for(const {leaf,sign} of leaves)leaf.rotation.y=sign*gap*open;
  }};
}
