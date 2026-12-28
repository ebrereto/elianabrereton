// Importing this list never loads a playable game's engine or sprite atlas.
export const games = [
  {
    id: 'fish',
    name: 'fish',
    description: '24 things to catch. some of them are fish.',
    cover: './assets/arcade/bay.webp',
    preview: './assets/arcade/bay.webp',
    title: './assets/arcade/fish.svg',
    illustration: 'Billy, a grumpy sailor cat, fishing off a dock on Georgian Bay.',
    available: true,
    views: ['play', 'aquarium', 'tackle'],
    launch: async options => (await import('../fishing/app.js')).start(options),
    progress: async () => {
      const { SAVE_KEY, SAVE_VERSION, normalizeSave } = await import('../fishing/save.js');
      const { catches, discoveries } = await import('../fishing/catches.js');
      const raw = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (!raw || raw.version > SAVE_VERSION) return '';
      const found = discoveries(normalizeSave(raw));
      return found ? found + ' / ' + catches.length + ' discovered' : '';
    },
    decorate(art, full) {
      const blink = document.createElement('span');
      blink.className = 'blink';
      art.append(blink);
      if (full) {
        const gull = document.createElement('span');
        gull.className = 'gull';
        art.append(gull);
      }
      [[5,69],[12,60],[24,57],[36,62],[33,91],[18,84],[52,88],[8,91],[45,77]].forEach(([x,y], i) => {
        const spark = document.createElement('span');
        spark.className = 'glint';
        spark.style.cssText = '--x:'+x+'%;--y:'+y+'%;--delay:'+(-i*.64)+'s';
        art.append(spark);
      });
      const ring = document.createElement('span');
      ring.className = 'ripple';
      art.append(ring);
    }
  },
  {
    id: 'peel',
    name: 'peel',
    description: 'please remove before use.',
    cover: './assets/peel/cover.webp',
    embeddedTitle: true,
    illustration: 'A glossy green apple with a curling yellow sticker of a worm in red boots.',
    available: true,
    views: ['play', 'book', 'levels'],
    launch: async options => (await import('../peel/app.js')).start(options),
    progress: async () => {
      const { read, jobs } = await import('../peel/game.js');
      const n = read().counts.filter(Boolean).length;
      return n ? n + ' / ' + jobs.length + ' stickers' : '';
    },
    decorate(art) {
      art.classList.add('peel-cover');
    }
  }
];

export function readRoute(hash, catalogue = games) {
  const [id, view] = hash.slice(1).split('/');
  const game = catalogue.find(g => g.available && g.id === id);
  if (!game) return { mode: 'menu' };
  return game.views.includes(view) ? { mode: 'game', game, view } : { mode: 'preview', game };
}

export function neighbour(index, key, columns, count) {
  const delta = { ArrowRight:1, ArrowLeft:-1, ArrowDown:columns, ArrowUp:-columns }[key];
  return delta ? ((index + delta) % count + count) % count : index;
}
