# Opens a built page in a headless browser, visits every view of every example, reports console errors and saves screenshots.
# A development check; nothing here ships. Copyright (c) 2026 Mehmet Yilmaz. PolyForm Noncommercial 1.0.0
#   python3 tools/shots.py <url of a Keyoza page> <output directory> [--site]
import sys, json, pathlib
from playwright.sync_api import sync_playwright
url, out = sys.argv[1], pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
EXAMPLES = ['dashi-labs', 'miso-mutual', 'umami-assist', 'tamago-water']
VIEWS = ['coverage', 'findings', 'chains', 'dependence', 'lifecycle', 'profiles', 'rings', 'sources']
SELECT = {'dashi-labs': 'u:legacy-tls', 'miso-mutual': 'cert:issuing', 'umami-assist': 'alg:slh-dsa', 'tamago-water': 'plc:sis'}
errors, seen = [], []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
    pg = b.new_page(viewport={'width': 1500, 'height': 900})
    pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errors.append(str(e)))
    def show(example, view, extra='', name=None):
        pg.goto('about:blank'); pg.goto(f'{url}#example={example}&view={view}{extra}'); pg.wait_for_function('window.keyozaApp && window.keyozaApp.analysis()', timeout=20000); pg.wait_for_timeout(350)
        st = pg.evaluate('JSON.stringify(Object.assign(window.keyozaApp.state(), {ok: window.keyozaApp.analysis().ok, tabs: document.querySelectorAll(".kz-tabs button").length, stage: document.querySelector(".kz-stage").innerText.length + document.querySelectorAll(".kz-stage canvas").length, side: document.querySelector(".kz-side").innerText.length}))')
        seen.append(json.loads(st))
        if name: pg.screenshot(path=str(out / name))
    for ex in EXAMPLES:
        for v in VIEWS: show(ex, v, name=f'{ex}-{v}.png' if '--site' not in sys.argv else None)
        show(ex, 'rings', '&mode=2d', f'{ex}-rings-2d.png' if '--site' not in sys.argv else None)
        show(ex, 'dependence', '&select=' + SELECT[ex], f'{ex}-selected.png' if '--site' not in sys.argv else None)
    show('dashi-labs', 'coverage', '&engine=javascript', 'engine-javascript.png' if '--site' not in sys.argv else None)
    if '--site' in sys.argv:
        show('dashi-labs', 'coverage', '&select=bucket:tmp-export', 'view-coverage.png'); show('dashi-labs', 'findings', '&select=u:legacy-tls', 'view-findings.png'); show('miso-mutual', 'chains', '&select=u:old-claims-tls', 'view-chains.png')
        show('miso-mutual', 'dependence', '&select=cert:issuing', 'view-dependence.png'); show('miso-mutual', 'lifecycle', '', 'view-lifecycle.png'); show('umami-assist', 'profiles', '&select=alg:slh-dsa', 'view-profiles.png')
        show('tamago-water', 'rings', '&select=plc:sis', 'view-rings-3d.png'); show('tamago-water', 'rings', '&mode=2d&select=plc:sis', 'view-rings-2d.png'); show('dashi-labs', 'sources', '', 'view-sources.png')
        for ex in EXAMPLES: show(ex, 'coverage', '', f'shot-{ex}.png')
    b.close()
bad = [s for s in seen if not s['ok'] or s['tabs'] != 8 or s['stage'] < 2 or s['side'] < 20]
engines = sorted(set(s['engine'] for s in seen))
print(f'{len(seen)} page states, {len(bad)} that did not draw, {len(errors)} console errors, engines seen: {", ".join(engines)}')
for e in errors[:10]: print('  error:', e[:300])
for s in bad[:10]: print('  did not draw:', s)
sys.exit(1 if bad or errors else 0)
