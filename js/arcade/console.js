import { games, readRoute, neighbour } from './games.js?v=20261228-peel';
import { startBoot } from './boot.js';
import { ConsoleSound } from './sound.js';

const $ = selector => document.querySelector(selector);
const tv = $('#westwind');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const sound = new ConsoleSound();
const catalogue = games.filter(game => game.available);
const tiles = new Map(), engines = new Map();
const panels = { boot:$('#boot'), menu:$('#library'), preview:$('#preview'), game:$('#player') };
let active, current, sequence = 0, stopBoot, idleTimer, clockTimer, volumeTimer;
let selected = catalogue[0], animation;
const focus = element => element?.focus({preventScroll:true});
const powered = () => tv.dataset.mode !== 'off';
const inMenu = () => powered() && tv.dataset.mode === 'menu' && $('#plate').hidden;
const routeURL = hash => location.pathname + location.search + hash;
const entry = () => ({ westwind:true });
// Local file origins can reject history writes even for a fragment.
// Native fragment navigation preserves Back and Forward there.
let useHash = location.protocol === 'file:', lastDisplayedHash = location.hash;
function setRoute(hash, replace = false) {
  if (!useHash) {
    try {
      history[replace ? 'replaceState' : 'pushState'](entry(), '', routeURL(hash));
      return;
    } catch { useHash = true; }
  }
  if (replace) location.replace(hash || '#');
  else location.hash = hash;
  lastDisplayedHash = location.hash;
}

function artwork(game, full) {
  const frame = document.createElement('span');
  frame.className = 'cover';
  const bg = new Image(), title = new Image();
  bg.className = 'painting';
  bg.alt = full ? game.illustration || '' : '';
  bg.src = full && game.preview ? game.preview : game.cover;
  frame.append(bg);
  if (!game.embeddedTitle) {
    title.alt = '';
    title.className = 'lettering';
    title.src = game.title;
    frame.append(title);
  }
  game.decorate?.(frame, full);
  return frame;
}

const grid = $('#games');
grid.classList.toggle('multiple', catalogue.length > 1);
grid.classList.toggle('pair', catalogue.length === 2);
for (const game of catalogue) {
  const tile = document.createElement('button');
  tile.type = 'button';
  tile.className = 'tile';
  tile.setAttribute('aria-label', game.name);
  const arrow = document.createElement('span');
  arrow.className = 'play-mark';
  tile.append(artwork(game, false), arrow);
  tile.addEventListener('focus', () => { selected = game; });
  tile.addEventListener('click', () => {
    sound.play(game.effects?.select || 'open');
    go('#' + game.id);
  });
  tiles.set(game, tile);
  grid.append(tile);
}
for (let i=0; i<25; i++) $('.grille').append(document.createElement('i'));

const compactDate = matchMedia('(max-width: 420px)');
compactDate.addEventListener('change', clock);
function clock() {
  clearTimeout(clockTimer);
  if (!inMenu() || document.hidden) return;
  const now = new Date();
  $('#clock').textContent = now.toLocaleTimeString('en-US', { hour:'numeric', minute:'2-digit' });
  const length = compactDate.matches ? 'short' : 'long';
  $('#calendar').textContent = now.toLocaleDateString('en-CA', { weekday:length, month:length, day:'numeric' });
  clockTimer = setTimeout(clock, 60000 - now.getTime() % 60000);
}
function wake() {
  clearTimeout(idleTimer);
  $('#library').classList.remove('idle');
  if (inMenu() && !reduced.matches && !document.hidden)
    idleTimer = setTimeout(() => $('#library').classList.add('idle'), 85000);
}
function changeLevel(n, show = true) {
  sound.set(n);
  $('#speaker').setAttribute('aria-pressed', String(sound.level > 0));
  for (const promise of engines.values()) promise.then(engine => engine.setVolume?.(sound.level), () => {});
  if (!show || !powered()) return;
  const display = $('#volume');
  display.textContent = sound.level ? 'volume ' + sound.level : 'muted';
  display.style.setProperty('--level', sound.level * 10 + '%');
  display.hidden = false;
  clearTimeout(volumeTimer);
  volumeTimer = setTimeout(() => display.hidden = true, 1350);
  sound.play('level');
}
const toggleSound = () => changeLevel(sound.level ? 0 : sound.previous);
$('#speaker').onclick = toggleSound;
$('#quieter').onclick = () => changeLevel(sound.level - 1);
$('#louder').onclick = () => changeLevel(sound.level + 1);
changeLevel(sound.level, false);

