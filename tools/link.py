"""Puts Deskpet's few lines back into index.html after it has been replaced. Changes nothing if they are there already."""
import re, sys
from pathlib import Path
page = Path(__file__).resolve().parent.parent / 'index.html'; t = old = page.read_text(encoding='utf-8', newline='')
HOOK = 'window.grove={store:useStore,timer:useTimer};'; SPOT = 'useTimer.subscribe(i=>{try{'
SCRIPTS = ['<script src="/deskpet-link.js" defer></script>']
if 'window.grove={' in t: t = re.sub(r'window\.grove=\{[^;]*\};', lambda _: HOOK, t, count=1)
elif t.count(SPOT) == 1: t = t.replace(SPOT, HOOK + SPOT)
else: print('::warning::This version of the page is built differently, so the phone can only read it, not tick things off.')
for s in SCRIPTS:
    if s in t: continue
    if t.count('</body>') != 1: sys.exit('No single </body> to put the scripts before.')
    t = t.replace('</body>', f'{s}\n  </body>')
if t != old: page.write_text(t, encoding='utf-8', newline=''); print('Added.')
else: print('Already there.')
