import { rise, bayWidth, windowTable, dining, sill, benchWall, wallAngle, wallLength } from './plan.mjs';
import { pour } from './bar.mjs';

// Both end tables have stepped, pearl-coloured boards. One is set up
// for play, the other has pieces scattered across the raised squares.
function boardGame(s,g,started){
  const {box,ball,group,shadow,mat,palette}=s;
  const board=group(g,0,.782,0);
  board.name='Stepped board';
  const tile=mat(0xe3d7b9,.5,palette.cream.map);
  const dark=mat(started?0x1b195b:0x080714,.125),pale=mat(started?0xaa1422:0xfff1c7,.15);
  shadow(board,0,0,0,.567,.567,.43,true);
  box(board,palette.trim,0,.004,0,.438,.008,.438,.003);
  const pitch=.054;
  const level=(i,j)=>.013+.004*Math.max(0,3.5-i,j-3.5);
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
    const h=level(i,j);
    box(board,tile,(i-3.5)*pitch,h/2,(j-3.5)*pitch,.053,h,.053,.0012);
  }
  function piece(m,i,j,size){
    const r=.012+size*.0025;
    const o=ball(board,m,(i-3.5)*pitch,level(i,j)+r*.66,(j-3.5)*pitch,r,r*.89,r);
    o.name='Playing piece';
  }
  if(started){
    for(const p of [[0,1,4],[0,3,5],[1,3,2],[2,5,4],[3,4,3],[3,3,1],[2,6,5],[4,6,2],[4,7,4],[5,7,4]])piece(pale,...p);
    for(const p of [[2,1,5],[4,0,2],[5,1,4],[6,0,3],[7,1,5],[4,2,3],[6,3,2],[7,3,5],[7,6,1]])piece(dark,...p);
  }else{
    for(let i=1;i<7;i++){
      piece(dark,i,0,i-1);
      piece(pale,i,7,6-i);
    }
    for(const [x,z,r] of [[-.32,.226,.019],[-.28,.18,.012],[-.275,-.082,.023],
      [-.32,-.092,.011],[-.339,-.025,.015],[-.26,-.017,.01]]){
      ball(board,z>0?dark:pale,x,r*.85,z,r,r*.87,r);
      shadow(board,x,.0005,z,r*3,r*3,.4);
    }
  }
}

