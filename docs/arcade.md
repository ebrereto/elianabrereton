# Westwind EB-01

The public entry point is `arcade.html`. The arcade uses native modules, CSS, SVG, Web Audio and Canvas. Everything needed to play is served by the site. No package install, server backend, API key or remote font is required.

## Local review and editing

From this folder's parent (the repository root), run the following commands.

```sh
python3 scripts/build.py
python3 scripts/check.py
node --experimental-default-type=module scripts/test-fishing.mjs
node --experimental-default-type=module scripts/test-arcade.mjs
node --experimental-default-type=module scripts/test-peel.mjs
python3 -m http.server 8772 --bind 127.0.0.1
```

Visit [the arcade](http://127.0.0.1:8772/arcade.html) in the same browser and on the same port to keep local saves. If the server is already running, leave it running. Reload after editing CSS or JavaScript. After a template change, run the build again in a second terminal and reload. Stop the server with Control+C.

For a local copy you can double-click, run `python3 scripts/offline.py` after building. This creates `Westwind.html` with both games, their artwork and fonts embedded. Open it directly in Chrome or Safari. Other portfolio links open the public website. Browser storage for local files varies, so use the server for long-term progress. The offline copy is ignored by Git. Regenerate it after source changes.

| Change | Edit |
| --- | --- |
| Shell, hardware, status bar and label | `_source/pages/arcade.html` and `css/arcade.css` |
| Pine veneer and engraved logo | `assets/arcade/pine-grain.webp`, `assets/arcade/pine.svg` and `assets/arcade/wordmark.svg` |
| Pixel startup, lettering and timing | `js/arcade/boot.js` and the powerup keyframes in `css/arcade.css` |
| Other artwork | `assets/arcade/` including the independent wordmark, title, bay and horizon |
| Title, tagline, selection effects and games | `js/arcade/games.js` |
| Power, transitions, focus, history and clock | `js/arcade/console.js` |
| Hardware effects and persistent volume | `js/arcade/sound.js` |
| Dock, tank, shop and modals | `_source/includes/fish.html` and `css/arcade-fish.css` over `css/fishing.css` |
| Game lifecycle and drawing | `js/fishing/app.js` and `js/fishing/renderer.js` |
| Peel controls, book and sound | `_source/includes/peel.html`, `css/peel.css`, `js/peel/app.js`, `js/peel/book.js` and `js/peel/audio.js` |
| Peel materials, stickers and backgrounds | `js/peel/game.js`, `js/peel/labels.js`, `js/peel/decals.js`, `js/peel/stage.js` and `assets/peel/` |
| Navigation, About link and old URL | `_source/includes/header.html`, `_source/pages/about.html`, `scripts/build.py` |

## Controls and saves

Click or press a key to skip startup. Arrow keys move between available covers. Enter or Space selects. Escape leaves the title screen, closes a dialog or returns to the dock from the other game views. On the dock, Escape pauses or resumes. Use Space, the canvas or the action button to fish. The sliders icon opens sound and session settings. A reset requires confirmation.

The hardware Home button leaves the game from any view. Return to the same game to resume an unfinished cast. The red power button replays startup. On the menu, 85 seconds of inactivity leaves the bay in view until the next interaction. Reduced motion skips the ident, ambient motion and cover zoom.

Old links to `fishing.html` lead to `arcade.html#fish`. Direct destinations include `#fish/play`, `#fish/aquarium` and `#fish/tackle`. The discovery preview reads a normalized copy. Starting the game uses its original save loader, including version 1 migration and future-version protection. The save key is `eliana.fishing.v1`. Session score and unfinished casts live in memory only. Local progress is separate from the live domain.

Volume ranges from 0 to 10 under `westwind.eb01.volume`. The initial setting honours the previous fishing mute flag and defaults to silence for new visitors. Use the speaker or + button to enable sound. Power-cycle after enabling sound to hear the startup chime. Browsers can suppress sound until a gesture.

## Peel

Play opens the object grid. Select an object, then drag the arrow left or down for wallpaper. Hold Space for a guided peel. Click the Peel logo to return to the grid. Reselecting the same unfinished object resumes it. On later levels sustained strain tears the paper and a crooked pull can leave glue. Rub off every spot by dragging or using the arrow keys to finish. Easy grip in the help panel prevents tears and residue.

Finishing unlocks the next object, even after a tear. An intact sticker earns a copy. A clean, uninterrupted pull unlocks its foil finish. Use `#peel/levels` to replay an object and collect duplicates.

In `#peel/book`, Starter has 16 unlimited decorations. Earned shows the designs collected out of six and how many unused copies remain across all five pages. Select a sticker to place it. Drag, use arrow keys, change size, rotate, or put it back. Selecting a sticker brings it to the front. Each page holds up to 60 pieces. The arrows beside the page number turn pages. The ten paper swatches change only the current page.

The separate `eliana.peel.v1` save holds the inventory, unlocked objects, foil finishes, assist setting and five pages. Four-page saves gain a blank fifth page. Keep existing sticker and paper IDs in order when adding designs. An unfinished peel and undo history last until the tab reloads. If storage is blocked, a banner explains that progress lasts for this visit.

## Add a game

1. Pick a unique lowercase ID. This example uses `skipping`. Add local cover, title and preview artwork under `assets/skipping/`. A 16:10 cover with clear sky in the upper left suits the default title placement. The preview can reuse the cover. For a different composition, use the optional `decorate(frame, full)` hook to add a scoped class to the frame. Check the phone crop.
2. Add the markup to `_source/includes/skipping.html`. Give all controls unique IDs. Append this panel to `_source/includes/games.html`.

```html
<div id="skipping" class="game-panel" hidden>{{panel:skipping}}</div>
```

3. Add the following entry to the array in `js/arcade/games.js`. Keep `available` false during development. The menu automatically lays out available entries in registry order. The first ID in `views` is the Play destination.

```js
{
  id: 'skipping',
  name: 'skipping stones',
  description: 'one rock. how many skips?',
  cover: './assets/skipping/cover.webp',
  preview: './assets/skipping/cover.webp',
  title: './assets/skipping/title.svg',
  illustration: 'A skipping stone crossing a moonlit bay.',
  available: false,
  views: ['play'],
  launch: async options => (await import('../skipping/app.js')).start(options)
}
```

4. Implement `js/skipping/app.js`. The cabinet calls `start` once, caches the result and passes a scoped root plus volume and routing helpers. Keep initialization inactive. Start drawing and accepting input only in `activate`. The cabinet may leave the game while assets are still loading.

```js
export async function start({ root, level, navigate, toggleSound }) {
  const button = root.querySelector('button');
  let active = false;
  let volume = level();
  // Bind listeners once. Scope them to root or guard them with active.
  return {
    activate(view) {
      active = true;
      button.focus({ preventScroll: true });
      // Show the requested view and resume drawing.
    },
    pause() {
      active = false;
      // Cancel scheduled frames, timers and sounds. Preserve session state.
    },
    setVolume(n) { volume = n; }
  };
}
```

5. Stop timers when the document is hidden. Support reduced motion, keyboard input and tap targets. Use a separate save key. Optional `progress()` returns a promise for a short, read-only status string. Optional `effects` can name `select` and `play` effects defined in the sound module. Use `navigate('view-id')` for additional views in the registry.
6. Scope styles to the new panel. Add a stylesheet to the arcade assets in `scripts/build.py` if needed. If you use the optional offline builder, extend its module folder list and embed any new game-specific file reads. Set `available` true, rebuild and run the checks. Verify Home, Back, power cycling, sound, keyboard focus and a phone-sized screen.

## Browser regression checks

Run `python3 scripts/browser-checks.py` after building. Open [the local test page](http://127.0.0.1:8772/arcade-test.html) and wait for DONE. This generated, untracked page simulates reduced motion and a legacy collection in memory. It runs a full cast, buys and equips an item, cancels reset and checks power cycling without touching your saves. Open the regular arcade for visual review of motion and sound.

The published site remains the generated repository-root HTML. Keep `CNAME`, `.nojekyll` and the blog setting unchanged. The two local review files are excluded from Git.
