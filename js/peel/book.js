import { clamp, jobs, extras, papers } from './game.js';

export function binder(root, data, inks, persist, foley, back) {
  const $=id=>root.querySelector('#p-'+id);
  const paper=$('page'), tray=$('stock'), names=[...jobs.map(j=>j.print),...extras];
  const page=()=>data.pages[data.page];
  const history=[], future=[];
  let picked=null,drag=null,earned=false;
  const snapshot=(index=data.page)=>JSON.stringify([index,data.pages]);
  function remember(before) {
    if(before===snapshot())return;
    history.push(before); if(history.length>45)history.shift();
    future.length=0;persist();tools();
  }
  function restore(from,to){
    if(!from.length)return;
    const [index,pages]=JSON.parse(from.pop());
    // Undo and redo both show the page where the change was made.
    to.push(snapshot(index));data.page=index;data.pages=pages;
    picked=null;paint();persist();foley.event('turn');
  }
  function left(id){
    return data.counts[id]-data.pages.reduce((n,p)=>n+p.pieces.filter(s=>s.id===id).length,0);
  }
  function tools() {
    $('undo').disabled=!history.length;$('redo').disabled=!future.length;
    for(const b of $('tools').children) {
      b.disabled=!picked || (b.dataset.tool==='foil' && !data.foil[picked.id]);
      if(b.dataset.tool==='foil')b.setAttribute('aria-pressed',String(!!picked?.foil));
    }
    $('instruct').textContent='';
    for(const [i,node] of [...paper.children].entries())
      node.classList.toggle('is-picked',picked===page().pieces[i]);
  }
  // Reuse the art while turning pages and editing. Only an earned copy can run out.
  const buttons=names.map((name,id)=>{
    const b=document.createElement('button'),img=new Image();
    img.src=inks[id];img.alt='';img.draggable=false;
    b.title=name;b.setAttribute('aria-label','place '+name);b.append(img);
    if(id<jobs.length)b.append(document.createElement('small'));
    b.onclick=()=>place(id);
    return b;
  });
  const empty=document.createElement('p');
  empty.textContent='Peel in one piece to earn a sticker.';
  function stock(){
    const total=data.counts.filter(Boolean).length;
    $('total').textContent=total+'/'+jobs.length;
    $('starter').setAttribute('aria-pressed',String(!earned));
    $('earned').setAttribute('aria-pressed',String(earned));
    tray.setAttribute('aria-labelledby',earned?'p-earned':'p-starter');
    if(!earned){tray.replaceChildren(...buttons.slice(jobs.length));return;}
    if(!total){tray.replaceChildren(empty);return;}
    const collected=[];
    jobs.forEach((job,id)=>{
      if(!data.counts[id])return;
      const b=buttons[id],available=left(id);
      b.disabled=!available;
      b.classList.toggle('p-holo',data.foil[id]);
      b.lastChild.textContent='×'+available;
      b.setAttribute('aria-label','place '+job.print+', '+available+' left'+(data.foil[id]?', foil available':''));
      collected.push(b);
    });
    tray.replaceChildren(...collected);
  }
  $('starter').onclick=()=>{earned=false;stock();};
  $('earned').onclick=()=>{earned=true;stock();};
  function position(node,p) {
    const w=paper.clientWidth,h=paper.clientHeight;
    const size=[.41,.45,.5,.61,.29,.74,.17,.32,.19,.2][p.id] ?? .22;
    const ratio=inks.sizes[p.id];
    // On short, wide pages, scale the art to the available height as well.
    const scaleWidth=h?Math.min(w,h*1.55):w;
    const width=Math.max(16,Math.min(scaleWidth*size*p.size,(h||w)*.83/ratio,w*.92));
    Object.assign(node.style,{left:p.x*100+'%',top:p.y*100+'%',width:width+'px',
      transform:'translate(-50%,-50%) rotate('+p.angle+'deg)'});
  }
  function raise(node,p) {
    const arr=page().pieces;
    if(p!==arr.at(-1)) {arr.splice(arr.indexOf(p),1);arr.push(p);paper.append(node);}
    picked=p;tools();
  }
  function showPaper(){
    paper.dataset.paper=page().paper;
    for(const swatch of $('papers').children){
      swatch.setAttribute('aria-pressed',String(swatch.dataset.paper===paper.dataset.paper));
    }
  }
  function paint(focus=false){
    if(drag)finish();
    showPaper();
    $('folio').textContent='page '+(data.page+1)+' / '+data.pages.length;
    paper.replaceChildren();
    for(const p of page().pieces){
      const node=document.createElement('button'),img=new Image();
      const source=p.id<jobs.length?'earned':'starter';
      node.className='p-piece';node.title=names[p.id]+' · '+source;
      node.setAttribute('aria-label',names[p.id]+', '+source+' sticker, move with arrow keys');
      img.src=p.foil?inks.shiny[p.id]:inks[p.id];img.draggable=false;img.alt='';node.append(img);
      paper.append(node);position(node,p);
      node.onpointerdown=e=>{
        if(drag || e.button!==0)return;
        e.preventDefault();const before=snapshot();
        const box=paper.getBoundingClientRect();
        raise(node,p);node.focus({preventScroll:true});
        node.setPointerCapture(e.pointerId);
        drag={id:e.pointerId,x:e.clientX,y:e.clientY,sx:p.x,sy:p.y,box,before,p,node};
        foley.event('grab');
      };
      node.onpointermove=e=>{
        if(e.pointerId!==drag?.id || drag.node!==node)return;
        p.x=clamp(drag.sx+(e.clientX-drag.x)/drag.box.width,.06,.94);
        p.y=clamp(drag.sy+(e.clientY-drag.y)/drag.box.height,.06,.94);
        position(node,p);
      };
      node.onpointerup=node.onlostpointercapture=node.onpointercancel=e=>{
        if(e.pointerId===drag?.id)finish();
      };
      node.onclick=e=>{if(!e.detail){const before=snapshot();raise(node,p);remember(before);}};
      node.onfocus=()=>{picked=p;tools();};
      node.onkeydown=e=>{
        if(!e.key.startsWith('Arrow'))return;
        e.preventDefault();
        const before=snapshot(),n=e.shiftKey?.06:.015;
        p.x=clamp(p.x+({ArrowLeft:-n,ArrowRight:n}[e.key]||0),.06,.94);
        p.y=clamp(p.y+({ArrowDown:n,ArrowUp:-n}[e.key]||0),.06,.94);
        position(node,p);remember(before);
      };
    }
    stock();tools();
    if(focus)paper.children[page().pieces.indexOf(picked)]?.focus({preventScroll:true});
  }
  function finish(){
    if(!drag)return;
    const {before}=drag;drag=null;remember(before);foley.event('press');
  }
  function place(id){
    if(id<jobs.length && left(id)<=0)return;
    earned=id<jobs.length;
    if(page().pieces.length>=60){$('instruct').textContent='page full';return;}
    const before=snapshot(),n=page().pieces.length;
    picked={id,x:.5+(n%3-1)*.11,y:.51+((n*3)%7-3)*.072,angle:(n%5)*6-11,size:1,foil:!!data.foil[id]};
    page().pieces.push(picked);remember(before);paint(true);foley.event('press');
  }
  function edit(action) {
    if(!picked)return;
    const before=snapshot();
    if(action==='turn'||action==='turn-left'){
      picked.angle=(picked.angle+(action==='turn'?15:-15))%360;
    }
    if(action==='small'||action==='large')picked.size=clamp(picked.size+(action==='large'?.14:-.14),.4,2);
    if(action==='foil' && data.foil[picked.id])picked.foil=!picked.foil;
    if(action==='remove'){page().pieces.splice(page().pieces.indexOf(picked),1);picked=null;}
    remember(before);paint();foley.event(action==='remove'?'grab':'press');
  }
  paper.onpointerdown=e=>{if(e.target===paper && !drag){picked=null;tools();}};
  for(const b of $('tools').children)b.onclick=()=>edit(b.dataset.tool);
  papers.forEach((name,type)=>{
    const swatch=document.createElement('button');
    swatch.dataset.paper=type;swatch.title=name;swatch.setAttribute('aria-label',name);
    swatch.onclick=()=>{
      if(page().paper===type)return;
      finish();
      const before=snapshot();page().paper=type;remember(before);showPaper();foley.event('turn');
    };
    $('papers').append(swatch);
  });
  function turn(delta){
    finish();data.page=(data.page+delta+data.pages.length)%data.pages.length;picked=null;paint();persist();foley.event('turn');
  }
  $('prev').onclick=()=>turn(-1);$('more').onclick=()=>turn(1);
  $('return').onclick=back;
  $('undo').onclick=()=>restore(history,future);
  $('redo').onclick=()=>restore(future,history);
  new ResizeObserver(()=>{
    if(paper.clientWidth)page().pieces.forEach((p,i)=>position(paper.children[i],p));
  }).observe(paper);
  return {paint,place,finish};
}
