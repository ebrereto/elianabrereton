"""Build Westwind.html, an optional single-file local review copy.

Run after build.py. The public site keeps its modular files and lazy artwork.
The review copy uses import maps to avoid file:// module and fetch restrictions.
"""
from base64 import b64encode
from pathlib import Path
import json
import mimetypes
import re

ROOT = Path(__file__).resolve().parents[1]


def uri(data, mime):
    return 'data:' + mime + ';base64,' + b64encode(data).decode('ascii')


def embed(path):
    mime = {'.webp': 'image/webp', '.ttf': 'font/ttf', '.woff2': 'font/woff2',
            '.svg': 'image/svg+xml'}.get(path.suffix) or mimetypes.guess_type(path)[0]
    return uri(path.read_bytes(), mime)


def stylesheet(match):
    path = ROOT / match[1]
    css = re.sub(r"""url\(['"]?([^'")]+)['"]?\)""",
                 lambda m: 'url(' + embed(path.parent / m[1]) + ')', path.read_text())
    return '<style>\n' + css + '\n</style>'


def module(path):
    code = path.read_text(encoding='utf-8')
    # Convert the relative module paths to stable import map keys.
    def specifier(match):
        target = (path.parent / match[2]).resolve().relative_to(ROOT)
        return match[1] + 'westwind/' + target.as_posix()
    code = re.sub(r"""((?:from\s+|import\()['"])(\.\.?/[^'"]+\.js)""", specifier, code)
    if path.name == 'catches.js':
        data = ROOT / 'assets/fishing'
        code = 'export const catches = ' + (data / 'catches.json').read_text() + ';\n' + code[code.index('export const byId'):]
        sprites = {p.relative_to(data).as_posix(): embed(p) for p in data.rglob('*.svg')}
        code = 'const sprites = ' + json.dumps(sprites) + ';\n' + code
        code = re.sub(r'new URL\(\x60\.\./\.\./assets/fishing/([^?\x60]+)(?:\?[^\x60]*)?\x60, import.meta.url\).href',
                      lambda m: 'sprites[' + chr(96) + m[1] + chr(96) + ']', code)
        assert 'import.meta' not in code
    if path.name == 'games.js':
        code = re.sub(r"'\./(assets/[^']+)'", lambda m: "'" + embed(ROOT / m[1]) + "'", code)
    return uri(code.encode(), 'text/javascript')


def offline():
    page = (ROOT / 'arcade.html').read_text(encoding='utf-8')
    page = re.sub(r'<link rel="stylesheet" href="\./(css/[^"?]+)[^"]*">', stylesheet, page)
    page = re.sub(r'((?:href|src)=")\./((?:assets|img)/[^"?]+\.(?:svg|png|webp))[^"]*"',
                  lambda m: m[1] + embed(ROOT / m[2]) + '"', page)
    page = page.replace('href="./"', 'href="./index.html"').replace('href="./arcade.html"', 'href="./Westwind.html"')
    page = page.replace('<script src="./js/site.js" defer></script>', '')
    imports = {'westwind/' + p.relative_to(ROOT).as_posix(): module(p)
               for area in ['arcade', 'fishing'] for p in sorted((ROOT / 'js' / area).glob('*.js'))}
    scripts = ('<script type="importmap">' + json.dumps({'imports': imports}) + '</script>\n'
               '<script type="module">import "westwind/js/arcade/console.js"</script>')
    page = page.replace('<script type="module" src="./js/arcade/console.js"></script>', scripts)
    page = page.replace('</body>', '<script>' + (ROOT / 'js/site.js').read_text() + '</script></body>')
    (ROOT / 'Westwind.html').write_text(page, encoding='utf-8')
    print('Created Westwind.html for local review.')


if __name__ == '__main__':
    offline()
