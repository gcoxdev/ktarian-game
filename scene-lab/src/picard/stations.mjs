import { commandY, commandZ, officerPose, wingPose, wingDepth, rail, aftRise, aftDepth, ramp, wellFloor, aftJoints, aftSection } from './bridge-plan.mjs';

// All stations face toward -Z except the aft workstations. Build them in
// bridge space so the same objects work in the forward and reverse views.
export function buildStations(s,root,colors,panels){
  const {T,group,patch,mat,box,tube,plane,lathe,extrude,shadow,glow,pi}=s;
  const {pads}=panels;
  const {casework,umber,walnut,leather,welt,light,seal,steel}=colors;
  function panel(parent,x,y,z,w,h,angle,image){
    const pad=group(parent,x,y,z);
    pad.rotation.x=angle;
    box(pad,seal,0,0,-.012,w+.036,h+.034,.028,.011);
    plane(pad,image,0,0,.003,w,h);
    return pad;
  }
  const hide=mat(0xe6bf86,.535);
  hide.side=welt.side=leather.side=T.DoubleSide;
  // Rounded cross sections of the upholstered shells. Each ring describes
  // height, centre X and Z, half width and half depth. Shared normals allow
  // the bolsters to taper and curl round the sitter without box joins.
  function cushion(parent,material,rings,exponent=.54){
    const signed=n=>Math.sign(n)*Math.abs(n)**exponent;
    patch(parent,material,48,rings.length-1,(u,v)=>{
      const [y,x,z,w,d]=rings[Math.round(v*(rings.length-1))];
      return [x+w*signed(Math.cos(2*pi*u)),y,z-d*signed(Math.sin(2*pi*u))];
    });
  }
  function seat(parent,kind,outer=0){
    const command=kind==='captain',pilot=kind==='pilot';
    const w=pilot?.241:command?.305:.281;
    const h=command?1.307:pilot?1.122:1.219;
    if(pilot){
      box(parent,casework,.057*outer,.166,.02,.445,.242,.446,.056);
      lathe(parent,hide,0,0,0,[[0,.258],[.202,.258],[.192,.311],[.213,.37],[0,.37]]);
    }else{
      const pivot=group(parent,0,0,-.097);
      pivot.rotation.x=.3;
      lathe(pivot,umber,0,0,0,[[0,-.032],[.092,-.032],[.097,.038],[.083,.291],[.163,.367],[0,.367]]);
      lathe(parent,steel,0,.286,0,[[.091,0],[.13,.023],[.133,.051]]);
    }
    shadow(parent,0,.006,.004,w*5.56,1.179,.92);
    cushion(parent,hide,[[.317,0,-.038,0,0],[.318,0,-.038,w*.74,.204],
      [.351,0,-.014,w*.972,.277],[.39,0,.014,w,.306],
      [.444,0,.028,w,.313],[.472,0,.02,w*.957,.304],[.473,0,.02,0,0]]);
    const pan=box(parent,leather,0,.468,.061,w*1.91,.134,.591,.065);
    pan.rotation.x=-.084;
    for(let j=0;j<4;j++){
      const z=-.103+j*.102;
      tube(pan,welt,.00165,[[-w*.82,.065,z],[0,.067,z],[w*.82,.065,z]]);
    }
    const back=group(parent,0,.439,-.214);
    back.rotation.x=pilot?-.316:-.228;
    const tall=h-.439, shoulder=tall-.134;
    cushion(back,hide,[[-.073,0,.004,0,0],[-.046,0,.009,w*.948,.118],
      [.117,0,0,w*1.019,.106],[shoulder*.6,0,-.016,w*.848,.084],
      [shoulder-.015,0,-.007,w*.697,.08],[shoulder+.05,0,.008,w*.627,.064],
      [shoulder+.079,0,.014,0,0]]);
    const rows=pilot?5:6,step=(shoulder-.031)/rows;
    const central=pilot?0:.038;
    if(pilot){
      cushion(back,leather,[[.006,0,-.069,0,0],[.058,0,-.075,.195,.06],
        [.31,0,-.084,.157,.045],[shoulder-.033,0,-.062,.127,.038],[shoulder,0,-.049,0,0]]);
      for(const side of [-1,1])tube(back,welt,.006,[[side*.206,.063,-.06],
        [side*.179,.295,-.08],[side*.14,shoulder,-.059]]);
    }
    if(!pilot)box(back,umber,0,shoulder*.487,.095,central*2,.821*shoulder,.032,.011);
    for(let j=0;j<rows;j++){
      const t=j/rows,y=.055+step*(j+.5);
      const width=w*(pilot?.965-.175*t:.813-.27*t);
      const depth=.093+.021*Math.sin((t+.344)*pi);
      for(const sign of pilot?[0]:[-1,1]){
        const pad=group(back,sign*(width+central)*.5,y,depth,-sign*.084);
        box(pad,leather,0,0,0,pilot?width*2:width-central,step+.004,.082,.016);
      }
    }
    if(!pilot)for(const side of [-1,1]){
      const bolster=group(back);
      // Sweep out from the shoulder to the wraparound hip support.
      cushion(bolster,hide,[
        [-.05,w*.874*side,.172,0,0],[.007,w*.922*side,.183,.064,.298],
        [.118,w*.967*side,.162,.071,.287],[.196,w*.948*side,.079,.074,.206],
        [.316,w*.925*side,.062,.071,.176],[shoulder*.768,w*.839*side,.039,.064,.143],
        [shoulder-.058,w*.728*side,.028,.048,.104],[shoulder,w*.634*side,.018,.038,.088],
        [shoulder+.026,w*.584*side,.013,0,0]],.693);

    }
    const head=group(back,0,shoulder+.064,.049);
    head.rotation.x=.114;
    const a=w*(pilot?.856:.68);
    cushion(head,hide,[[-.096,0,.01,0,0],[-.095,0,.012,a*.885,.069],
      [-.079,0,.014,a*.968,.104],[-.039,0,.015,a,.122],[.031,0,.015,a,.121],
      [.079,0,.009,a*.973,.104],[.099,0,.004,a*.862,.073],[.101,0,.004,0,0]],.636);
    if(!command)return;
    for(const side of [-1,1]){
      const arm=group(parent,side*.391,0,0);
      box(arm,casework,-side*.097,.417,-.083,.135,.086,.324,.034);
      // A window in the arm support, below the upturned control pod.
      const bracket=new T.Shape();
      bracket.moveTo(.277,.382);bracket.lineTo(-.219,.382);
      bracket.quadraticCurveTo(-.29,.389,-.303,.509);
      bracket.lineTo(-.35,.677);bracket.lineTo(-.095,.608);bracket.lineTo(.201,.651);bracket.closePath();
      const slot=new T.Path();
      slot.moveTo(.16,.497);slot.lineTo(-.168,.497);slot.lineTo(-.207,.559);
      slot.lineTo(.16,.586);slot.closePath();bracket.holes.push(slot);
      const strut=extrude(arm,casework,bracket,.112,0,.013);
      strut.rotation.y=pi/2;strut.position.x=-.056;
      box(arm,hide,0,.636,-.089,.152,.089,.366,.04);
      const pod=group(arm,0,.674,.237,-.066*side);
      pod.rotation.order='YXZ';pod.rotation.x=-.214;pod.rotation.z=.152*side;
      // The saddle straddles the strut. Its slopes and the glass share
      // a local frame, including the slight roll towards the sitter.
      box(pod,casework,0,-.032,0,.139,.104,.292,.024);
      box(pod,hide,0,.008,0,.18,.083,.345,.027);
      // The operator is at local -Z. Tilt the surface towards them and put
      // the top row at the far end of the glass, away from the wrist.
      const control=panel(pod,0,.048,0,.124,.272,-pi/2,panels.arm[side>0?0:1]);
      control.rotation.z=pi;
      panel(pod,0,.002,.173,.071,.042,0,panels.status);
    }
  }
  // The helm has a narrow slanted cheek, a floating inset display and open
  // knee space. The display plane is tangent to the sloping face below it.
  function profile(g,material,x,width,points,r=.013){
    const shape=new T.Shape(points.map(([z,y])=>new T.Vector2(-z,y)));
    const part=extrude(g,material,shape,width,0,r);
    part.rotation.y=pi/2;part.position.x=x-width/2;
  }
  const cheek=mat(0xb68a5f,.62),soleMat=mat(0x443b38,.8);
  function helm(side){
    const g=group(root,side*.868,0,3.526,pi+side*.052);
    const outer=-side;
    seat(g,'pilot',outer);
    const desk=group(g,0,0,.747);
    shadow(desk,outer*.197,.008,-.55,1.751,2.025,.69);
    const base=new T.Shape([[-.201,-.444],[.246,-.444],[.262,-.077],[.318,-.018],
      [.592,-.018],[.656,-.105],[.656,-1.101],[-.176,-1.101],[-.282,-.993],[-.282,-.536]]
      .map(([x,z])=>new T.Vector2(outer*x,z)));
    const sole=extrude(desk,soleMat,base,.032,0,.011);
    sole.position.y=.045;sole.rotation.x=pi/2;

    // The spar and lamp lean forward together. Keep the clear span under
    // the glass open all the way to the aisle between the two consoles.
    const x=outer*.476,width=.258,bevel=.014;
    const foot=[-.101,.07],tip=[.261,.755];
    profile(desk,cheek,x,width,[[-1.052,.07],foot,tip,[-.265,.755]],bevel);
    // The bevel adds material to the sloping face as well as both sides.
    // Carry the lens just outside all three faces in a single extrusion.
    const slope=(tip[0]-foot[0])/(tip[1]-foot[1]);
    const offset=bevel+.002,lensWidth=width+2*offset;
    const front=y=>foot[0]+slope*(y-foot[1])+offset*Math.hypot(1,slope);
    const window=new T.Shape();
    window.moveTo(.352,.15);
    window.quadraticCurveTo(.407,.204,.351,.282);
    window.lineTo(.108,.508);window.quadraticCurveTo(.082,.535,.026,.535);
    window.lineTo(-front(.535),.535);window.lineTo(-front(.161),.161);
    window.quadraticCurveTo(.069,.124,.115,.124);
    window.lineTo(.266,.124);window.quadraticCurveTo(.321,.124,.352,.15);
    const lamp=extrude(desk,light,window,lensWidth,0,.006);
    lamp.rotation.y=pi/2;lamp.position.x=x-lensWidth/2;
    const halo=glow(desk,x,.355,front(.355)+.01,.547,.594,.171,0xc5f1ff);
    halo.rotation.x=Math.atan(slope);

    // Place both service panels against the same slant as the spar.
    const angle=Math.atan2(.685,.787);
    for(const t of [.213,.833]){
      const edge=group(desk,x,.07+.685*t+.014,-1.052+.787*t-.012,pi);
      panel(edge,0,0,0,.181,.139,angle-pi/2,t<.5?panels.status:panels.apron[0]);
    }
    // A rolled nose and a thin black gasket under the sloping touch glass.
    const nose=new T.Shape();
    nose.moveTo(.26,.768);nose.lineTo(-.19,.768);
    nose.quadraticCurveTo(-.324,.782,-.242,.891);
    nose.lineTo(-.132,1.004);nose.quadraticCurveTo(-.114,1.024,-.085,1.005);
    nose.lineTo(.26,.784);nose.closePath();
    const shell=extrude(desk,casework,nose,1.225,0,.012);
    shell.rotation.y=pi/2;shell.position.x=-.6125;
    const face=group(desk,0,.917,-.1,pi);
    panel(face,0,0,0,1.201,.409,Math.atan2(.221,.345)-pi/2,pads[side<0?0:1]);
    box(desk,welt,0,.777,-.272,1.238,.03,.04,.014);
  }
  for(const side of [-1,1]){
    helm(side);
    seat(group(root,...officerPose(side)),'officer');
    commandWing(s,group(root,...wingPose(side)),side,{casework,cheek,hide,welt,leather,umber,
      wingLamp:colors.wingLamp,soleMat,seal,steel},panels.commandDisplays);
  }
  seat(group(root,0,commandY,commandZ,pi),'captain');

  // The horseshoe wraps past a semicircle. Its ends turn in and taper to
  // the carpet. The work surface slopes down towards the standing operator.
  const curve=u=>rail.sweep*(2*u-1);
  function railPoint(a,v,drop=0){
    const t=Math.abs(a/rail.sweep);
    const broad=(1-t*t)**1.45;
    const r=(v-.5)*(.052+.702*broad);
    return [(rail.width+r)*Math.sin(a),
      .022+1.563*(1-t**1.87)-v*.258*broad-drop*(1-.68*t*t),
      rail.centre+(rail.length+r)*Math.cos(a)];
  }
  for(const j of [0,1]){
    patch(root,walnut,154,12,(u,v)=>railPoint(curve(u),v,j*.073));
    patch(root,walnut,154,1,(u,v)=>railPoint(curve(u),j,v*.073));
    patch(root,walnut,3,1,(u,v)=>railPoint(curve(j),u,v*.073));
    tube(root,walnut,.011,Array.from({length:97},(_,i)=>railPoint(curve(i/96),j,.006)),false,150);
  }
  patch(root,colors.riser,154,1,(u,v)=>{
    const [x,,z]=railPoint(curve(u),.5);
    return [x,v?ramp(z,x):wellFloor(z)-.002,z];
  });
  tube(root,umber,.019,Array.from({length:89},(_,i)=>{
    const [x,,z]=railPoint(curve(i/88),.5);
    return [x,ramp(z,x),z];
  }),false,144);
  // The support flares from the well into the curved, pitched underside
  // of the rail. Sample at both edges and across its full depth so there
  // is no flat chord protruding through the crown or leaving daylight.
  function brace(u,v,t){
    const flare=Math.max(0,(t-.58)/.42)**3;
    const a=(2*u-1)*(.134+.102*flare);
    const [x,y,z]=railPoint(a,.012+.976*v,.069);
    const footZ=rail.centre+rail.length+(v-.5)*.498;
    return [x,commandY+t*(y-commandY),footZ+(z-footZ)*(.22+.78*flare)];
  }
  for(const j of [0,1]){
    patch(root,colors.hull,36,32,(u,t)=>brace(u,j,t));
    patch(root,colors.hull,24,32,(v,t)=>brace(j,v,t));
  }
  for(const y of [.454,.615,.908]){
    tube(root,cheek,.003,Array.from({length:33},(_,i)=>brace(i/32,0,y)),false,36);
  }
  for(const u of [.139,.861]){
    tube(root,cheek,.0026,Array.from({length:23},(_,i)=>brace(u,0,.615+.293*i/22)),false,28);
  }
  for(let i=0;i<4;i++){
    const a=(i-1.5)*.327;
    function follow(material,width,margin,raise){
      patch(root,material,22,8,(u,v)=>railPoint(a+(u-.5)*width,1-margin-v*(1-2*margin),-raise));
    }
    follow(seal,.296,.129,.007);
    follow(panels.tactical[i],.284,.148,.011);
  }

  buildAftStations(s,root,colors,panels);
}

