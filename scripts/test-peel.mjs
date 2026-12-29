import assert from 'node:assert/strict';
import { Pull, jobs, extras, papers, read, save, award, key } from '../js/peel/game.js';

const vault = new Map();
globalThis.localStorage = {
  getItem: k => vault.get(k) ?? null,
  setItem: (k,v) => vault.set(k,v)
};

function peel(run, fps=60, offset=0, until=1) {
  run.grip();
  let distance=0;
  for(let n=0;n<fps*12 && run.p<until;n++){
    distance+=run.job.rate/run.resistance/fps;
    run.move(distance,run.bend+offset);
    for(let dt=1/fps;dt>0;dt-=1/120)run.step(Math.min(dt,1/120));
  }
  run.release();
  assert.ok(run.p>=until,run.job.name+' stopped at '+run.p);
}

for(const fps of [30,60,120]){
  const data=read();
  for(const [i] of jobs.entries()){
    const run=new Pull(i);
    assert.equal(data.open,i);
    peel(run,fps);
    assert.equal(run.perfect,true);
    award(data,run);
    award(data,run);
    assert.equal(data.counts[i],1);
    assert.ok(data.foil[i]);
  }
  assert.equal(data.open,jobs.length-1);
}

const book=read();
assert.equal(book.pages.length,5);
assert.equal(extras.length,16);
assert.equal(papers.length,10);
const regrip=new Pull(1);
peel(regrip,60,0,.3);
const paused=regrip.p;
regrip.step(1);
assert.equal(regrip.p,paused);
peel(regrip);
assert.equal(regrip.perfect,false);
award(book,regrip);
assert.equal(book.counts[1],1);
assert.equal(book.foil[1],false);
const crooked=new Pull(2);
peel(crooked,60,.24);
assert.ok(crooked.glue.length>0);
assert.equal(crooked.perfect,false);
award(book,crooked);
assert.equal(book.counts[2],0,'glue must be rubbed off before collecting');
assert.equal(book.open,2,'cleanup is required to unlock the next object');
crooked.glue.length=0;
award(book,crooked);
assert.equal(book.counts[2],1);
assert.equal(book.foil[2],false);

const fast=new Pull(3);
fast.grip();
fast.move(1.05,0);
for(let i=0;i<120;i++)fast.step(1/120);
assert.ok(fast.torn && !fast.held && fast.p<1);
peel(fast);
award(book,fast);
assert.equal(book.counts[3],0);
assert.equal(book.open,4);
const assisted=new Pull(5,true);
assisted.grip();
assisted.move(1.05,.45);
for(let i=0;i<600;i++)assisted.step(1/120);
assert.ok(assisted.perfect);

const piece={id:1,x:.3,y:.4,size:1.4,angle:45,foil:false};
book.pages[0].pieces.push(piece,piece,{id:-1});
save(book,assert.fail);
assert.deepEqual(read().pages[0].pieces,[piece]);
// Upgrade a four-page save without renumbering any old stickers or papers.
const legacy=read();
legacy.page=3;
legacy.pages.pop();
legacy.pages.forEach((p,i)=>p.pieces.push({...piece,id:6+i}));
legacy.foil[1]=legacy.pages[0].pieces[0].foil=true;
save(legacy,assert.fail);
const expanded=read();
assert.equal(expanded.page,3);
assert.deepEqual(expanded.pages.slice(0,4),legacy.pages);
assert.deepEqual(expanded.pages[4],{pieces:[],paper:4});
assert.deepEqual(expanded.counts,legacy.counts);
assert.deepEqual(expanded.foil,legacy.foil);
expanded.page=4;
const starters=extras.map((_,i)=>({...piece,id:jobs.length+i}));
expanded.pages[4].pieces=[...starters,piece,{...piece,id:jobs.length+extras.length}];
for (const paper of papers.keys()){
  expanded.pages[4].paper=paper;
  save(expanded,assert.fail);
  const loaded=read();
  assert.equal(loaded.page,4);
  assert.deepEqual(loaded.pages[4],{pieces:starters,paper},'earned inventory is shared across pages');
}
vault.set(key,'{"version":99}');
assert.equal(read().writable,false);
save(read(),assert.fail);
assert.equal(vault.get(key),'{"version":99}');
delete globalThis.localStorage;
let warned=false;
const temporary=read(()=>{warned=true;});
assert.ok(warned && !temporary.writable);
const apple=new Pull(0);
peel(apple);
award(temporary,apple);
save(temporary,assert.fail);
assert.equal(temporary.counts[0],1);
console.log('PASS: all six peels, regripping, residue, tears, assistance, foil, book and storage fallback.');
