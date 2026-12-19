const url = new URL('../../assets/fishing/catches.json', import.meta.url);
export const catches = await fetch(url).then(response => {
  if (!response.ok) throw new Error('The catch collection could not load. Please refresh.');
  return response.json();
});
export const byId = Object.fromEntries(catches.map(item => [item.id, item]));
export const spriteURL = id => new URL(`../../assets/fishing/${id}.svg?v=20261219-fish-refresh`, import.meta.url).href;
export const living = item => item.category === 'fish' || item.category === 'creature';

export const rods = [
  { id: 'driftwood', name: 'driftwood rod', description: 'salt-worn wood, a cork grip, and a little brass reel. still plenty of good casts in it.', effectLabel: 'your trusty starter rod', price: 0, width: 0, speed: 1 },
  { id: 'sea-glass', name: 'sea glass rod', description: 'seafoam enamel and a tumbled glass charm, finished with warm brass fittings.', effectLabel: 'wider target', price: 38, width: .07, speed: 1 },
  { id: 'ribbon', name: 'ribbon rod', description: 'rose enamel, a cream-wrapped grip, and a pink bow that has seen a few sea breezes.', effectLabel: 'slower marker', price: 72, width: 0, speed: .78 },
  { id: 'sunset', name: 'sunset rod', description: 'copper, coral, and little bands of gold. the last light of the day, bottled in a rod.', effectLabel: 'wider target · slower marker', price: 110, width: .045, speed: .86 },
  { id: 'moon-thread', name: 'moon-thread rod', description: 'a lavender shaft, silver line, and a tiny brass moon. made for unhurried evenings.', effectLabel: 'wider target · slowest marker', price: 165, width: .03, speed: .7 }
];
export const baits = [
  { id: 'crumbs', name: 'plain crumbs', description: 'a folded paper bag of toasted crumbs. billy calls it the house blend.', effectLabel: 'a little of everything', price: 0 },
  { id: 'seaweed', name: 'seaweed bites', description: 'a sea-green pouch of neatly snipped kelp. smells like low tide, in a good way.', effectLabel: 'more fish & creatures · less junk', price: 20 },
  { id: 'sparkle', name: 'sparkle crumbs', description: 'violet crumbs in a corked glass jar, with a few suspiciously bright flecks.', effectLabel: 'more creatures & treasure', price: 45 },
  { id: 'lucky-biscuit', name: 'lucky biscuit', description: 'paw-stamped golden biscuits in a little blue tin. billy has already taken his share.', effectLabel: 'better rare & secret odds', price: 70 }
];
export const bobbers = [
  { id:'classic', name:'classic bobber', description:'a rosy red float with a cream belly and a brass tip. a proper little classic.', effectLabel:'cosmetic', price:0 },
  { id:'cherry', name:'cherry bobber', description:'a glossy cherry pair with a tiny green leaf. the sweetest thing on your line.', effectLabel:'cosmetic', price:18 },
  { id:'mushroom', name:'mushroom bobber', description:'a coral cap dotted with cream, perched on a tiny golden stem. strictly for floating.', effectLabel:'cosmetic', price:24 },
  { id:'moon', name:'moon bobber', description:'a honey-gold crescent with a pearly edge. a pocket-sized moon for the water.', effectLabel:'cosmetic', price:36 }
];
export const decorations = [
  { id:'pink-tackle-box', name:'pink tackle box', description:'rose-painted metal, brass clasps, and a little fish sticker. wonderfully well travelled.', effectLabel:'for your dock', price:32, place:'dock' },
  { id:'dock-lantern', name:'dock lantern', description:'a sea-green frame around honey-coloured glass. a little harbour light of your own.', effectLabel:'for your dock', price:48, place:'dock' },
  { id:'pennants', name:'weathered pennants', description:'coral, seafoam, and golden flags on a salt-worn line. a tiny dockside celebration.', effectLabel:'for your dock', price:42, place:'dock' },
  { id:'potted-plant', name:'dockside fern', description:'a spray of blue-green fronds in a chipped terracotta pot. billy says it likes the view.', effectLabel:'for your dock', price:28, place:'dock' },
  { id:'bubble-lamp', name:'bubble lamp', description:'a glass column in a sea-green base, filled with pearly bubbles and soft violet light.', effectLabel:'for your aquarium', price:54, place:'aquarium' },
  { id:'shell-arch', name:'shell arch', description:'a scalloped arch of blush and porcelain shells. a rather grand entrance for a small fish.', effectLabel:'for your aquarium', price:46, place:'aquarium' },
  { id:'tiny-castle', name:'tiny castle', description:'lilac stone, cream towers, and one teal flag. the smallest kingdom under the sea.', effectLabel:'for your aquarium', price:60, place:'aquarium' },
  { id:'pink-coral', name:'pink coral garden', description:'rose and lavender branches on a sandy little reef, with a few golden pebbles tucked below.', effectLabel:'for your aquarium', price:38, place:'aquarium' }
];
const itemTypes = { rod: 'fishing rod', bait: 'bait', bobber: 'bobber', decor: 'decoration' };
export const shopItems = [
  ...rods.map(item=>({...item,type:'rod'})), ...baits.map(item=>({...item,type:'bait'})),
  ...bobbers.map(item=>({...item,type:'bobber'})), ...decorations.map(item=>({...item,type:'decor'}))
].map(item => ({
  ...item,
  typeLabel: itemTypes[item.type],
  sprite: new URL(`../../assets/fishing/items/${item.id}.svg`, import.meta.url).href
}));
export const totalCaught = save => Object.values(save.collection).reduce((sum, entry) => sum + entry.count, 0);
export const discoveries = save => Object.keys(save.collection).length;
export const rodUnlocked = (rod, save) => save.owned?.includes(rod.id) || rod.price === 0;
export const baitUnlocked = (bait, save) => save.owned?.includes(bait.id) || bait.price === 0;