function commandWing(s,desk,side,materials,displays){
  const {T,pi,box,plane,extrude,shadow,glow,group}=s;
  const {casework,cheek,hide,welt,leather,umber,wingLamp,soleMat,seal,steel}=materials;
  desk.name='Wing console';
  // Extend the front assembly along its own axis. The tray and base span
  // the extra distance while the jump seat stays against the riser.
  const reach=.15;
  const nose=group(desk,0,0,-reach);
  shadow(desk,0,.008,.157-reach/2,.612,1.025+reach,.86,true);
  shadow(desk,side*.378,.007,.276,.844,.828,.54);

  // Work in side elevation, then narrow the extrusion towards the upper
  // glass. The lamp and case share the same rake all the way to the foot.
  const halfWidth=y=>.136-.038*y-.031*Math.max(0,y-.5);
  const front=y=>-.025-.56*y;
  function tapered(part,margin=0){
    part.updateMatrix();
    const geo=part.geometry.applyMatrix4(part.matrix);
    part.position.set(0,0,0);part.rotation.set(0,0,0);
    const p=geo.attributes.position;
    for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)*(halfWidth(p.getY(i))-margin)/.125);
    geo.computeVertexNormals();
    return part;
  }
  function profile(m,points,r,margin=0){
    const path=new T.Shape();
    path.moveTo(-points[0][0],points[0][1]);
    for(const [z,y,toZ,toY] of points.slice(1)){
      if(toZ===undefined)path.lineTo(-z,y);
      else path.quadraticCurveTo(-z,y,-toZ,toY);
    }
    path.closePath();
    const part=extrude(nose,m,path,.25-2*r,0,r);
    part.rotation.y=pi/2;part.position.x=r-.125;
    return tapered(part,margin);
  }
  const sole=extrude(nose,soleMat,s.rounded(0,0,.265,.38+reach,.022),.026,0,.005);
  sole.rotation.x=-pi/2;sole.position.set(0,.005,.126+reach/2);
  profile(cheek,[[front(.054),.054],[front(.476),.476],[.312+reach,.476],[.267+reach,.054]],.024);
  // Round both front-to-side corners of the diffuser in one continuous
  // piece. Fade the light slightly as it turns onto the two cheeks.
  const lamp=profile(wingLamp,[[front(.064)-.004,.064],[front(.293)-.004,.293],
    [-.165,.293],[-.141,.293,-.118,.267],[.034,.11],
    [.082,.064,.028,.064]],.027,-.004);
  lamp.name='Wing lamp';
  const {position,uv}=lamp.geometry.attributes;
  for(let i=0;i<position.count;i++){
    const across=Math.abs(position.getX(i))/(halfWidth(position.getY(i))+.004);
    uv.setXY(i,.99*across,.5);
  }
  const halo=glow(nose,0,.18,front(.18)-.035,.429,.508,.14,0xd5f6ff);
  halo.rotation.order='YXZ';halo.rotation.y=pi;halo.rotation.x=Math.atan(.56);

  // A single inclined face carries two independent, flush panes. The
  // upper corners of each pane follow the same taper as the housing.
  const foot=[.057,.524],peak=[-.274,.804];
  const run=foot[0]-peak[0],rise=peak[1]-foot[1],length=Math.hypot(run,rise);
  const angle=-Math.atan2(run,rise);
  profile(umber,[[-.303,.498],[.054,.498],[.054,.515],[-.313,.515]],.003,.004);
  const bevel=.021;
  profile(casework,[foot,peak,[-.374,.69],[-.413,.645,-.382,.595],[-.329,.529]],bevel);
  for(const [i,lo,hi] of [[0,.025,.447],[1,.477,.973]]){
    const t=(lo+hi)/2,y=foot[1]+rise*t,z=foot[0]-run*t,h=(hi-lo)*length;
    const inset=(d,m)=>[0,y+d*run/length,z+d*rise/length,.25,h-m];
    const bezel=box(nose,seal,...inset(bevel+.001,0),.012,.005);
    bezel.rotation.x=angle;tapered(bezel,.01);
    const glass=plane(nose,displays[i],...inset(bevel+.008,.014));
    glass.rotation.x=angle;tapered(glass,.018).name='Command display';
  }
  for(const sign of [-1,1]){
    const tag=group(nose,sign*halfWidth(.568),.568,-.289,sign*pi/2);
    tag.rotation.order='YXZ';tag.rotation.x=-Math.atan(.069);
    box(tag,umber,0,0,0,.078,.026,.004,.002);
    box(tag,steel,0,0,.002,.063,.009,.001);
  }

  // Plan view of a shelf or cushion. The rear edge follows the elliptical
  // riser, leaving a narrow reveal all the way around the curved end.
  function shelf(m,left,right,nose,gap,y,height,fillet,r,flare=0){
    const path=new T.Shape();
    const edge=x=>wingDepth(x)-gap;
    const point=(x,z)=>[side*x,-z];
    path.moveTo(...point(left,nose+r));
    path.quadraticCurveTo(...point(left,nose),...point(left+r,nose));
    path.lineTo(...point(right-r,nose));
    path.quadraticCurveTo(...point(right,nose),...point(right,nose+r));
    const outer=right+flare;
    path.lineTo(...point(outer,edge(outer)-r));
    path.quadraticCurveTo(...point(outer,edge(outer)),...point(outer-r,edge(outer-r)));
    for(let i=1;i<=24;i++){
      const x=outer-r-(outer-left-2*r)*i/24;
      path.lineTo(...point(x,edge(x)));
    }
    path.quadraticCurveTo(...point(left,edge(left)),...point(left,edge(left)-r));
    path.closePath();
    const part=extrude(desk,m,path,height-2*fillet,0,fillet);
    part.rotation.x=-pi/2;part.position.y=y+fillet;
    return part;
  }
  shelf(casework,-.11,.111,.067-reach,.026,.46,.06,.008,.021,.119).name='Wing tray';
  shelf(seal,-.093,.097,.089-reach,.049,.519,.005,.002,.012,.108);
  shelf(umber,.115,.572,.161,.067,.296,.074,.014,.037);
  shelf(welt,.133,.616,.126,.049,.338,.085,.023,.048);
  shelf(leather,.164,.598,.147,.071,.366,.144,.049,.059).name='Jump seat';

  // The padded divider rises between the black tray and the outboard
  // seat, angling out to meet the wall behind the sitter.
  const arm=group(desk,side*.162,0,.094,side*.243);
  box(arm,hide,0,.491,.221,.087,.239,.45,.039);
  box(arm,leather,0,.61,.218,.104,.134,.469,.05).name='Jump seat arm';
}

