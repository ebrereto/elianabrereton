import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, access } from 'node:fs/promises';
import { games, readRoute, neighbour } from '../js/arcade/games.js';
import { drawBoot } from '../js/arcade/boot.js';
import { ConsoleSound, readVolume } from '../js/arcade/sound.js';

const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');
const page = await read('arcade.html');
const { imports } = JSON.parse(page.match(/<script type="importmap">(.+?)<\/script>/)[1]);
for (const path of ['./js/arcade/games.js','./js/peel/app.js','./js/peel/book.js','./js/peel/stage.js','./js/peel/game.js','./js/peel/decals.js'])
  assert.ok(imports[path], path);
for (const [path, url] of Object.entries(imports)) {
  const version = createHash('sha256').update(await read(path)).digest('hex').slice(0,12);
  assert.equal(url, path + '?v=' + version, 'Rebuild arcade.html after editing ' + path);
}
// Draw the gust and the ending on the same surface to catch stray wind trails.
const pixels = new Set();
const screen = {
  clearRect(x,y,w,h) {
    assert.deepEqual([x,y,w,h], [0,0,216,128]);
    pixels.clear();
  },
  fillRect(x,y,w,h) {
    assert.ok([x,y,w,h].every(Number.isInteger) && this.fillStyle);
    for (let dx = 0; dx < w; dx++) pixels.add(x + dx);
  }
};
drawBoot(screen, 1250);
assert.ok(Math.min(...pixels) < 50, 'gust enters from left');
drawBoot(screen, 2600);
assert.ok(pixels.size > 65 && Math.min(...pixels) > 55 && Math.max(...pixels) < 161,
  'settled logo has clear margins on both sides');
const settled = [...pixels];
drawBoot(screen, 3400);
assert.deepEqual([...pixels], settled, 'no wrapping gust');
assert.equal(new Set(games.map(g => g.id)).size, games.length);
assert.equal(readRoute('').mode, 'menu');
assert.equal(readRoute('#unavailable').mode, 'menu');
assert.equal(readRoute('#fish').mode, 'preview');
assert.equal(readRoute('#fish/nope').mode, 'preview');
assert.equal(readRoute('#fish/play').mode, 'game');
assert.equal(readRoute('#fish/aquarium').view, 'aquarium');
assert.equal(readRoute('#fish/tackle').view, 'tackle');
assert.equal(readRoute('#peel').mode, 'preview');
assert.equal(readRoute('#peel').game.views[0], 'levels');
assert.match(page, /class="p-logo" data-p="levels"/);
assert.doesNotMatch(page, /pick an object|skip rub|all jobs/i);
assert.match(page,/id="p-papers"/);
assert.match(page,/id="p-starter"[^>]+aria-controls="p-stock"/);
assert.match(page,/id="p-earned"[^>]+aria-controls="p-stock"/);
assert.equal(readRoute('#peel/play').mode, 'game');
assert.equal(readRoute('#peel/book').view, 'book');
assert.equal(readRoute('#peel/levels').view, 'levels');
assert.equal(readRoute('#peel/aquarium').mode, 'preview');
assert.equal(readRoute('#other', [{id:'other', available:false}]).mode, 'menu');
for (const game of games.filter(g => g.available)) {
  assert.match(game.id, /^[a-z][a-z0-9-]*$/);
  assert.ok(page.includes('id="' + game.id + '" class="game-panel"'));
  assert.ok(game.views.length && game.name && game.description && typeof game.launch === 'function');
  for (const key of ['cover', ...(!game.embeddedTitle ? ['title'] : []), ...(game.preview ? ['preview'] : [])])
    await access(new URL(game[key], root));
}
assert.equal(neighbour(0,'ArrowLeft',3,5),4);
assert.equal(neighbour(0,'ArrowDown',3,5),3);
assert.equal(neighbour(2,'ArrowRight',3,3),0);
assert.equal(neighbour(0,'ArrowDown',1,1),0);
assert.match(page, /class="maker" role="img" aria-label="Westwind"/);
assert.doesNotMatch(page, /id="(maker|plate|close-plate)"|About this Westwind television/);
for (const item of ['home','quieter','louder','power','play','menu-return','speaker','dock','collection-grid','tackle-view'])
  assert.ok(page.includes('id="' + item + '"'), item);
for (const slug of ['index','work','research','about','MRPfigures','arcade']) {
  const doc = await read(slug + '.html');
  assert.match(doc, /href=".\/arcade.html"[^>]*>Arcade</);
  assert.doesNotMatch(doc, /href=".\/(blog|fishing).html"/);
}
assert.match(await read('fishing.html'), /url=.\/arcade.html#fish/);
assert.match(await read('blog.html'), /noindex/);
for (const file of ['css/arcade.css','css/arcade-fish.css','css/fishing.css','css/peel.css']) {
  const css = await read(file);
  for (const [,path] of css.matchAll(/url\(['"]?([^'")]+)['"]?\)/g)) await access(new URL(path, new URL(file,root)));
}
// The title screen is read-only even when presented with a legacy save.
const saved = new Map();
globalThis.localStorage = {
  getItem:k => saved.get(k) ?? null,
  setItem:(k,v) => saved.set(k,v)
};
globalThis.fetch = async url => ({ok:true, json:async () => JSON.parse(await readFile(url,'utf8'))});
const fish = readRoute('#fish').game;
assert.equal(fish.description, '24 things to catch. some of them are fish.');
assert.equal(await fish.progress(), '');
assert.equal(readVolume(),0);
const key = 'eliana.fishing.v1';
const legacy = JSON.stringify({version:1, muted:false, collection:{'left-sandal':{count:3}, unknown:{count:2}}});
saved.set(key,legacy);
assert.equal(await fish.progress(), '1 / 24 discovered');
assert.equal(readVolume(),5);
const sound = new ConsoleSound();
sound.set(30);
assert.equal(readVolume(),10);
sound.set(-1);
assert.equal(readVolume(),0);
assert.equal(saved.get(key),legacy);
const future = '{"version":300,"collection":{"left-sandal":{"count":4}}}';
saved.set(key,future);
assert.equal(await fish.progress(),'');
assert.equal(saved.get(key),future);
console.log('PASS: startup, arcade routes, registry, navigation, media, keyboard movement, volume and read-only save preview.');
