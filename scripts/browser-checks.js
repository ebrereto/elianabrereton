// Use only with the disposable storage and reduced-motion fixture.
const report = document.createElement('pre');
report.style.cssText = 'position:fixed;bottom:0;left:0;z-index:100;background:#fff;padding:12px;max-width:96%;white-space:pre-wrap';
document.body.append(report);
const $ = s => document.querySelector(s);
const assert = (ok, name) => {
  if (!ok) throw Error(name);
  report.textContent += 'PASS ' + name + '\n';
};
const wait = async test => {
  const end = performance.now() + 6500;
  while (!test()) {
    if (performance.now() > end) throw Error('Timed out: ' + test);
    await new Promise(resolve => requestAnimationFrame(resolve));
  }
};
const saved = () => JSON.parse(localStorage.getItem('eliana.fishing.v1'));
const mode = () => $('#westwind').dataset.mode;
const press = (key,code=key) => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', {key,code,bubbles:true,cancelable:true}));
async function run() {
  if (!['localhost','127.0.0.1'].includes(location.hostname) || typeof mock === 'undefined') return;
  assert(mode() === 'menu' && getComputedStyle($('.library')).animationName === 'none','reduced motion skips startup');
  const date = $('.system-bar > #calendar');
  assert(date?.textContent && date.getBoundingClientRect().right < $('#speaker').getBoundingClientRect().left &&
    !$('.system-bar h2'), 'date replaces menu heading and clears sound controls');
  $('.tile').click();
  await wait(() => !$('#progress').hidden);
  assert($('#progress').textContent === '2 / 24 discovered' && saved().version === 1,'read-only preview');
  $('#play').click();
  await wait(() => !$('#action').disabled);
  assert(saved().version === 2 && $('#best-score').textContent === '997','v1 migration and best score');
  assert(document.activeElement === $('#dock'),'focus on dock');
  press(' ','Space');
  await wait(() => $('#game-frame').dataset.state === 'waiting');
  $('#home').click();
  assert(mode() === 'menu','home during cast');
  $('.tile').click();
  $('#play').click();
  await wait(() => !$('#pause-overlay').hidden && !$('#fish').inert);
  assert($('#game-frame').dataset.state === 'waiting','paused cast retained');
  $('#resume').click();
  await wait(() => $('#game-frame').dataset.state === 'bite');
  $('#action').click();
  for (let i = 0; i < 6 && !$('#timing').hidden; i++) {
    await wait(() => $('#timing-cue').textContent === 'perfect pull!');
    $('#action').click();
    await new Promise(resolve => requestAnimationFrame(resolve));
  }
  await wait(() => !$('#reveal').hidden);
  assert($('#reveal-name').textContent.length > 0, 'reel, land, reveal');
  $('[data-view=aquarium]').click();
  await wait(() => !$('#aquarium-view').hidden);
  assert($('.collection-grid').children.length === 24 && $('#empty-tank').hidden,'aquarium and 24 entries');
  $('[data-filter=shelf]').click();
  $('.collection-card:not(.undiscovered)').click();
  assert($('#detail-dialog').open,'detail dialog');
  $('#close-detail').click();
  $('[data-view=tackle]').click();
  await wait(() => !$('#tackle-view').hidden);
  assert($('#daily-stock').children.length === 4,'daily inventory');
  const before = saved().coins;
  $('#everyday-stock [data-item=cherry]').click();
  $('#everyday-stock [data-item=cherry]').click();
  assert(saved().coins === before - 18 && saved().bobber === 'cherry','buy and equip');
  $('#options').click();
  $('#reset').click();
  $('#cancel-confirm').click();
  assert(saved().bobber === 'cherry', 'cancel reset');
  $('#power').click();
  assert(!$('#power').matches('[aria-pressed=true]') && $('#picture').inert,'power off');
  $('#power').click();
  assert(mode() === 'menu' && [...$('.games').children].map(t => t.getAttribute('aria-label')).join(',') === 'fish,peel','restart without duplicate tiles');
  report.textContent += 'DONE';
}
run().catch(error => { report.textContent += 'FAIL ' + error.message; });
