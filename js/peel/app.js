import { Pull, award, jobs, clamp, read, save } from './game.js';
import { load } from './labels.js';
import { draw, layout, gluePoint, handle } from './stage.js';
import { Foley } from './audio.js';
import { binder } from './book.js';

export async function start({root,level,navigate,toggleSound}) {
  const $=id=>root.querySelector('#p-'+id);
  const canvas=$('drag'), tvTop=root.querySelector('.p-top');
  const foley=new Foley();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const warn=message=>{$('warning').textContent=message;$('warning').hidden=false;};
  const data=read(warn);
  const persist=()=>save(data,warn);
  const art=await load();
  const url=c=>c.toDataURL('image/png');
  const inks=art.prints.map(url);
  inks.shiny=art.foil.map(url);
  inks.sizes=art.prints.map(el=>el.height/el.width);
  const book=binder(root,data,inks,persist,foley,()=>navigate('play'));
  const focus=b=>b.focus({preventScroll:true});
  let active=false,view='play',phase='play',run=new Pull(data.open,data.assist);
  let raf=0,last=0,hand=null,elapsed=0,revealTime=0,drop=null,help=false;
  let w=0,h=0,dpr=1,tip='',snag='';
  const awake=()=>active && view==='play' && !document.hidden && !help;
  function say(value){
    if(value!==tip){$('tip').textContent=value;tip=value;}
  }
  function caution(value){
    if(value!==snag){$('snag').textContent=value;$('snag').hidden=!value;snag=value;}
  }
  function counts(){
    $('count').textContent=data.counts.filter(Boolean).length+'/'+jobs.length;
  }
  function sound(n) {
    foley.setVolume(n);
    $('sound').setAttribute('aria-pressed',String(!!n));
    $('sound').setAttribute('aria-label',n?'Mute sound':'Turn sound on');
  }
  function assist(){
    $('assist').setAttribute('aria-pressed',String(data.assist));
    $('assist').textContent=data.assist?'easy grip on':'easy grip off';
  }
  function stop() {
    hand=null;run.release();caution('');
    if(phase==='play' && run.p<1)say(run.p?'grab the edge to keep peeling':run.job.tip);
  }
  function freeze(){
    stop();book.finish();cancelAnimationFrame(raf);raf=0;foley.stop();
  }
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight;dpr=Math.min(window.devicePixelRatio||1,2);
    if(w && h){
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
      refresh();
    }
  }
  function refresh(){
    if(!awake() || !w || !h)return;
    draw(canvas,art,run,elapsed,w,h,dpr,phase,reduced.matches);
    const percent=Math.floor(run.p*100)+'%';
    if($('percent').textContent!==percent)$('percent').textContent=percent;
  }
  function schedule(){
    if(!awake() || raf)return;
    last=performance.now();raf=requestAnimationFrame(frame);
  }
  function result() {
    phase='end';hand=null;caution('');
    $('end').hidden=false;
    const failed=run.torn, lastJob=run.index===jobs.length-1;
    $('grade').textContent=failed?'in pieces':run.perfect?'✦ foil unlocked ✦':'added to your book';
    $('prize').hidden=failed;
    if(!failed)$('prize').src=run.perfect?inks.shiny[run.index]:inks[run.index];
    $('result').textContent=failed?'well, it’s off.':run.perfect?'perfect peel!':'one piece!';
    $('detail').textContent=failed?'pull a little slower to keep this sticker.':run.job.reveal;
    $('place').hidden=failed;
    $('next').textContent=lastJob?'all jobs':'next ›';
    $('hold').disabled=true;
    say(failed?'try again or keep going':lastJob?'that’s all six objects!':data.counts[run.index]+' in your book');
    focus(failed?$('again'):$('next'));
  }
  function finish() {
    hand=null;foley.event('pop',run.index);
    award(data,run);persist();counts();caution('');
    revealTime=0;
    phase=run.glue.length?'clean':'released';
    $('hold').textContent=phase==='clean'?'skip rub':'done';
    $('hold').disabled=phase==='released';
    say(phase==='clean'?'rub the glue spots away':run.job.reveal);
    refresh();
  }
  function frame(now) {
    raf=0;
    if(!awake())return;
    let dt=clamp((now-last)/1000,.001,.05);last=now;elapsed+=dt;
    if(phase==='play' && run.held && hand){
      if(hand.guide){
        hand.distance+=dt*run.job.rate/run.resistance;
        run.move(hand.distance,run.bend);
      }
      const previous=run.p;
      let event;
      for(let t=dt;t>0 && !event;t-=1/120)event=run.step(Math.min(1/120,t));
      foley.travel(run,run.p-previous,dt);
      if(event==='rip'){
        hand=null;foley.event('rip');caution('oops, it tore');
        say('grab the new edge or retry');
      } else if(event==='pop')finish();
      else if(run.held) {
        caution(run.warning);
        say(run.warning==='ease up'?'slow down so it doesn’t tear':hand.guide?'hold steady…':
          run.job.down?'keep pulling down':'keep pulling left');
      }
    }
    if(phase==='released'){
      revealTime+=dt;
      if(revealTime>(reduced.matches?.23:.66)){result();return;}
    }
    refresh();
    if(phase==='released'||(phase==='play' && (hand || !reduced.matches)))raf=requestAnimationFrame(frame);
  }
  const objectNumber=index=>String(index+1).padStart(2,'0');
  function reset(index) {
    stop();run=new Pull(index,data.assist);
    phase='play';revealTime=0;
    $('num').textContent=objectNumber(index);
    $('hold').textContent='hold to peel';$('hold').disabled=false;
    $('end').hidden=true; say(run.job.tip);caution('');
    canvas.setAttribute('aria-label',run.job.name+'. '+run.job.tip+'. Hold Space for a steady peel.');
    if(awake()){focus(canvas);refresh();schedule();}
  }
  function localPoint(event){
    const bounds=canvas.getBoundingClientRect(),v=layout(w,h,run.index);
    return {x:((event.clientX-bounds.left)*w/bounds.width-v.x)/v.s,
            y:((event.clientY-bounds.top)*h/bounds.height-v.y)/v.s};
  }
  function rub(pos){
    const before=run.glue.length;
    run.glue=run.glue.filter(g=>{
      const point=gluePoint(run.job,g);
      return Math.hypot(point.x-pos.x,point.y-pos.y)>Math.max(48,26/layout(w,h,run.index).s);
    });
    if(before!==run.glue.length){foley.event('rub');refresh();}
    if(!run.glue.length){hand=null;phase='released';say(run.job.reveal);schedule();}
  }
  canvas.onpointerdown=e=>{
    if(!awake() || hand || e.button!==0 || !['clean','play'].includes(phase))return;
    e.preventDefault();focus(canvas);foley.unlock();
    const start=localPoint(e),j=run.job;
    if(phase==='clean'){
      canvas.setPointerCapture(e.pointerId);hand={id:e.pointerId};rub(start);return;
    }
    const p=handle(run),near=Math.hypot(p.x-start.x,p.y-start.y)<Math.max(65,35/layout(w,h,run.index).s);
    if(!near && (Math.abs(start.x-j.x)>j.w*.6 || Math.abs(start.y-j.y)>j.h*.61)){
      say('start on the arrow');return;
    }
    canvas.setPointerCapture(e.pointerId);
    const v=layout(w,h,run.index);
    const room=j.down?(h-v.y)/v.s-start.y:start.x+v.x/v.s;
    const length=Math.min(j.down?j.h:j.w,(room-13/v.s)/Math.max(.08,1-run.p));
    hand={id:e.pointerId,start,length:Math.max(55,length)*.93,distance:0};
    run.grip();foley.event('grab');schedule();
  };
  canvas.onpointermove=e=>{
    if(!awake() || e.pointerId!==hand?.id || hand.guide)return;
    const pt=localPoint(e);
    if(phase==='clean'){rub(pt);return;}
    if(phase!=='play')return;
    const dx=pt.x-hand.start.x,dy=pt.y-hand.start.y,j=run.job;
    hand.distance=(j.down?dy:-dx)/hand.length;
    // A small dead zone keeps normal finger jitter out of the angle test.
    const off=(j.down?dx:dy)/Math.max(160,j.down?j.w:j.h);
    run.move(hand.distance,off);
  };
  function guide(id) {
    if(!awake()||hand)return;
    if(phase==='clean'){run.glue=[];phase='released';say(run.job.reveal);schedule();return;}
    if(phase!=='play')return;
    hand={id,guide:true,distance:0};run.grip();foley.event('grab');schedule();
  }
  function up(id,cancelled=false){
    if(id!==hand?.id)return;
    // Let a completed gesture settle even if the last animation frame
    // lagged behind the finger. Intentional short pulls still pause.
    if(!cancelled && run.held && run.target>=.992 &&
       (run.p>.91 || run.index===0 || run.assist)) {
      hand={id:'settle'};run.target=1.04;schedule();return;
    }
    stop();refresh();
  }
  $('hold').onpointerdown=e=>{
    if(e.button!==0 || hand)return;
    e.preventDefault();$('hold').setPointerCapture(e.pointerId);guide(e.pointerId);
  };
  for(const el of [canvas,$('hold')]){
    el.onpointerup=e=>up(e.pointerId);
    el.onpointercancel=el.onlostpointercapture=e=>up(e.pointerId,true);
    el.oncontextmenu=e=>e.preventDefault();
  }
  $('hold').onclick=e=>{if(!e.detail){if(hand?.id==='tap')up('tap');else guide('tap');}};
  function choose(){
    const grid=$('grid');grid.replaceChildren();
    for(const [i,j] of jobs.entries()){
      const btn=document.createElement('button'),pic=new Image(),mini=document.createElement('canvas');
      mini.width=395;mini.height=247;draw(mini,art,new Pull(i),0,395,247,1,'still',true);
      pic.alt=j.name;pic.src=url(mini);
      const number=document.createElement('span');number.textContent=objectNumber(i);
      btn.append(pic,number);btn.disabled=i>data.open;
      if(btn.disabled||data.counts[i]){
        const tag=document.createElement('b');
        tag.textContent=btn.disabled?'locked':data.foil[i]?'✦ foil':'✓';btn.append(tag);
      }
      btn.onclick=()=>{reset(i);navigate('play');};grid.append(btn);
    }
    focus(grid.children[run.index]);
  }
  function toggleHelp(next) {
    help=next;
    $('how').hidden=!help;
    $('help').setAttribute('aria-expanded',String(help));
    tvTop.inert=help;$(view).inert=help;
    if(help){freeze();focus($('ok'));}
    else if(active){focus(view==='play'?canvas:$('help'));refresh();schedule();}
  }
  $('help').onclick=()=>toggleHelp(true);
  $('ok').onclick=()=>toggleHelp(false);
  $('how').onclick=e=>{if(e.target===$('how'))toggleHelp(false);};
  $('assist').onclick=()=>{data.assist=!data.assist;run.assist=data.assist;persist();assist();};
  $('sound').onclick=()=>{toggleSound();foley.event('press');};
  $('retry').onclick=$('again').onclick=()=>reset(run.index);
  $('next').onclick=()=>{if(run.index===jobs.length-1)navigate('levels');else reset(run.index+1);};
  $('place').onclick=()=>{drop=run.index;navigate('book');};
  for(const b of root.querySelectorAll('[data-p]'))b.onclick=()=>navigate(b.dataset.p);
  root.addEventListener('keydown',e=>{
    if(!active || e.ctrlKey || e.metaKey || e.altKey)return;
    if(e.key==='Escape'){
      e.preventDefault();
      if(help)toggleHelp(false);else if(view!=='play')navigate('play');else toggleHelp(true);
    } else if(awake() && e.code==='Space' && (e.target===canvas || e.target===$('hold'))){
      e.preventDefault();if(!e.repeat)guide('keyboard');
    }
  });
  window.addEventListener('keyup',e=>{if(e.code==='Space')up('keyboard');});
  window.addEventListener('blur',()=>{if(active){stop();book.finish();foley.stop();}});
  document.addEventListener('visibilitychange',()=>{
    if(!active)return;
    if(document.hidden)freeze();else {refresh();schedule();}
  });
  new ResizeObserver(()=>{if(awake())resize();}).observe(canvas);
  reduced.addEventListener('change',()=>{refresh();schedule();});
  sound(level());counts();assist();reset(run.index);
  return {
    activate(next) {
      if(help)toggleHelp(false);
      freeze();view=next;active=true;
      for(const id of ['play','levels','book'])$(id).hidden=id!==view;
      for(const b of root.querySelectorAll('[data-p]'))b.setAttribute('aria-current',String(b.dataset.p===view && view!=='play'));
      counts();
      if(view==='levels')choose();
      if(view==='book'){
        book.paint();focus($('return'));
        if(drop!==null){book.place(drop);drop=null;}
      }
      if(view==='play'){
        resize();schedule();focus(phase==='end'?$('next'):canvas);
      }
    },
    pause(){active=false;freeze();if(help)toggleHelp(false);},
    setVolume:sound
  };
}
