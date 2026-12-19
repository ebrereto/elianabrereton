# Game visual refresh

This refresh is published through a pull request into `main`, which is the source
for the public GitHub Pages website.

## Review

From the repository root, run `python3 -m http.server 8766 --bind 127.0.0.1`
and open `http://127.0.0.1:8766/fishing.html`. Switch between the dock, aquarium,
and tackle shop. Check the shop on a narrow phone-sized window as well as desktop.
Local progress is separate from progress saved on the live website.

The blog navigation is hidden. Both original blog URLs redirect to the homepage.
The original content is preserved as draft text in `_source/drafts/blog/`;
see README for the one-switch restoration instructions.

## Visual direction

- Pixelify Sans for game headings; DM Sans for readable controls, descriptions,
  and bold score counters with aligned numerals.
- Self-hosted fonts and OFL licenses are in `assets/fonts/`.
- Navy ink, sea-glass teal, cream, restrained coral, and warm wood.
- Crisp borders and stepped shadows throughout all three game screens.
- 21 original SVG item illustrations in `assets/fishing/items/`, using a consistent
  64 × 64 pixel grid. These replace emoji icons, and the decoration illustrations
  are also used on the dock and in the aquarium.
- All 16 fish and aquarium creatures have refreshed native SVG art on a 64 × 64
  pixel grid, with distinct silhouettes, species markings, fins, and highlights.
- Billy's sign now reads only “billy's / tackle & trinkets.”
- Item IDs, prices, probabilities, upgrade effects, and saved-progress format are unchanged.

## Generated artwork

The two bitmap assets were created with the built-in image-generation tool using
the existing images as edit targets. Originals remain available in this repository.
Billy's new PNG has an alpha channel; the shop background is opaque.

Final files:

- `assets/fishing/billy-pixel.png`
- `assets/fishing/billy-shop-pixel.png`

### Billy prompt

Use case: style-transfer. Edit target: the attached Billy sailor-cat character, for an existing cozy pixel-art fishing game. Transform this exact character into polished, authentic low-resolution 16-bit pixel art, with deliberately visible square pixel clusters, a consistent pixel grid, crisp stepped silhouette and hard-edged shadows. Preserve Billy's identity: scruffy grey-brown striped tabby, cream muzzle and chest, amber half-lidded grumpy eyes, white sailor cap with navy band and gold anchor, navy and cream striped sailor shirt, red neckerchief, one raised paw, curled striped tail. Preserve the pose and proportions closely. He should feel like a charming seasoned dockside shopkeeper. Use a compact coordinated palette of deep navy, warm walnut browns, cream, muted terracotta red, amber. Actual transparent alpha background, no ground, no scene, no text, no border, no checkerboard pattern baked into the image. Full body entirely visible, centered with small transparent padding. The artwork should look hand-pixelled at roughly 128 pixels tall enlarged with nearest-neighbor edges, not a detailed illustration with a pixel filter, no smoothing, no gradients, no glows. Return a PNG suitable for directly overlaying on a game shop scene.

### Shop background prompt

Use case: style-transfer. Edit target: attached wide dockside tackle-shop interior background for a cozy retro fishing game. Re-create this same room and composition as carefully crafted low-resolution 16-bit pixel art: clear square pixel clusters, crisp stepped silhouettes, limited palette, no anti-aliased illustration outlines, no smooth gradients. Keep wide 3:1 horizontal framing, wooden tackle shelves with lovely recognizable little jars of shells, colored fishing floats, stacked teal and cream tackle boxes, coiled rope, rods, nets, a warm amber lamp, and a sea-facing window on the right. Preserve the room's cozy character and shelf/window layout, but simplify clutter and group light/shadow into deliberate pixel shapes. Soft daylight outside, warm walnut/terracotta wood inside, sea-glass teal and deep navy accents matching an ocean pixel game. The center lower wall stays relatively quiet behind an overlay character and speech bubble. This is background only: absolutely no people, cats, Billy character, lettering, signs, user interface or front counter (the game layers those separately). It should look like a game background drawn at roughly 384x128 logical pixels then scaled cleanly, not a painting with a pixel texture filter. Export opaque PNG, wide landscape.

## Verification

The static site build, internal link/structure check, and dependency-free fishing
tests pass, including game states, buying/equipping, save migration, corrupted-save
handling, and drawing commands. Item SVGs are well formed and their resource paths
resolve. Blog drafts match the original content, and restoring/hiding is reversible.

The app's visual browser is blocked by a failed admin-policy verification, including
for localhost. Automated visual, touch, keyboard, and browser runtime checks were
therefore not completed. The images were inspected directly, and layout/code were
reviewed statically. The owner approved publication after the local preview.
