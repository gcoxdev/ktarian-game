import { visits } from './sequence.mjs';

// Controls own the review clock only. The room poses and play camera come
// from the same player used at the level boundaries.
export function createReview({load,show,reduced}){
  const panel=document.getElementById('review');
  const el=id=>panel.querySelector('#'+id);
  const seek=el('reviewSeek'),play=el('reviewPlay'),speed=el('reviewSpeed');
  const board=el('reviewBoard'),cycle=el('reviewCycle'),tabs=el('reviewTabs'),beats=el('reviewBeats');
  let index=0,t=0,playing=!reduced,dirty=true,loading=true;
  const format=n=>n.toFixed(1).padStart(4,'0');
  const chosen=()=>visits[index];
  function toggle(on){
    playing=on;
    play.textContent=on?'Ⅱ':'▶';
    play.title=on?'Pause (Space)':'Play (Space)';
    play.setAttribute('aria-label',on?'Pause':'Play');
  }
  function jump(value){
    t=Math.max(0,Math.min(chosen().end,value));dirty=true;
  }
  function button(parent,label,click){
    const b=document.createElement('button');
    b.textContent=label;b.onclick=click;parent.append(b);
    return b;
  }
  function select(i,at=playing?0:.7){
    index=(i+visits.length)%visits.length;
    const visit=chosen();
    for(const [j,b] of [...tabs.children].entries())b.setAttribute('aria-pressed',j===index);
    tabs.children[index].scrollIntoView({inline:'center',block:'nearest'});
    seek.max=visit.end;beats.replaceChildren();
    for(const [name,time] of visit.beats){
      const b=button(beats,name,()=>{jump(time||.7);toggle(false)});
      b.title=time.toFixed(1)+' s';
    }
    el('reviewName').textContent=visit.name;
    el('reviewLoading').textContent='Preparing '+visit.name+'…';
    el('reviewLoading').hidden=false;
    document.title=visit.name+' · Level walkthroughs';
    jump(at);loading=true;
  }
  for(const [i,v] of visits.entries()){
    const b=button(tabs,v.name,()=>select(i));
    const tag=document.createElement('span');
    tag.textContent=v.range;b.prepend(tag);
  }
  function move(i){
    select(index+i);
  }
  el('reviewPrev').onclick=()=>move(-1);
  el('reviewNext').onclick=()=>move(1);
  el('reviewReset').onclick=()=>{jump(0);toggle(true)};
  play.onclick=()=>{if(t>=chosen().end)jump(0);toggle(!playing)};
  seek.oninput=()=>{toggle(false);jump(+seek.value)};
  board.onchange=()=>dirty=true;
  el('reviewHide').onclick=()=>{
    const hidden=panel.classList.toggle('minimal');
    el('reviewHide').textContent=hidden?'Show controls':'Hide controls';
  };
  addEventListener('resize',()=>dirty=true);
  addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||e.target.tagName==='SELECT')return;
    if(e.code==='Space')play.click();
    else if(e.code==='KeyH')el('reviewHide').click();
    else if(e.code==='KeyR')el('reviewReset').click();
    else if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
      const dir=e.code==='ArrowRight'?1:-1;
      if(e.shiftKey||e.target===seek){toggle(false);jump(t+dir*(e.shiftKey?.1:1))}
      else move(dir);
    }else if(/^[1-6]$/.test(e.key))select(+e.key-1);
    else return;
    e.preventDefault();
  });
  panel.hidden=false;
  const args=new URLSearchParams(location.search);
  const start=Math.max(0,visits.findIndex(v=>v.id===args.get('scene')));
  if(args.has('t'))playing=false;
  select(start,args.has('t')?Number(args.get('t'))||0:playing?0:.7);
  toggle(playing);
  return {advance(dt){
    const v=chosen();
    if(loading){
      load(v);dirty=true;
    }else if(playing){
      if(t>=v.end){
        if(cycle.checked){select(index+1);return}
        toggle(false);
      }else jump(t+Math.min(.16,dt)*Number(speed.value));
    }
    if(!dirty)return;
    const k=v.beats.findLastIndex(b=>t>=b[1]);
    for(const [i,b] of [...beats.children].entries()){
      if(i===k&&b.getAttribute('aria-current')!=='true')b.scrollIntoView({inline:'nearest',block:'nearest'});
      b.setAttribute('aria-current',i===k);
    }
    el('reviewTime').textContent=format(t)+' / '+format(v.end)+' s';
    seek.value=t;seek.style.setProperty('--progress',t/v.end*100+'%');
    show(v,t,board.checked,playing?Math.min(.08,dt)*Number(speed.value):0);
    el('reviewLoading').hidden=true;loading=false;dirty=false;
  }};
}