function enter(mode) {
  stopBoot?.();
  stopBoot = undefined;
  animation?.cancel();
  panels.menu.inert = panels.preview.inert = false;
  panels.menu.style.removeProperty('animation');
  sequence++;
  const on = mode !== 'off';
  tv.dataset.mode = mode;
  $('#picture').inert = !on || !$('#plate').hidden;
  $('#power').setAttribute('aria-pressed', String(on));
  for (const id of ['home','quieter','louder']) $('#' + id).disabled = !on;
  if (mode !== 'game' && active) {
    active.pause();
    active = null;
  }
  // Retain the last picture behind the collapsing power-off line.
  if (on) for (const [name,panel] of Object.entries(panels)) panel.hidden = name !== mode;
  if (!on) {
    const version = sequence;
    setTimeout(() => {
      if (sequence === version) for (const panel of Object.values(panels)) panel.hidden = true;
    }, reduced.matches ? 0 : 450);
  }
  $('#loading').hidden = $('#volume').hidden = true;
  clock();
  wake();
}

async function launch(game, view, serial) {
  const panel = document.getElementById(game.id);
  for (const el of document.querySelectorAll('.game-panel')) el.hidden = el !== panel;
  const message = $('#loading');
  message.textContent = 'loading ' + game.name + '…';
  message.hidden = !panels.preview.hidden;
  if (message.hidden) setTimeout(() => {
    if (serial === sequence && panel.inert) message.hidden = false;
  }, 600);
  panel.inert = true;
  try {
    if (!engines.has(game)) engines.set(game, game.launch({
      root:panel,
      level:() => sound.level,
      setLevel:changeLevel,
      toggleSound,
      navigate:next => go('#' + game.id + '/' + next)
    }));
    const engine = await engines.get(game);
    if (serial !== sequence) return;
    active = engine;
    engine.setVolume?.(sound.level);
    message.hidden = true;
    panel.inert = false;
    if ($('#plate').hidden) engine.activate(view);
    if (!panels.preview.hidden && !reduced.matches) {
      // Wait for a usable dock before fading out the artwork.
      const fade = panels.preview.animate([{opacity:1}, {opacity:0}], {duration:320, easing:'ease-out'});
      animation = fade;
      fade.onfinish = () => {
        if (serial === sequence) panels.preview.hidden = true;
      };
    } else panels.preview.hidden = true;
  } catch (error) {
    console.error(error);
    engines.delete(game);
    if (serial === sequence) {
      message.hidden = false;
      message.textContent = 'couldn’t load ' + game.name + '. press home to try again.';
      focus($('#home'));
    }
  }
}

