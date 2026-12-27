# Eliana Brereton

Personal website at https://eliana.brereton.me, hosted on GitHub Pages.
Plain HTML, CSS, and JavaScript with no framework or package installation.

## Editing and previewing

- Page content: `_source/pages/`
- Shared navigation and footer: `_source/includes/`
- Metadata: `_source/template.html`
- Styles: `css/site.css`
- Mobile menu and optional motion: `js/site.js`

After editing templates, run `python3 scripts/build.py` and `python3 scripts/check.py`.
Commit both source and generated HTML. GitHub Pages serves the generated files directly.
To preview, run `python3 -m http.server 8765 --bind 127.0.0.1` from this directory.

## Assets and preservation

Keep `CNAME` and `.nojekyll` intact. Original PDFs, images, and legacy assets retain their
paths. Old page URLs redirect to the relevant redesigned sections. Original content is
recoverable from Git history. The pre-redesign version is also retained on the
`backup/pre-redesign-2026-09-09` branch.

The decorative pine is `assets/blue-pine-lines.png`. Inter is self-hosted with its
SIL Open Font License in `assets/INTER-LICENSE.txt`. Motion respects reduced-motion
preferences.

## Blog on hold

The blog is disabled by `BLOG_ENABLED = False` in `scripts/build.py`. The build
omits its navigation link and replaces `blog.html` and `blog-fishing-game.html`
with homepage redirects marked `noindex`. Existing links therefore lead home
without displaying the old article.

The complete original page content is retained in `_source/drafts/blog/` as
`.html.txt` files, and its styles and images are preserved. To restore the blog,
set `BLOG_ENABLED = True`, run `python3 scripts/build.py` and
`python3 scripts/check.py`, and commit the generated pages with the source change.
Set it back to `False` and rebuild to hide it again.

This hides the blog from the website's published pages, not from the public
repository or its history. GitHub Pages serves the repository root with
`.nojekyll`, so retained draft text can still be fetched by its exact file path.

## Publishing

Prepare changes on a separate branch, run the link checks, and review phone and desktop
layouts before merging into `main`. GitHub Pages publishes the repository root.

## Arcade

Open `arcade.html` for the Westwind EB-01. Old `fishing.html` links redirect to the
fish title screen. See [the arcade guide](docs/arcade.md) for local preview,
offline export, browser checks and steps to add another game.

The fishing markup lives in `_source/includes/fish.html`, with styles in
`css/fishing.css` and `css/arcade-fish.css`. Game modules live under
`js/fishing/`. Pixel sprites and the catch catalogue live in `assets/fishing/`.

Use space, click, or tap to cast, hook a bite, and stop the reeling marker in the
striped target. Instructions open only through the how-to-play button. Sound effects
start muted and only play after interaction. Reduced-motion preferences stop ambient
animation. Switching screens pauses fishing; returning from a hidden browser tab
requires an explicit resume.

The localStorage key `eliana.fishing.v1` stores the collection, tackle, best score,
sound preference, and rare-catch bonus counter. Saves are validated; unknown future
versions are not overwritten. Resetting progress requires confirmation. Session
score starts fresh on reload. Saves belong to the browser and origin; localhost
preview progress does not transfer automatically to the live domain.

Run the dependency-free game checks with Node 22 or newer:

```sh
node --experimental-default-type=module scripts/test-fishing.mjs
node --experimental-default-type=module scripts/test-arcade.mjs
```

These cover state transitions, timing boundaries, probability normalization, bait
effects, unlocks, persistence, corrupted saves, and drawing commands. Visual browser
checks are separate: verify desktop and mobile layouts, touch and keyboard controls,
catch reveals, aquarium dialogs, audio, and saved progress after reloading.