export function furnishLounge(s,{shell,furniture,mats}){
  const {T,pi,group,mat,box,ball,cylinder,rod,lathe,patch,extrude,rounded,
    glow,textile,shadow,palette}=s;
  const {wall,trim,steel,ivory,light,tableLight,opal}=mats;
  const cloth=textile(0x2d3a3e),welting=textile(0x334147);
  cloth.side=welting.side=T.DoubleSide;
  const deep=mat(0x525854,.79,mats.pile),oak=mat(0x40625e,.6);
  const skirting=mat(0x787f78,.82,mats.pile,{side:T.DoubleSide});
  const seat=textile(0xb69c81);
  seat.side=deep.side=T.DoubleSide;
  const bronze=mat(0xf3cb83,.23,null,{metalness:.65});
  const upper=group(furniture,0,rise);
  // Continuous folded upholstery. Sweep a rounded rectangular section
  // across the S profile from the back foot over the crown to the toe.
  function chair(g,x,z,yaw,tall=false){
    const a=group(g,x,0,z,yaw);
    a.name=tall?'Window armchair':'Dining chair';
    if(!tall)a.scale.set(.937,1,.941);
    const h=tall?1.147:.956;
    const path=new T.CatmullRomCurve3([[.296,.026],[.298,.4],[.295,h-.082],[.274,h-.026],
      [.219,h-.015],[.162,h-.066],[.126,.553],[.082,.453],[-.059,.441],
      [-.241,.45],[-.297,.422],[-.288,.346],[-.226,.09],[-.22,.024]].map(([z,y])=>new T.Vector3(0,y,z)));
    const outline=rounded(0,0,.454,.085,.041).getPoints(2);
    const segments=52;
    const frame=Array.from({length:segments+1},(_,i)=>{
      const p=path.getPoint(i/segments),d=path.getTangent(i/segments);
      return [p.y,p.z,d.y,d.z];
    });
    const fabric=patch(a,cloth,outline.length-1,segments+2,(u,v)=>{
      const j=Math.round(v*(segments+2)),[y,z,dy,dz]=frame[Math.max(0,Math.min(segments,j-1))];
      const q=outline[Math.round(u*(outline.length-1))];
      const end=j===0||j===segments+2,x=end?0:q.x,b=end?0:q.y;
      const belly=1-(x/.231)**2;
      const waist=tall?1.142-.155*Math.max(0,(y-.5)/.65):1;
      return [x*waist,y+b*dz+.012*belly*Math.abs(dz)-(end?.022:0),z-b*dy+.018*belly*Math.abs(dy)];
    });
    // Measure along the upholstery rather than stretching the same
    // swatch over the long back, tight folds and short front foot.
    const {uv}=fabric.geometry.attributes;
    let length=0;
    for(let j=0;j<=segments+2;j++){
      if(j>1&&j<=segments+1)length+=Math.hypot(frame[j-1][0]-frame[j-2][0],frame[j-1][1]-frame[j-2][1]);
      for(let k=0;k<outline.length;k++){
        const index=(segments+2-j)*outline.length+k;
        uv.setXY(index,outline[k].x*1.42,length*1.42);
      }
    }
    if(tall){
      // The window chairs have the same open floor span as the dining
      // chairs. Each swept arm grows out of the back, tapering at the nose.
      const arm=new T.Shape();
      arm.moveTo(-.161,.445);
      arm.quadraticCurveTo(-.23,.49,-.199,.714);
      arm.bezierCurveTo(-.074,.681,.186,.702,.253,.537);
      arm.quadraticCurveTo(.302,.441,.206,.434);
      arm.quadraticCurveTo(.011,.467,-.161,.445);
      arm.closePath();
      for(const side of [-1,1]){
        const pad=extrude(a,welting,new T.Shape(arm.getPoints(12)),.049,0,.024);
        pad.rotation.y=pi/2;pad.position.x=side*.224-.0245;
      }
    }
    shadow(a,0,.006,0,1.038,1.16,.39);
    for(const z of [.298,-.224])shadow(a,0,.008,z,.697,.335,.61);
  }
  function table(x,z,yaw,game){
    const g=group(upper,x,0,z,yaw);
    g.name='Square table';
    shadow(g,0,.004,0,1.577,1.434,.52);
    box(g,oak,0,.023,0,.555,.046,.555,.012);
    // A tapered square pedestal with a narrow bevel on each corner.
    const leg=box(g,oak,0,.356,0,.62,.63,.62,.014);
    const p=leg.geometry.attributes.position;
    for(let i=0;i<p.count;i++){
      const t=.43+.57*(p.getY(i)/.63+.5);
      p.setXYZ(i,p.getX(i)*t,p.getY(i),p.getZ(i)*t);
    }
    leg.geometry.computeVertexNormals();
    box(g,trim,0,.695,0,.89,.072,.89,.032);
    const top=extrude(g,tableLight,new T.Shape(rounded(0,0,.899,.899,.089).getPoints(6)),.036,0,.018);
    top.rotation.x=-pi/2;top.position.y=.727;
    const {position,uv}=top.geometry.attributes;
    for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/.936,.5+position.getY(i)/.936);
    for(let i=0;i<4;i++){
      const a=i*pi/2;
      chair(g,dining.offset*Math.sin(a),dining.offset*Math.cos(a),a);
    }
    if(game){
      boardGame(s,g,game>0);
      if(game>0){
        pour(s,g,-.315,.782,.189,0xbd8528,'round');
        pour(s,g,.305,.782,-.215,0xc84121,'slim');
      }
    }else{
      pour(s,g,.269,.785,.045,0xd34e26);
      pour(s,g,-.198,.785,.165,0xffbd35);
      pour(s,g,.019,.785,-.32,0xab9979);
    }
  }
  // Horizontal solids use local -Z for the arc. Keep their illuminated
  // tops and ribbed bases on the same outline.
  function pedestal(g,shape,height){
    for(const [m,y,h] of [[palette.black,.007,.054],[deep,.063,height-.104],
      [steel,height-.039,.018],[ivory,height-.019,.019]]){
      const o=extrude(g,m,shape,h,0,.005);
      o.rotation.x=-pi/2;o.position.y=y;
    }
  }
  // All four table groups share one centre line, pitch and heading.
  for(const side of [-1,1]){
    for(const index of [0,1])table((index+.5)*side*dining.spacing,dining.z,0,index*side);
    const low=group(furniture,side*3.23,0,.953,-side*.735);
    low.name='Quarter table';
    const quarter=new T.Shape();
    quarter.moveTo(-.035,-.285);quarter.quadraticCurveTo(0,-.32,.035,-.285);
    quarter.lineTo(.428,.108);quarter.quadraticCurveTo(.478,.158,.417,.201);
    quarter.absarc(0,-.32,.667,.896,pi-.896);
    quarter.quadraticCurveTo(-.478,.158,-.428,.108);quarter.closePath();
    pedestal(low,quarter,.664);
    shadow(low,0,.004,0,1.341,1.4,.66);
    for(const sign of [-1,1])chair(low,sign*.612,.291,sign*pi/4);
    pour(s,low,.046,.67,-.104,side<0?0xb7972e:0x46753a,side>0?'bottle':'slim');
    // Split semicircular coffee tables and luminous end caps.
    const coffee=group(upper,side*5.472,0,.047,side*(pi/2+wallAngle));
    coffee.name='Split coffee table';
    for(const half of [-1,1]){
      const shape=new T.Shape();
      shape.moveTo(0,0);shape.lineTo(half*.568,0);
      shape.absarc(0,0,.568,half<0?pi:0,pi/2,half<0);
      shape.lineTo(0,0);
      pedestal(group(coffee,.016*half),shape,.37);
    }
    shadow(coffee,0,.005,-.211,1.552,1.094,.68);
  }
  // The three small window tables roll down to the floor in one piece.
  for(let bay=-1;bay<=1;bay++){
    const {x,z,yaw,offset}=windowTable(bay);
    const g=group(upper,x,0,z,yaw);
    g.name='Window table';
    const shape=new T.Shape();
    shape.moveTo(-.349,0);shape.lineTo(-.349,.674);shape.lineTo(.023,.674);
    shape.quadraticCurveTo(.369,.674,.369,.313);shape.lineTo(.369,0);shape.closePath();
    const support=extrude(g,deep,shape,.527,0,.013);
    support.rotation.y=-pi/2;support.position.x=.2635;
    const curve=new T.CubicBezierCurve3(new T.Vector3(0,.685,.018),new T.Vector3(0,.685,.344),
      new T.Vector3(0,.494,.38),new T.Vector3(0,.32,.38));
    patch(g,light,1,42,(u,v)=>{
      const {y,z}=curve.getPoint(v);
      return [(u-.5)*.495,y+.006,z+.009];
    });
    box(g,light,0,.69,-.167,.495,.014,.39);
    box(g,light,0,.167,.388,.495,.313,.012);
    for(const side of [-1,1]){
      const x=side*.252;
      const rim=curve.getPoints(22).map(p=>[x,p.y+.006,p.z+.009]);
      s.tube(g,steel,.005,[[x,.691,-.357],...rim,[x,.014,.389]],false,56);
    }
    shadow(g,0,.005,0,1.29,1.267,.72);
    for(const side of [-1,1]){
      chair(g,side*offset,.022,side*1.418,true);
      if(bay!==0)pour(s,g,side*.17,.698,-.145,0xf5c159,'slim');
    }
    if(bay===1){
      // Three-tier glass board with small moveable corner platforms.
      const chess=group(g);
      chess.name='Window chess';
      for(let j=0;j<3;j++){
        const y=.804+j*.119,z=.057-j*.107;
        box(chess,palette.glass,0,y,z,.219,.012,.216);
        box(chess,steel,0,y,z+.109,.221,.005,.004);
        rod(chess,steel,.005,[.091,.699,z],[.091,y,z]);
        for(const sign of [-1,1]){
          box(chess,palette.glass,sign*.119,y+.055,z,.071,.009,.074);
          rod(chess,steel,.004,[sign*.094,y,z],[sign*.114,y+.055,z]);
          for(let k=0;k<3;k++){
            const m=sign>0?bronze:palette.steel;
            cylinder(chess,m,(k-1)*.053,y+.025,z+.07*sign,.014,.039,.008);
            ball(chess,m,(k-1)*.053,y+.048,z+.07*sign,.011);
          }
        }
      }
    }else if(bay===0){
      // Opal bowl, tripodal brass cradle and faceted centre stone.
      for(let i=0;i<3;i++){
        const x=Math.cos(i*2*pi/3),z=Math.sin(i*2*pi/3);
        rod(g,bronze,.004,[x*.093,.704,z*.093],[x*.064,.848,z*.064]);
        cylinder(g,bronze,x*.093,.701,z*.093,.012,.007);
      }
      lathe(g,bronze,0,.818,0,[[.06,0],[.067,0],[.07,.022],[.063,.022],[.06,0]]);
      lathe(g,opal,0,.832,0,[[0,0],[.062,0],[.075,.057],[.112,.102],[.148,.117],[.148,.122],[.069,.087],[0,.074]]);
      lathe(g,steel,0,.947,0,[[.146,0],[.151,.002],[.151,.006],[.147,.007]]);
      const crystal=mat(0xf5ead7,.1,null,{metalness:.6,flatShading:true});
      s.mesh(g,new T.IcosahedronGeometry(.044,1),crystal,0,.939,0);
      for(const side of [-1,1]){
        cylinder(g,bronze,side*.155,.752,-.173,.014,.11);
        cylinder(g,palette.black,side*.155,.807,-.173,.011,.001);
      }
    }else{
      lathe(g,bronze,0,.698,-.02,[[0,0],[.085,0],[.085,.012],[.03,.02],[.02,.13],[.072,.145]]);
      ball(g,steel,0,.905,-.02,.085);
    }
  }
  // A diagonal section through the upper half of one tile crosses seven
  // raised ribs. The lower half stays flat. Both follow the wall in plan.
  const plainReturn=.19,tileWidth=(wallLength-plainReturn)/9,tileHeight=.611;
  const fluting=[[0,.022]];
  for(let k=0;k<7;k++){
    for(const [fraction,depth] of [[.06,.023],[.47,.042],[.59,.042],[.96,.022]])
      fluting.push([(k+fraction)/7,depth]);
  }
  for(let i=0;i<=8;i++)fluting.push([1+i/8,.022]);
  for(const side of [-1,1]){
    const g=group(shell);
    function surface(distance,y,depth){
      const [x,z]=benchWall(distance,depth);
      return [side*x,y,z];
    }
    // The door return stops at the tiled wall. The rounded seat end
    // projects into the open space beside the lantern.
    const [endX,endZ]=benchWall(wallLength);
    const cheek=[[endX+plainReturn,endZ],[endX+plainReturn,1.675],[4.479,1.675],[4.453,endZ]];
    const jamb=extrude(g,wall,new T.Shape(cheek.map(([x,z])=>new T.Vector2(side*x,-z))),3.557,0,.014);
    jamb.rotation.x=-pi/2;
    patch(g,trim,116,1,(u,v)=>surface(u*wallLength,.074+v*3.493,0));
    for(let i=0;i<9;i++)for(let j=0;j<4;j++){
      // Fold the edge of each tile back into the grout. Subdivide the
      // last columns so that even the plain triangle hugs the corner.
      const cols=i<5?1:8;
      const tile=patch(g,wall,cols+4,fluting.length-1,(u,v)=>{
        const [t,depth]=fluting[Math.round(v*(fluting.length-1))];
        const k=Math.round(u*(cols+4)),edge=Math.min(k,cols+4-k);
        const width=Math.min(t,2-t),lip=Math.min(.009,width/2);
        const offset=edge<2?(k<2?0:width):lip+(width-2*lip)*(k-2)/cols;
        const a=Math.max(0,t-1)+offset,b=1-t+a;
        const distance=i*tileWidth+.005+(side>0?a:1-a)*(tileWidth-.01);
        return surface(distance,1.111+tileHeight*j+b*(tileHeight-.012),edge===0?0:edge===1?depth-.004:depth);
      });
      const {uv,position:p}=tile.geometry.attributes;
      for(let k=0;k<p.count;k++)uv.setXY(k,p.getX(k)-side*p.getZ(k),p.getY(k));
    }
    function cushion(m,profile,radius=0){
      // Round only the exposed front corner in plan. The back stays
      // against the tiled wall all the way to the end of the cushion.
      const endProfile=(d,angle)=>d-radius*(1-Math.cos(angle))*Math.min(1,d/.5);
      const segments=radius?128:112;
      const pad=patch(g,m,segments,profile.length-1,(u,v)=>{
        const [y,d]=profile[Math.round(v*(profile.length-1))];
        const a=Math.max(0,u*segments-112)*pi/32;
        const dist=Math.min(1,u*segments/112)*(wallLength-radius)+radius*Math.sin(a);
        return surface(dist,rise+y,endProfile(d,a));
      });
      const {uv,position:p}=pad.geometry.attributes;
      for(let i=0;i<p.count;i++)uv.setXY(i,uv.getX(i)*wallLength*1.4,p.getY(i)*1.4+uv.getY(i)*.6);
      if(m!==trim)for(const last of [false,true]){
        const end=new T.Shape(profile.map(([y,d])=>new T.Vector2(last?endProfile(d,pi/2):d,y)));
        const [x,z]=benchWall(last?wallLength:0);
        const cap=s.mesh(g,new T.ShapeGeometry(end),m,side*x,rise,z);
        cap.rotation.y=last?pi/2:side>0?pi-wallAngle:wallAngle;
      }
    }
    cushion(skirting,[[0,0],[0,.566],[.269,.566],[.293,.547],[.319,.537],[.319,0]],.128);
    cushion(deep,[[.275,.56],[.307,.569],[.322,.569],[.322,.537]],.128);
    cushion(seat,[[.309,0],[.309,.576],[.315,.601],[.328,.627],[.351,.638],
      [.405,.638],[.423,.622],[.433,.591],[.44,.338],[.433,0]],.158);
    cushion(seat,[[.42,0],[.42,.145],[.436,.16],[.653,.134],[.765,.109],
      [.788,.083],[.796,.106],[.824,.108],[.846,.099],[.854,.072],[.854,0]]);
    cushion(trim,[[.779,.095],[.791,.103],[.799,.099]]);
    // The glowing divider rolls over the seat in a continuous curve.
    const [x,z]=benchWall(2.062);
    const arm=group(g,side*x,rise,z,-side*(pi/2+wallAngle));
    const shape=new T.Shape();
    shape.moveTo(0,.002);shape.lineTo(.825,.002);shape.lineTo(.825,.527);
    shape.quadraticCurveTo(.825,.746,.626,.758);
    shape.lineTo(.079,.773);shape.lineTo(0,0);shape.closePath();
    for(const [m,w,r] of [[steel,.246,.008],[light,.204,.016]]){
      const pad=extrude(arm,m,shape,w,-w/2,r);
      pad.rotation.y=-pi/2;pad.position.z=m===light?.014:0;
      pad.position.y=.016;
    }
    glow(arm,0,.591,.86,.536,1.25,.245,0xffe7b8);

    // Mirrored quarter tables on the centre-window side of each post.
    const postX=side*bayWidth/2;
    const stand=group(upper,postX-side*.132,0,sill(postX)+.076,pi);
    stand.name='Post table';
    const cap=new T.Shape();
    cap.moveTo(0,0);cap.lineTo(side*.519,0);
    cap.absarc(0,0,.519,side>0?0:pi,pi/2,side<0);cap.closePath();
    pedestal(stand,cap,.646);
    shadow(stand,side*.211,.006,-.211,.92,.92,.57);
  }
}
