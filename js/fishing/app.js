import { catches, rods, living, spriteURL, discoveries, catchSize } from './catches.js';
import { everydayIds, dailyStock, itemById, owned, buy, toggleDecor, coinReward, billyLines } from './shop.js';
import { createStore, freshSave } from './save.js';
import { FishingGame } from './game.js';
import { FishingAudio } from './audio.js';
import { Renderer, loadArt } from './renderer.js';
import { bindInput } from './input.js';
import { renderCollection, showDetails } from './aquarium.js';

const number = value => value.toLocaleString();

// One instance per visit. The cabinet owns navigation, power and master volume.
export async function start({ root, level, setLevel, toggleSound, navigate }) {
  const $ = selector => root.querySelector(selector);
  let active = false, raf = 0, last = 0, meterValue = -1;
  // Top-layer dialogs are positioned relative to the viewport, including
  // when the visitor has scrolled the page or rotated a phone.
  const centreDialogs = () => {
    const box = root.getBoundingClientRect();
    root.style.setProperty('--dialog-x', box.left + box.width / 2 + 'px');
    const header = document.querySelector('.site-header');
    const headerEdge = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
    const top = Math.max(box.top, headerEdge);
    const bottom = Math.min(box.bottom, window.innerHeight);
    const height = Math.max(180, bottom - top);
    root.style.setProperty('--dialog-y', Math.max(105, Math.min(innerHeight - 105, (top + bottom) / 2)) + 'px');
    root.style.setProperty('--dialog-w', box.width - 38 + 'px');
    root.style.setProperty('--dialog-h', height - 36 + 'px');
  };
  new ResizeObserver(centreDialogs).observe(root);
  window.addEventListener('scroll', () => { if (active) centreDialogs(); }, {passive:true});
  window.addEventListener('resize', () => { if (active) centreDialogs(); });
  const content = $('#game-content');
  let storage;
  try { storage = window.localStorage; } catch { storage = { getItem() { throw Error(); }, setItem() { throw Error(); }, removeItem() { throw Error(); } }; }
  const store = createStore(storage, message => { $('#save-warning').textContent = message; $('#save-warning').hidden = false; });
  let save = store.load(), score = 0, view = 'fish', manualPaused = false, filter = 'all', time = 0, billyLine = -1, billyReactionTimer = null, billyPetted = false;
  let confirmAction = null, focusBeforeDialog = null;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const audio = new FishingAudio();
  save.muted = !level();
  audio.setVolume(level());
  const renderer = new Renderer($('#dock'), $('#aquarium'), await loadArt());
  const persist = () => store.save(save);
  const game = new FishingGame(() => save, onState);
  const labels = {
    idle: ['a little quiet. cast whenever you’re ready.', 'cast line'],
    casting: ['out it goes…', 'casting…'],
    waiting: ['watch the bobber. the water is thinking about it.', 'waiting…'],
    bite: ['a bite! hook it now.', 'hook!'],
    timing: ['there’s something lively on the line…', 'pull!'],
    reeling: ['up it comes…', 'reeling…'],
    caught: ['a little something from the sea.', 'cast again'],
    escaped: ['off it goes. there’s always another fish.', 'cast again']
  };
  function stats() {
    $('#session-score').textContent = number(score); $('#best-score').textContent = number(save.highScore);
    $('#coin-total').textContent = number(save.coins); $('#shop-coins').textContent = number(save.coins);
    $('#collection-count').textContent = `${discoveries(save)}/${catches.length}`;
    $('#equipped').textContent = rods.find(rod=>rod.id===save.rod).name;
    $('#sound').textContent = save.muted ? 'sound: off' : 'sound: on'; $('#sound').setAttribute('aria-pressed', String(!save.muted));
  }
  function fightUI() {
    const timing = $('#timing'), phase = game.phase;
    timing.dataset.behavior = game.behavior || 'steady';
    timing.dataset.result = '';
    // Restart the tiny feedback animation when two consecutive pulls match.
    void timing.offsetWidth;
    timing.dataset.result = game.lastResult || '';
    $('#target-zone').style.left = `${game.target*100}%`;
    $('#target-zone').style.width = `${game.width*100}%`;
    $('#line-pips').textContent = ['●','●','●'].map((pip,index)=>index<game.lineStrength?pip:'○').join(' ');
    $('#line-pips').classList.toggle('low',game.lineStrength===1);
    $('.line-strength').setAttribute('aria-label',`line strength ${game.lineStrength} out of 3`);
    const beat = (selector,state) => $(selector).dataset.state = state;
    beat('#beat-hook','done');
    beat('#beat-fight',phase==='fight'?'active':'done');
    beat('#beat-land',phase==='land'?'active':'upcoming');
    $('#beat-fight').textContent = game.fightTotal ? `fight ${Math.min(game.fightRound,game.fightTotal)}/${game.fightTotal}` : 'clean pull';
    if (phase === 'land') {
      $('#timing-instruction').textContent = game.behavior==='treasure'?'one precise pull for the treasure':'one last pull. bring it home';
      $('#action').textContent = game.behavior==='treasure'?'perfect pull!':'land it!';
    } else {
      $('#timing-instruction').textContent = game.behavior==='heavy'?'steady hands, this one is heavy':game.behavior==='fast'?'quick now, it keeps darting':game.behavior==='magic'?'the target has a mind of its own':'stop inside the striped zone';
      $('#action').textContent = 'pull!';
    }
    $('#meter').setAttribute('aria-description',`target from ${Math.round(game.target*100)} to ${Math.round((game.target+game.width)*100)} percent. ${phase==='land'?'make the final pull':'press space or pull inside the zone'}.`);
  }
  function onState(state) {
    $('#game-frame').dataset.state = state;
    $('#game-status').textContent = labels[state][0];
    $('#action').textContent = labels[state][1];
    $('#action').disabled = ['casting','waiting','reeling'].includes(state) || game.paused;
    $('#timing').hidden = state !== 'timing';
    $('#reveal').hidden = state !== 'caught';
    $('#catch-value').textContent = '';
    if (state === 'casting') { audio.play('cast'); $('#unlock-message').hidden = true; }
    if (state === 'waiting') audio.play('splash');
    if (state === 'bite') audio.play('bite');
    if (state === 'timing') {
      audio.play(game.lastResult==='perfect'?'perfect':game.lastResult==='miss'?'strain':game.lastResult==='hit'?'pull':'hook');
      fightUI();
      $('#game-status').textContent = game.phase==='land'?'one last pull. bring it home.':`keep the line steady. pull ${game.fightRound} of ${game.fightTotal}.`;
    }
    if (state === 'reeling') audio.play(game.success?'land':'strain');
    if (state === 'caught') {
      const item = game.item, first = !save.collection[item.id], size = catchSize(item);
      const old = save.collection[item.id];
      const perfectCatch = game.perfects >= game.fightTotal + 1;
      const sizeRecord = !first && size !== null && (old?.largest == null || old?.smallest == null || size > old.largest || size < old.smallest);
      save.collection[item.id] = {
        count: (old?.count || 0)+1,
        largest: size === null ? null : Math.max(old?.largest ?? size, size),
        smallest: size === null ? null : Math.min(old?.smallest ?? size, size),
        perfectCatches: (old?.perfectCatches || 0) + (perfectCatch ? 1 : 0),
        lastCatch: { isNew:first, sizeRecord, perfect:perfectCatch },
        firstCaught: old?.firstCaught || new Date().toISOString()
      };
      const bonus = first ? 10 : 0, perfectBonus = game.perfects * 2, totalValue = item.value + bonus + perfectBonus;
      score += totalValue;save.highScore = Math.max(save.highScore, score);
      const rare = ['rare','secret'].includes(item.rarity);
      save.dryStreak = rare ? 0 : save.dryStreak+1;
      const shells=coinReward(item,{first,sizeRecord,perfect:perfectCatch});save.coins+=shells;
      if (discoveries(save) === 8 && first) { $('#unlock-message').textContent = 'a special shell is now waiting somewhere in the water.';$('#unlock-message').hidden=false; }
      $('#reveal-sprite').src = spriteURL(item.id);$('#reveal-sprite').alt = item.name;
      $('#reveal-name').textContent = item.name;$('#reveal-description').textContent = item.description;
      $('#reveal-tag').textContent = [first?'✦ new discovery!':null,sizeRecord?'↕ size record!':null,perfectCatch?'♥ perfect catch!':null,item.rarity].filter(Boolean).join(' · ');
      $('#reveal-stats').textContent = `${size ? `${size.toFixed(1)} cm · `:''}+${totalValue} points · +${shells} shell coins${first?' · discovery bonus':''}${perfectCatch?' · perfect bonus':''}`;
      $('#reveal').classList.toggle('rare',rare);
      $('#game-status').textContent = `${first?'a new little friend!':'a lovely little catch.'} ${item.name}.`;
      if(!living(item)) $('#game-status').textContent=`${first?'a new discovery!':'something for the shelf.'} ${item.name}.`;
      $('#catch-value').textContent=`+${totalValue} pts · +${shells} ◉`;
      audio.play(rare||first?'rare':'caught');persist();stats();
    }
    if (state==='escaped') {
      save.dryStreak++;persist();audio.play('escaped');
      $('#game-status').textContent=game.reason==='bite'?'it nibbled and wandered off. another cast?':game.reason==='line'?'the line went slack. a cheeky little escape.':'almost. it slipped free at the dock.';
    }
  }
  const dialogOpen = () => root.querySelector('dialog[open]');
  function syncPause() {
    game.paused = !active || manualPaused || document.hidden || view !== 'fish' || Boolean(dialogOpen());
    $('#pause-overlay').hidden = !manualPaused;
    $('#pause').textContent = manualPaused ? 'resume' : 'pause';
    $('#pause').setAttribute('aria-pressed', String(manualPaused));
    $('#pause').hidden = view !== 'fish';
    $('#action').disabled = game.paused || ['casting','waiting','reeling'].includes(game.state);
    if (game.paused) audio.suspend();
    cancelAnimationFrame(raf);
    if (active && !document.hidden && view !== 'tackle' && !dialogOpen()) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }
  function pause() {
    manualPaused = !manualPaused;
    syncPause();
    if (!manualPaused) audio.unlock();
    (manualPaused ? $('#resume') : $('#dock')).focus({preventScroll:true});
  }
  function action() { audio.unlock(); game.action(); if (reduced.matches) redraw(); }
  bindInput({ canvas:$('#dock'), button:$('#action'), action, pause,
    isActive:() => active && view === 'fish' && !dialogOpen() });
  document.addEventListener('keydown', event => {
    if (!active || view === 'fish' || dialogOpen() || event.defaultPrevented || event.target.closest('header,footer,.fascia')) return;
    if (event.key === 'Escape') navigate('play');
  });
  let nextPet = 0;
  function pet(x, y) {
    const item = renderer.petAquarium(x, y, time);
    if (!item) return;
    if (reduced.matches) redraw();
    audio.unlock().then(() => audio.play('pet'));
    $('#aquarium-status').textContent = item.name + ' loved that. tiny heart!';
  }
  const tank = $('#aquarium');
  tank.addEventListener('click', event => {
    const bounds = tank.getBoundingClientRect();
    if (event.detail === 0) {
      const friends = renderer.tankFish;
      if (!friends?.length) return;
      const friend = friends[nextPet++ % friends.length];
      pet(friend.x + 16, friend.y + 16);
    } else {
      pet((event.clientX - bounds.left) * tank.width / bounds.width,
          (event.clientY - bounds.top) * tank.height / bounds.height);
    }
  });
  tank.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      tank.click();
    }
  });
  $('#jump-collection').onclick = () => {
    content.scrollTo({ top:$('.collection-top').getBoundingClientRect().top -
      content.getBoundingClientRect().top + content.scrollTop - 10,
      behavior:reduced.matches ? 'instant' : 'smooth' });
  };
  $('#pet-billy').addEventListener('click',()=>{
    audio.unlock().then(()=>audio.play('meow'));
    const reaction=$('#billy-reaction'), alreadyPetted=billyPetted;
    billyPetted=true;
    reaction.textContent=alreadyPetted?'♥':'!';reaction.classList.toggle('is-heart',alreadyPetted);
    $('#billy-says').textContent=alreadyPetted?'fine. you may pet the captain. just this once.':'hey! paws off the merchandise. and the shopkeeper.';
    clearTimeout(billyReactionTimer);reaction.classList.remove('is-visible');void reaction.offsetWidth;reaction.classList.add('is-visible');
    $('#billy-status').textContent=alreadyPetted?'billy accepts the pet with a tiny heart.':'billy gives you a surprised little meow.';
    billyReactionTimer=setTimeout(()=>reaction.classList.remove('is-visible'),2000);
  });
  $('#pause').addEventListener('click', pause);
  $('#resume').addEventListener('click', pause);
  document.addEventListener('visibilitychange', () => {
    if (!active) return;
    if (document.hidden && view === 'fish') manualPaused = true;
    syncPause();
  });
  $('#sound').addEventListener('click', toggleSound);
  $('#dismiss-tutorial').onclick = () => $('#tutorial').close();
  $('#done').onclick = () => $('#settings').close();
  function openPanel(id, trigger) {
    focusBeforeDialog = trigger;
    $(id).showModal();
    syncPause();
  }
  $('#help').onclick = () => openPanel('#tutorial', $('#help'));
  $('#options').onclick = () => openPanel('#settings', $('#options'));
  for (const button of root.querySelectorAll('[data-view]')) {
    button.onclick = () => navigate(button.dataset.view === 'fish' ? 'play' : button.dataset.view);
  }
  function selectView(next) {
    const enteringShop = next === 'tackle' && view !== 'tackle';
    const changed = view !== next;
    view = next;
    root.dataset.viewing = view;
    for (const button of root.querySelectorAll('[data-view]'))
      button.setAttribute('aria-pressed', String(button.dataset.view === view));
    for (const name of ['fish','aquarium','tackle']) $('#' + name + '-view').hidden = name !== view;
    if (changed) content.scrollTop = 0;
    if (view === 'aquarium') renderCollection(save, filter, openDetail);
    if (view === 'tackle') {
      if (enteringShop) {
        billyLine = (billyLine + 1) % billyLines.length;
        $('#billy-says').textContent = billyLines[billyLine];
      }
      renderTackle();
    }
    syncPause();
    if (view === 'fish' && !manualPaused) audio.unlock();
    const target = view !== 'fish' ? $('[data-view="' + view + '"]') : manualPaused ? $('#resume') : $('#dock');
    target.focus({preventScroll:true});
  }
  root.querySelectorAll('[data-filter]').forEach(button=>button.addEventListener('click',()=>{
    filter=button.dataset.filter;root.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));renderCollection(save,filter,openDetail);
  }));
  function openDetail(item) { focusBeforeDialog=document.activeElement;showDetails(item,save);syncPause(); }
  $('#close-detail').addEventListener('click',()=>$('#detail-dialog').close());
  function confirm(title,copy,label,callback) {
    $('#settings').close();
    focusBeforeDialog=$('#options');confirmAction=callback;$('#confirm-title').textContent=title;$('#confirm-copy').textContent=copy;$('#accept-confirm').textContent=label;$('#confirm-dialog').showModal();$('#cancel-confirm').focus();syncPause();
  }
  for (const dialog of root.querySelectorAll('dialog')) dialog.addEventListener('close', () => {
    syncPause();
    if (active && !dialogOpen()) {
      focusBeforeDialog?.focus({preventScroll:true});
      if (!game.paused) audio.unlock();
    }
  });
  $('#cancel-confirm').addEventListener('click',()=>$('#confirm-dialog').close());
  $('#accept-confirm').addEventListener('click',()=>{confirmAction?.();confirmAction=null;$('#confirm-dialog').close();});
  $('#new-session').addEventListener('click',()=>confirm('a fresh little session?','your session score returns to zero. your best score, aquarium, and tackle all stay.','new session',()=>{score=0;game.reset();stats();}));
  $('#reset').addEventListener('click',()=>confirm('reset all progress?','this clears your aquarium, collection, tackle unlocks, best score, and settings in this browser. it cannot be undone.','reset everything',()=>{
    if(!store.reset())return;
    save=freshSave();score=0;setLevel(0, false);manualPaused=false;game.reset();stats();renderCollection(save,filter,openDetail);renderTackle();
    $('#unlock-message').hidden=true;$('#save-warning').hidden=true;
  }));
  function renderTackle() {
    const shelf = (target, items) => {
      target.replaceChildren();
      if (!items.length) {
        const empty = document.createElement('p');
        empty.className = 'shop-empty';
        empty.textContent = 'a little room for your next find. your purchases will appear here.';
        target.append(empty);
      }
      for (const thing of items) {
        const have = owned(save, thing.id);
        const selected = thing.type === 'decor' ? save.placedDecor.includes(thing.id) : save[thing.type] === thing.id;
        const card = document.createElement('article');
        card.className = `shop-card ${have ? 'owned' : ''}`;
        const icon = document.createElement('span');
        icon.className = 'shop-item-icon';
        icon.setAttribute('aria-hidden', 'true');
        const sprite = document.createElement('img');
        sprite.src = thing.sprite;
        sprite.alt = '';
        sprite.width = 80;
        sprite.height = 80;
        sprite.loading = 'lazy';
        sprite.decoding = 'async';
        icon.append(sprite);

        const copy = document.createElement('div');
        copy.className = 'shop-item-copy';
        const type = document.createElement('span');
        type.className = 'shop-item-type';
        type.textContent = thing.typeLabel;
        const heading = document.createElement('h4');
        heading.id = `${target.id}-${thing.id}-name`;
        heading.textContent = thing.name;
        card.setAttribute('aria-labelledby', heading.id);
        const description = document.createElement('p');
        description.textContent = thing.description;
        const effect = document.createElement('span');
        effect.className = 'shop-item-effect';
        effect.textContent = thing.effectLabel;
        const price = document.createElement('small');
        price.className = 'shop-item-price';
        price.textContent = have ? 'in your collection' : `${thing.price} shells`;
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.item = thing.id;
        if (!have) {
          const affordable = save.coins >= thing.price;
          button.textContent = affordable ? `buy for ${thing.price} shells` : `need ${thing.price - save.coins} more shells`;
          button.disabled = !affordable;
          button.setAttribute('aria-label', `buy ${thing.name} for ${thing.price} shell coins`);
        } else {
          button.textContent = thing.type === 'decor' ? (selected ? 'put away' : 'display it') : (selected ? 'equipped' : 'equip');
          button.setAttribute('aria-label', `${button.textContent}: ${thing.name}`);
          button.setAttribute('aria-pressed', String(selected));
        }
        button.addEventListener('click', () => {
          if (!have) {
            if (!buy(save, thing.id)) return;
            audio.unlock().then(() => audio.play('coin'));
          } else if (thing.type === 'decor') toggleDecor(save, thing.id);
          else {
            save[thing.type] = thing.id;
            audio.unlock().then(() => audio.play('equip'));
          }
          persist();
          stats();
          renderTackle();
          target.querySelector(`[data-item="${thing.id}"]`)?.focus();
        });
        copy.append(type, heading, description, effect, price);
        card.append(icon, copy, button);
        target.append(card);
      }
    };
    shelf($('#everyday-stock'), everydayIds.map(id => itemById[id]));
    shelf($('#daily-stock'), dailyStock());
    shelf($('#owned-stock'), save.owned.map(id => itemById[id]).filter(item => item && item.price > 0));
  }
  stats();onState('idle');syncPause();

  function frame(now) {
    const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
    if (!active || document.hidden || dialogOpen()) return;
    if (!manualPaused || view !== 'fish') time += dt;
    game.update(dt);
    if(view==='fish') {
      renderer.dock(game,save,time,reduced.matches);
      if(game.state==='timing') {
        $('#target-zone').style.left=`${game.target*100}%`;
        $('#target-zone').style.width=`${game.width*100}%`;
        $('#marker').style.left=`${game.marker*100}%`;
        const inside=game.marker>=game.target&&game.marker<=game.target+game.width;
        const perfect=inside&&game.marker>=game.target+game.width*.34&&game.marker<=game.target+game.width*.66;
        $('#timing-cue').textContent=perfect?'perfect pull!':inside?'pull now!':'keep going';
        const value=Math.round(game.marker*100);
        if(value!==meterValue) {meterValue=value;$('#meter').setAttribute('aria-valuenow',String(value));$('#meter').setAttribute('aria-valuetext',`${value} percent, ${perfect?'perfect pull':inside?'inside target':'outside target'}`);}
      }
    } else if(view==='aquarium') renderer.tank(save,time,reduced.matches);
    if (view === 'fish' && (manualPaused || (reduced.matches && ['idle','escaped','caught'].includes(game.state)))) return;
    if (view === 'aquarium' && reduced.matches && !renderer.pet) return;
    raf = requestAnimationFrame(frame);
  }
  reduced.addEventListener('change', syncPause);
  // Restart a dormant reduced-motion dock when a cast begins.
  function redraw() {
    if (!active || document.hidden) return;
    cancelAnimationFrame(raf);
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  return {
    activate(route) {
      active = true;
      centreDialogs();
      for (const dialog of root.querySelectorAll('dialog[open]')) dialog.close();
      selectView(route === 'play' ? 'fish' : route);
    },
    pause() {
      active = false;
      if (!['idle', 'escaped', 'caught'].includes(game.state)) manualPaused = true;
      for (const dialog of root.querySelectorAll('dialog[open]')) dialog.close();
      clearTimeout(billyReactionTimer);
      $('#billy-reaction').classList.remove('is-visible');
      syncPause();
    },
    setVolume(n) {
      audio.setVolume(n);
      if (save.muted === !n) return;
      save.muted = !n;
      stats();
      persist();
    }
  };
}
