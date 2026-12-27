import { aftRoles } from './bridge-plan.mjs';

// Locally drawn glass controls. Each station pairs a diagnostic display with
// a shallower touch surface. All text and diagrams are part of the texture.
export function bridgeDisplays(s){
  const {texture,basic,random,tau}=s;
  const colors=['#edae65','#fff2be','#dec694','#ff9958','#e6e6ce','#a0d6df','#cca9b0'];
  const ink='#080819';
  function artwork(w,h,draw){
    return basic(0xffffff,texture(w,h,(c)=>{
      function rect(x,y,w,h,color,r=0){
        c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
      }
      function type(label,x,y,size,color='#fff1bb'){
        c.fillStyle=color;c.font='bold '+size+'px sans-serif';c.fillText(label,x,y);
      }
      function oval(x,y,a,b,tint,fill=false){
        c.beginPath();c.ellipse(x,y,a,b,0,0,tau);
        if(fill){c.fillStyle=tint;c.fill()}else{c.strokeStyle=tint;c.stroke()}
      }
      rect(0,0,w,h,ink);
      draw({c,w,h,rect,type,oval});
      const reflection=c.createLinearGradient(0,0,w*.25,h);
      reflection.addColorStop(0,'#8482ba26');reflection.addColorStop(.48,'#6560a508');reflection.addColorStop(1,'#00000010');
      rect(0,0,w,h,reflection);
    }));
  }
  function diagram({c,oval,rect,type},i){
    c.save();c.translate(368,216);c.lineWidth=2;
    c.strokeStyle='#2a324b';c.beginPath();
    for(let j=-5;j<=5;j++){
      c.moveTo(j*33,-113);c.lineTo(j*33,113);c.moveTo(-165,j*21);c.lineTo(165,j*21);
    }
    c.stroke();
    if(i===2){
      // Mission timeline with a highlighted observation interval.
      for(let j=0;j<9;j++){
        const start=-157+(j*61)%189, y=-99+j*23;
        rect(-157,y,314,9,'#31354e',4);
        rect(start,y,55+(j*19)%74,10,j===4?'#fff8ca':'#a6c0d2',5);
      }
      rect(41,-113,3,225,'#ffbf51');
    }else if(i===3){
      for(let j=0;j<12;j++){
        const h=57+40*Math.sin(j*.6);
        for(let k=-1;k<2;k+=2){
          rect(j*26-155,k<0?-h:3,18,h-3,k<0?'#d9c5ac':'#9eabd3',2);
        }
      }
      rect(-159,-1,314,2,'#ffd17a');
    }else if(i===4){
      for(const j of [-1,1]){
        rect(-152,j*64-12,191,24,'#ffb35d',10);
        rect(-142,j*64-5,147,10,ink,5);
        rect(-81,j*28-37,14,74,'#ddd2a0');
      }
      oval(-18,0,99,30,'#fdd489',true);oval(73,0,66,97,'#ffe39b',true);
      for(let j=1;j<6;j++)oval(73,0,j*11,j*17,'#906447');
      oval(63,0,30,21,'#fbbe71',true);
    }else if(i%2){
      for(let n=0;n<6;n++){
        oval(0,0,25+n*25,19+n*17,n%2?'#adc4e3':'#e7c784');
        oval((25+n*25)*Math.cos(5*n+i),(19+n*17)*Math.sin(5*n+i),5,5,'#f5bc72',true);
      }
      oval(0,0,13,13,'#ffbe4c',true);
    }else{
      for(let n=0;n<3;n++){
        c.strokeStyle=colors[n*2];c.beginPath();
        for(let j=0;j<=200;j++)c.lineTo(j*1.6-160,63*(n-1)+Math.sin(j*.124+i+n)*14+random()*18-9);
        c.stroke();
      }
    }
    type(String(12647+i*765),92,-96,14);c.restore();
  }
  const ivory='#fff2b7',cool='#cce4ec',gold='#f6ba67',lavender='#b1b1e6';
  const chips=[ivory,ivory,cool,gold,'#e0d69b',lavender,'#ecebbe'];
  // Sparse rows of numbers, soft keys and status lamps behind smoked glass.
  function data({rect,type},x,y,w,h,columns,rows,seed){
    for(let i=0;i<columns;i++)for(let j=0;j<rows;j++){
      const a=x+i*w/columns,b=y+j*h/rows;
      const number=(i*3989+j*5667+seed*7969)%8888+1000;
      const tint=chips[(i*2+j+seed)%chips.length],size=Math.min(w/columns/3.3,h/rows*.77);
      if((i+seed+j*3)%5===0)continue;
      const button=(number%7)<3;
      if(button)rect(a,b,w/columns-3,h/rows-3,tint,2);
      type(String(number),a+3,b+size,size,button?ink:tint);
    }
  }
  function mainDisplay(i){
    return artwork(896,530,p=>{
      const {rect,type}=p;
      // Broad bands frame the instrument readout, above and below.
      for(const bottom of [false,true]){
        const y=bottom?447:21;
        rect(92,y,731,62,ivory,29);
        rect(173,bottom?y-8:y+24,588,45,ink,15);
        rect(43,y,38,63,gold,5);
        rect(250,y,6,63,ink);rect(691,y,5,63,ink);
        type(bottom?'01   •   '+String(3701+i*39):aftRoles[i],289,bottom?y+57:y+20,18,ink);
      }
      rect(60,104,95,321,ivory,11);rect(77,133,86,270,ink,7);
      for(let j=0;j<6;j++){
        rect(60,141+j*44,97,34,j===i?gold:chips[j],5);
        type('0'+(i+1)+'   '+(87-j*9),71,164+j*44,18,ink);
      }
      data(p,181,116,119,306,2,13,i);
      data(p,662,107,177,317,3,15,i+2);
      p.c.save();p.c.translate(446,272);p.c.scale(.87,.879);p.c.translate(-368,-216);
      diagram(p,i);p.c.restore();
      type(aftRoles[i],318,108,22,cool);
      rect(315,398,324,4,lavender);
      type(String(73561+i*3499)+'     '+(380+i)+'   •   0172    36',319,425,17);
    });
  }
  const displays=aftRoles.map((_,i)=>mainDisplay(i));
  const keyboards=aftRoles.map((name,i)=>artwork(800,362,p=>{
    const {rect,type}=p;
    rect(18,17,366,34,ivory,14);
    type(name,43,42,21,ink);
    for(let j=0;j<6;j++){
      const x=396+j*65;
      rect(x,17,60,32,chips[(j+i)%7],5);
      type(String(157+j*91),x+11,40,17,ink);
    }
    const split=[279,416,309,365,480][i];
    rect(split,63,6,284,lavender);
    rect(19,62,756,5,cool);
    data(p,19,76,split-31,146,Math.round(split/74),5,i);
    data(p,19,230,split-31,118,Math.round(split/51),4,i+13);
    const x=split+21;
    data(p,x,76,779-x,78,5,3,i+9);
    rect(x,160,778-x,65,ivory,23);
    rect(x+64,187,693-x,46,ink,14);
    rect(x,205,39,140,ivory);
    for(let j=0;j<4;j++)rect(x,217+j*34,42,6,ink);
    data(p,x+53,207,728-x,141,Math.round((728-x)/73),5,i+17);
  }));
  const wings=[0,1].map(i=>artwork(448,768,p=>{
    const {rect,type,oval}=p;
    if(!i){
      type('AUXILIARY SYSTEMS',28,75,32,'#8dcabd');
      for(let j=0;j<8;j++){
        const y=122+j*79;
        rect(28,y,180,28,'#4e8f83',6);
        type(String(164634+j*193),290,y+25,30,'#8bd3af');
        rect(28,y+41,106+random()*280,12,'#9bc5ab',4);
      }
    }else{
      rect(18,26,412,33,ivory,15);rect(18,709,412,33,ivory,15);
      type('STRUCTURAL INTEGRITY',32,117,28);
      p.c.lineWidth=2;
      for(let j=0;j<6;j++)oval(224,316,72+j*22,22+j*22,j%2?gold:ivory);
      rect(42,312,364,8,gold);
      data(p,30,495,388,188,5,6,17);
    }
  }));
  const pads=['CONN','OPERATIONS','COMMAND','NAVIGATION'].map((label,i)=>artwork(960,344,p=>{
    const {rect,type,oval}=p;
    rect(18,14,925,85,ivory,33);rect(148,46,678,67,ink,14);
    rect(18,75,103,121,ivory);rect(16,87,108,9,ink);
    type(label,373,38,22,ink);
    for(let j=0;j<4;j++){
      rect(142+j*199,13,6,37,ink);rect(132+j*173,66,157,32,chips[(j+i)%7],8);
      type(String(58481+j*277),166+j*173,89,20,ink);
    }
    rect(14,113,938,9,ink);rect(130,129,814,5,cool);
    data(p,19,144,212,177,3,7,i+1);
    data(p,246,144,151,177,2,6,i+2);
    for(let j=0;j<4;j++)oval(492,224,23+j*14,23+j*14,j%2?ivory:cool);
    rect(446,223,91,6,gold);rect(489,175,6,97,ivory);
    data(p,593,149,344,149,5,6,2*i+1);
    rect(592,305,343,16,ivory,6);
  }));
  const apron=[0,1,2,3].map(i=>artwork(i===2?138:540,159,p=>{
    const {rect,type}=p;
    if(i===1){
      rect(24,112,107,12,'#c68953',6);rect(164,115,42,8,gold,3);
      type('MAIN VIEWER',377,127,15,'#dcb67c');
    }else if(i===2)data(p,14,15,117,133,2,4,3);
    else{
      rect(19,14,497,49,ivory,16);rect(117,43,285,26,ink,9);
      rect(293,10,10,58,ink);data(p,23,78,502,73,6,3,i);
    }
  }));
  const key=artwork(160,600,({rect,type})=>{
    rect(23,61,114,468,'#fc8b38',42);rect(55,103,84,381,ink,16);
    for(let k=0;k<9;k++){
      rect(21,107+k*42,115,5,ink);rect(61,113+k*42,74,29,colors[k%4],3);
      type(String(k+412),83,134+k*42,15,ink);
    }
    rect(27,545,106,25,'#ffbc62',12);
  });
  const tactical=Array.from({length:4},(_,i)=>artwork(720,456,({c,rect,oval,type})=>{
    rect(18,22,683,33,'#d1f5ff',16);rect(98,20,282,42,ink);
    type(['DEFENSE','TACTICAL','SENSORS','TRACKING'][i],122,48,26);
    for(let j=0;j<5;j++){
      const x=20+j*126;
      rect(x,66,112,27,colors[j],3);
      type(String(2248+j*103),x+12,87,18,ink);
    }
    for(let k=0;k<2;k++){
      const x=35+350*k;
      if(i===1&&k===0){
        for(let j=0;j<6;j++){c.lineWidth=4;oval(160,236,18+19*j,18+19*j,colors[j])}
        rect(150,232,95,7,'#7aeaff');
      }else for(let j=0;j<7;j++){
        rect(x,113+j*34,82,25,colors[(i+j)%7],10);
        rect(x+91,113+j*34,197,25,j%3?'#bef3fa':'#eed897',3);
        type(String(35773+j*37),x+97,133+j*34,17,ink);
        rect(x+171,117+j*34,random()*99,16,ink);
      }
    }
    for(let j=0;j<13;j++){
      rect(23+j*52,368,46,62,j%2?'#a7dce6':'#f6ca85',6);
      type(String(j+110),28+j*52,408,19,ink);
    }
  }));
  const status=artwork(232,156,({rect,type})=>{
    for(let j=0;j<4;j++){
      rect(21,16+j*33,69,20,'#55978a',6);
      type(String(26348+j*17),122,34+j*33,21,'#8af5cf');
    }
  });
  const arm=['PORT','STARBOARD'].map((side,i)=>artwork(276,626,({rect,type})=>{
    rect(8,9,258,61,'#f9e9bf',18);type(side,31,48,29,ink);
    for(let j=0;j<9;j++)for(let k=0;k<3;k++){
      const x=11+k*87,y=82+j*54;
      rect(x,y,80,47,colors[(i+k+2*j)%7],10);
      type(String(202+i*100+j*3+k),x+12,y+32,21,ink);
    }
    rect(10,583,253,28,'#89d2e1',14);
  }));
  // Two short displays climb each command console. Keep the diagrams
  // and key rows separate so neither runs across the join in the glass.
  const commandDisplays=[
    artwork(420,356,p=>{
      const {rect,type}=p;
      rect(12,12,234,34,ivory,12);type('SYSTEM STATUS',29,36,22,ink);
      rect(255,12,152,34,cool,12);
      data(p,14,61,244,182,4,6,8);
      for(let j=0;j<6;j++)rect(273,63+29*j,85+(j*29)%49,19,j%3?cool:gold,4);
      for(let j=0;j<5;j++){
        const x=13+j*80;
        rect(x,259,74,53,chips[j],8);type(String(310+j*17),x+12,293,23,ink);
        rect(x,322,74,18,chips[5-j],7);
      }
    }),
    artwork(384,454,p=>{
      const {rect,type,oval,c}=p;
      rect(14,16,356,35,cool,13);type('COMMAND',34,42,23,ink);
      c.lineWidth=4;
      for(let i=0;i<4;i++)oval(156,174,47+i*19,47+i*19,i%2?ivory:cool);
      rect(39,172,234,4,gold);rect(154,65,4,218,gold);
      for(let i=0;i<7;i++)rect(282,72+29*i,83,21,chips[i],5);
      rect(13,293,357,8,ivory,4);
      data(p,15,315,356,131,5,4,4);
    })
  ];
  return {artwork,displays,wings,pads,keyboards,apron,key,tactical,status,arm,commandDisplays};
}

// One decal per leaf. The two pale rules beside the joint and the deck
// number stay attached to their own panels as the ready-room doors part.
export function deckLabel(s,parent,sign,label,x,y,z,reverse=false){
  const left=sign<0, width=left?.084:.292;
  const map=s.texture(left?168:584,160,(c,w,h)=>{
    c.fillStyle='#803f29';
    c.beginPath();c.roundRect(0,0,w,h,left?[56,0,0,56]:[0,56,56,0]);c.fill();
    c.fillStyle='#fff4d4';
    c.font='112px "Ktarian Turbolift Label"';
    c.textBaseline='middle';c.textAlign=left?'right':'left';
    c.fillText(left?'01':label,left?w-36:26,h*.53,w-53);
    for(const v of [6,20])c.fillRect(left?w-v-5:v,0,5,h);
  });
  const offset=sign*(width/2+.004);
  const decal=s.plane(parent,s.basic(0xffffff,map,{alphaTest:.5}),x+(reverse?-offset:offset),y,z,width,.08);
  if(reverse)decal.rotation.y=s.pi;
}