// Five workstations share a curved light. The glass on each end wall
// runs behind the sloping keyboard below and the flared hood above.
function buildAftStations(s,root,{porcelain,seal,umber,luminous,hull},panels){
  const {group,box,mat,patch,rod,pi}=s;
  const joint=mat(0x59453b,.76),lip=mat(0x27212b,.38);
  const trim=mat(0xe9d9b9,.58),mark=mat(0x91816e,.59);
  const hoodDepth=aftDepth-.077,fold=2.074,baseDepth=aftDepth-.06;
  for(const side of [-1,1]){
    function glass(material,start,end,low,high,offset){
      return patch(root,material,1,1,(u,v)=>{
        const d=start+(end-start)*(side>0?1-u:u);
        const [x,z]=aftSection(side*2.5,d);
        return [x-side*offset,aftRise+low+(high-low)*v,z];
      });
    }
    glass(seal,0,aftDepth,0,2.302,0);
    glass(panels.wings[side<0?1:0],.027,aftDepth-.062,1.073,1.675,.003).name='Aft return';
  }
  function bay(left,right,index){
    function point(t,d,y){
      const [a,b]=aftSection(left,d),[x,z]=aftSection(right,d);
      return [x+(a-x)*t,aftRise+y,z+(b-z)*t];
    }
    function face(m,d0,y0,d1,y1,inset=0){
      return patch(root,m,8,4,(u,v)=>point(inset+u*(1-2*inset),d0+(d1-d0)*v,y0+(y1-y0)*v));
    }
    face(seal,0,0,0,2.497);
    face(seal,baseDepth,0,baseDepth,.814);
    face(lip,baseDepth,.805,aftDepth,.805);
    face(lip,aftDepth,.805,aftDepth,.848);
    // Follow the rake of the desk so the touch surface stays just above
    // the black backing even on the two flared outer stations.
    const desk=(t,lift=0)=>[aftDepth+(.014-aftDepth)*t,.848+.23*t+lift];
    face(seal,...desk(0),...desk(1));
    face(seal,.014,1.078,.014,1.703);
    face(panels.displays[index],.018,1.091,.018,1.675,.022).name='Aft monitor';
    face(panels.keyboards[index],...desk(.05,.004),...desk(.945,.004),.029).name='Aft keyboard';
    face(trim,.018,1.687,.028,1.695,.163);
    // Kick out over the glass, fold upright into a short white fascia,
    // then turn the diffuser down towards the keyboard.
    face(joint,.018,1.704,hoodDepth-.004,fold+.001);
    face(porcelain,.022,1.702,hoodDepth,fold,.003).name='Aft hood';
    face(joint,hoodDepth-.004,fold,hoodDepth-.002,2.202);
    face(trim,hoodDepth,fold,hoodDepth+.002,2.202,.003);
    face(joint,hoodDepth+.002,2.202,aftDepth,2.22);
    face(luminous,hoodDepth+.003,2.199,aftDepth,2.217,.002).name='Aft light';
    face(hull,aftDepth,2.217,aftDepth,2.276);
    face(trim,hoodDepth+.005,2.09,hoodDepth+.005,2.101,.458);
    // The centre insert stands proud of the two narrow, full-height ends.
    // Its two padded panels meet over a separate dark toe kick.
    const [a,,b]=point(0,baseDepth+.004,0),[x,,z]=point(1,baseDepth+.004,0);
    const width=Math.hypot(x-a,z-b);
    const cabinet=group(root,(a+x)/2,aftRise,(b+z)/2,-Math.atan2(z-b,x-a));
    box(cabinet,joint,0,.43,-.018,width-.003,.765,.041);
    for(const side of [-1,1])
      box(cabinet,porcelain,side*width*.379,.428,.002,width*.231,.753,.034,.009);
    box(cabinet,seal,0,.041,.016,width*.508,.077,.04,.004);
    for(let j=0;j<2;j++)
      box(cabinet,porcelain,0,.257+j*.367,.011,width*.514,.362,.059,.014);

    // Engraved access cover, recessed latch and small inspection window.
    function hatch(u,v,offset=0){
      return point(u,.022+(hoodDepth-.022)*v,1.699+(fold-1.702)*v-offset);
    }
    function line(points,r=.0016){
      for(let i=1;i<points.length;i++)rod(root,mark,r,hatch(...points[i-1]),hatch(...points[i]));
    }
    line([[.117,.97],[.117,.569],[.352,.1],[.67,.1],[.706,.135],[.721,.226],[.696,.336],[.646,.386],[.45,.386],[.307,.679],[.307,.97]]);
    line([[.786,.105],[.946,.105],[.946,.83],[.786,.83],[.786,.105]]);
    line(Array.from({length:23},(_,i)=>[.619+.042*Math.cos(pi*i/11),.236+.075*Math.sin(pi*i/11)]));
    faceInset(seal,.07,.206,.08,.147);
    faceInset(trim,.087,.122,.087,.14,.002);
    faceInset(trim,.409,.515,.929,.941);
    function faceInset(m,x0,x1,y0,y1,offset=0){
      patch(root,m,1,1,(u,v)=>hatch(x0+(x1-x0)*u,y0+(y1-y0)*v,offset));
    }
  }
  for(let i=1;i<aftJoints.length;i++)bay(aftJoints[i-1],aftJoints[i],i-1);
}