// Normalize individual weights so a rarity's population does not distort its share.
export function distribution(save) {
  const available = catches.filter(item => item.id !== 'pearl-with-a-view' || discoveries(save) >= 8);
  const tiers = { common: 55, uncommon: 27, rare: 13, secret: 5 };
  if (save.dryStreak >= 10) { tiers.common -= 8; tiers.rare += 4; tiers.secret += 4; }
  const counts = {};
  available.forEach(item => { counts[item.rarity] = (counts[item.rarity] || 0) + 1; });
  const rows = available.map(item => {
    let weight = tiers[item.rarity] / counts[item.rarity];
    if (save.bait === 'seaweed') weight *= living(item) ? 1.6 : item.category === 'junk' ? .45 : 1;
    if (save.bait === 'sparkle') weight *= item.category === 'creature' || item.category === 'treasure' ? 1.9 : 1;
    if (save.bait === 'lucky-biscuit') weight *= ['rare','secret'].includes(item.rarity) ? 1.38 : 1;
    return { item, weight };
  });
  const total = rows.reduce((sum, row) => sum + row.weight, 0);
  return rows.map(row => ({ item: row.item, probability: row.weight / total }));
}
export function chooseCatch(save, random = Math.random) {
  const rows = distribution(save);
  let roll = random();
  for (const row of rows) { roll -= row.probability; if (roll < 0) return row.item; }
  return rows.at(-1).item;
}
export function catchSize(item, random = Math.random) {
  if (!living(item)) return null;
  const ranges = { sardine: [8, 22], anchovy: [6, 16], 'sand-goby': [3, 10], flounder: [12, 38], mackerel: [18, 43], clownfish: [4, 12], pufferfish: [8, 25], seahorse: [5, 18], moonfish: [25, 70], 'flying-fish': [12, 32] };
  const [min, max] = ranges[item.id] || [4, 28];
  return Math.round((min + random() * (max - min)) * 10) / 10;
}
