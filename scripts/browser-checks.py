"""Generate an untracked in-browser test page at /arcade-test.html.

The page runs only on a loopback host. All progress and volume use a disposable
in-memory store. Reduced motion is simulated for JS and CSS in this copy.
"""
from pathlib import Path
import re

root = Path(__file__).resolve().parents[1]
page = (root / 'arcade.html').read_text()
def reduced_css(link):
    css = (root / link[1]).read_text().replace('../assets/', './assets/')
    return '<style>' + re.sub(r'\(prefers-reduced-motion:\s*reduce\)', 'all', css) + '</style>'

page = re.sub(r'<link rel="stylesheet" href="\./(css/[^"?]+)[^"]*">', reduced_css, page)
stub = """<script>
  const mock = new Map([['eliana.fishing.v1', JSON.stringify({
    version: 1, highScore: 997, collection: { sardine:{count:20}, 'left-sandal':{count:1} }
  })]]);
  Object.defineProperty(window,'localStorage',{value:{
    getItem:key=>mock.get(key) ?? null, setItem:(key,value)=>mock.set(key,value), removeItem:key=>mock.delete(key)
  }});
  const media = window.matchMedia.bind(window);
  window.matchMedia = query => media(query.includes('prefers-reduced-motion') ? 'all' : query);
</script>"""
page = page.replace('<head>', '<head>' + stub)
tests = (root / 'scripts/browser-checks.js').read_text()
page = page.replace('</body>', '<script type="module">' + tests + '</script></body>')
(root / 'arcade-test.html').write_text(page)
print('Open http://127.0.0.1:8772/arcade-test.html for a simulated reduced-motion run.')