function display(requestFocus = true) {
  lastDisplayedHash = location.hash;
  const route = readRoute(location.hash);
  const from = tv.dataset.mode;
  const { game } = route;
  const tile = tiles.get(game);
  const origin = from === 'menu' && tile?.querySelector('.cover').getBoundingClientRect();
  if (current && current !== game && active) {
    active.pause();
    active = null;
  }
  current = game;
  if (game) selected = game;
  enter(route.mode);
  const serial = sequence;
  if (route.mode === 'menu') {
    if (requestFocus) focus(tiles.get(selected));
    return;
  }
  if (route.mode === 'game') {
    if (from === 'preview' && !reduced.matches) {
      panels.preview.hidden = false;
      panels.preview.inert = true;
    }
    launch(game, route.view, serial);
    return;
  }
  $('#sleeve').replaceChildren(artwork(game, true));
  panels.preview.dataset.game = game.id;
  $('#tagline').textContent = game.description;
  $('#game-title').textContent = game.name;
  $('#progress').hidden = true;
  if (game.progress) game.progress().then(text => {
    if (!text || serial !== sequence) return;
    $('#progress').textContent = text;
    $('#progress').hidden = false;
  }).catch(() => {}); // Browsers without storage can still play.
  if (origin && !reduced.matches) {
    // Keep the lake behind the growing cover. Its buttons stay out of the tab order.
    panels.menu.hidden = false;
    panels.menu.inert = true;
    panels.menu.style.animation = 'none';
    const box = $('#preview').getBoundingClientRect();
    const x = origin.left + origin.width/2 - box.left - box.width/2;
    const y = origin.top + origin.height/2 - box.top - box.height/2;
    animation = $('#preview').animate([
      { transform:'translate('+x+'px,'+y+'px) scale('+origin.width/box.width+','+origin.height/box.height+')', borderRadius:'5%' },
      { transform:'none', borderRadius:'0' }
    ], { duration:430, easing:'cubic-bezier(.2,.78,.27,1)' });
    animation.onfinish = () => {
      if (serial === sequence) panels.menu.hidden = true;
    };
  }
  if (requestFocus) focus($('#play'));
}
function go(hash) {
  if (location.hash !== hash) setRoute(hash);
  display();
}
function boot() {
  enter('boot');
  const finish = () => display(document.activeElement === $('#boot') || document.activeElement === $('#power') ||
    (Boolean(location.hash) && document.activeElement === document.body));
  if (reduced.matches) return finish();
  if (navigator.userActivation?.isActive) sound.play('boot');
  stopBoot = startBoot($('#boot-art'), finish);
}
function skip() {
  sound.stop();
  display();
}
function plate(open) {
  $('#plate').hidden = !open;
  $('#maker').setAttribute('aria-expanded', String(open));
  $('#picture').inert = open || !powered();
  if (open) {
    if (tv.dataset.mode === 'boot') display(false);
    active?.pause();
    focus($('#close-plate'));
  } else {
    if (active) active.activate(readRoute(location.hash).view);
    focus($('#maker'));
  }
  clock();
  wake();
}
$('#maker').onclick = () => plate($('#plate').hidden);
$('#close-plate').onclick = () => plate(false);
function home() {
  if (!$('#plate').hidden) plate(false);
  sound.stop();
  sound.play('home');
  go('');
}
$('#home').onclick = home;
$('#menu-return').onclick = home;
$('#boot').onclick = skip;
$('#play').onclick = () => {
  sound.play(current.effects?.play || 'click');
  go('#' + current.id + '/' + current.views[0]);
};
$('#power').onclick = () => {
  if (!$('#plate').hidden) plate(false);
  sound.stop();
  if (!powered()) return boot();
  sound.play('click');
  enter('off');
  setRoute('', true);
  focus($('#power'));
};
function restoreRoute() {
  if (!$('#plate').hidden) plate(false);
  display();
}
window.addEventListener('popstate', () => { if (!useHash) restoreRoute(); });
window.addEventListener('hashchange', () => {
  if (useHash && location.hash !== lastDisplayedHash) restoreRoute();
});
document.addEventListener('visibilitychange', () => {
  document.body.classList.toggle('is-hidden', document.hidden);
  if (document.hidden) sound.stop();
  clock();
  wake();
});
reduced.addEventListener('change', () => {
  if (reduced.matches && tv.dataset.mode === 'boot') skip();
  wake();
});
document.addEventListener('pointermove', wake, { passive:true });
document.addEventListener('pointerdown', event => {
  if ($('#library').classList.contains('idle') && $('#library').contains(event.target)) {
    // First tap wakes the TV without launching the hidden selection.
    const cancel = e => e.stopPropagation();
    const library = $('#library');
    library.addEventListener('click', cancel, {capture:true, once:true});
    setTimeout(() => library.removeEventListener('click', cancel, true), 600);
  }
  wake();
}, true);
document.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return;
  const { key, target } = event;
  const idle = $('#library').classList.contains('idle');
  wake();
  if (target.closest('a, input, textarea, select, dialog, .site-header, .site-footer')) return;
  if (idle && key !== 'Tab') { event.preventDefault(); return; }
  if (!$('#plate').hidden) {
    if (key === 'Escape') { event.preventDefault(); plate(false); }
    return;
  }
  if (!powered()) return;
  if (tv.dataset.mode === 'boot' && !['Tab','Shift','Control','Meta','Alt'].includes(key) &&
      (!target.closest('.fascia') || !['Enter',' '].includes(key))) {
    event.preventDefault();
    skip();
    return;
  }
  if (key === 'Escape' && tv.dataset.mode === 'preview') {
    event.preventDefault();
    home();
    return;
  }
  if (!inMenu() || target.closest('#speaker')) return;
  if (key.startsWith('Arrow')) {
    event.preventDefault();
    const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
    const index = neighbour(catalogue.indexOf(selected), key, cols, catalogue.length);
    const tile = tiles.get(catalogue[index]);
    focus(tile);
    if (catalogue.length > 1) tile.scrollIntoView({block:'nearest'});
  } else if ((key === 'Enter' || key === ' ') && !target.closest('button')) {
    event.preventDefault();
    if (!event.repeat) tiles.get(selected)?.click();
  }
});

boot();
