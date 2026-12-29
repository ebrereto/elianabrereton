"""Assemble shared HTML partials; output remains buildless GitHub Pages HTML.

Run python3 scripts/build.py after editing _source. No third-party packages.
"""
from pathlib import Path
from html import escape
from hashlib import sha256
import json
import re

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / '_source'
# Set to True and rebuild to restore both blog pages and the navigation link.
BLOG_ENABLED = False
PAGES = {
    'arcade': ('Arcade | Eliana Brereton', 'A little Westwind television. Play fish and peel in my arcade.', '/arcade.html', 'arcade'),
    'index': ('Eliana Brereton - Portfolio', 'Recruiter at PostHog with a research background in AI ethics. Explore my work, research, and interests.', '/', ''),
    'work': ('Work | Eliana Brereton', 'Selected recruiting and accessibility work, followed by my professional history.', '/work.html', 'work'),
    'research': ('Research | Eliana Brereton', 'Research into AI ethics, algorithmic hiring, and AI-generated interview assessments. Papers, results, and figures.', '/research.html', 'research'),
    'about': ('About | Eliana Brereton', 'My work at PostHog, my studies at the University of Guelph and my interests outside work.', '/about.html', 'about'),
    'MRPfigures': ('Research Figures | Eliana Brereton', 'Figures and graphs from my MA research on AI-generated hiring assessments.', '/MRPfigures.html', 'research'),
}
BLOG_PAGES = {
    'blog': ('Blog | Eliana Brereton', 'Notes on building, technology, research, and the occasional tiny fishing game.', '/blog.html', 'blog'),
    'blog-fishing-game': ('I put a fishing game on my portfolio | Eliana Brereton', 'How a small browser game became an aquarium, an economy, and a tackle shop run by a grumpy sailor cat.', '/blog-fishing-game.html', 'blog'),
}
ALIASES = {'fishing.html': '/arcade.html#fish', 'projects.html': '/research.html', 'work-experience.html': '/work.html', 'education.html': '/about.html#education', 'now.html': '/about.html#outside-work', 'contact.html': '/#contact'}

def versioned(path):
    digest = sha256((ROOT / path).read_bytes()).hexdigest()[:12]
    return f'{path}?v={digest}'

def build(publish_blog=BLOG_ENABLED):
    template = (SOURCE / 'template.html').read_text(encoding='utf-8')
    header = (SOURCE / 'includes/header.html').read_text(encoding='utf-8')
    if publish_blog:
        header = header.replace('{{blog_navigation}}', '<a href="./blog.html" {{blog_current}}>Blog</a>')
    else:
        header = re.sub(r'^\s*\{\{blog_navigation\}\}\s*\n', '', header, flags=re.MULTILINE)
    footer = (SOURCE / 'includes/footer.html').read_text(encoding='utf-8')
    pages = PAGES | (BLOG_PAGES if publish_blog else {})
    for slug, (title, description, canonical, active) in pages.items():
        source = SOURCE / 'drafts' / 'blog' / (slug + '.html.txt') if slug in BLOG_PAGES else SOURCE / 'pages' / (slug + '.html')
        if not source.exists():
            continue
        page = template
        # User preference applies to page metadata as well as visible prose.
        title = re.sub(r'(?<=\w)-(?=\w)', ' ', title).replace('—', '|').replace('–', '|')
        description = re.sub(r'(?<=\w)-(?=\w)', ' ', description).replace('—', ', ').replace('–', ', ')
        content = source.read_text(encoding='utf-8')
        assets = ''
        if slug == 'about':
            assets = f'  <link rel="stylesheet" href="{versioned("./css/about.css")}">'
        elif slug == 'arcade':
            games = (SOURCE / 'includes/games.html').read_text(encoding='utf-8')
            games = re.sub(r'{{panel:([a-z0-9-]+)}}', lambda m:
                           (SOURCE / 'includes' / (m[1] + '.html')).read_text(encoding='utf-8'), games)
            content = content.replace('{{game_panels}}', games)
            # Load the matching game list and Peel modules even when a browser
            # still has files from the previous interface in its cache.
            modules = ['./js/arcade/games.js'] + [
                './' + p.relative_to(ROOT).as_posix() for p in sorted((ROOT / 'js/peel').glob('*.js'))
            ]
            imports = json.dumps({'imports': {path: versioned(path) for path in modules}})
            arcade_css = versioned('./css/arcade.css')
            console_js = versioned('./js/arcade/console.js')
            peel_css = versioned('./css/peel.css')
            assets = ('  <link rel="stylesheet" href="./css/fishing.css?v=20261227">\n'
                      f'  <link rel="stylesheet" href="{arcade_css}">\n'
                      '  <link rel="stylesheet" href="./css/arcade-fish.css">\n'
                      f'  <link rel="stylesheet" href="{peel_css}">\n'
                      f'  <script type="importmap">{imports}</script>\n'
                      f'  <script type="module" src="{console_js}"></script>')
        values = {'title': escape(title), 'description': escape(description, quote=True),
                  'canonical': canonical, 'header': header, 'footer': footer, 'content': content,
                  'body_class': slug, 'page_assets': assets}
        for key, value in values.items():
            page = page.replace('{{' + key + '}}', value)
        for name in ('work', 'research', 'blog', 'about', 'arcade'):
            page = page.replace('{{' + name + '_current}}', 'aria-current="page"' if active == name else '')
        (ROOT / (slug + '.html')).write_text(page, encoding='utf-8')
    # Replace published content too, so an old generated page cannot remain live.
    if not publish_blog:
        for slug in BLOG_PAGES:
            (ROOT / (slug + '.html')).write_text('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex, nofollow"><meta http-equiv="refresh" content="0; url=./"><link rel="canonical" href="https://eliana.brereton.me/"><title>Eliana Brereton</title></head><body><main><h1>Eliana Brereton</h1><p><a href="./">Continue to the homepage</a></p></main></body></html>', encoding='utf-8')
    # Old incoming links remain valid. The fallback link also works without JS.
    for old, new in ALIASES.items():
        (ROOT / old).write_text(f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="0; url=.{new}"><link rel="canonical" href="https://eliana.brereton.me{new.split("#")[0]}"><title>Page moved | Eliana Brereton</title></head><body><main><h1>This page has moved.</h1><p><a href=".{new}">Continue to the updated page</a></p></main></body></html>', encoding='utf-8')
    print('Static pages generated. CNAME, .nojekyll, and original assets are unchanged.')

if __name__ == '__main__':
    build()
