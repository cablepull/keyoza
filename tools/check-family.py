# Checks that the examples share ids with the same companies in Koveraage. A development check; nothing here ships.
# Copyright (c) 2026 Mehmet Yilmaz. PolyForm Noncommercial 1.0.0
#   python3 tools/check-family.py <path to koveraage/examples/data>
import json, sys, pathlib
theirs = pathlib.Path(sys.argv[1]); ours = pathlib.Path(__file__).resolve().parent.parent / 'examples' / 'data'
shared = own = rings = bounds = 0; bad = []
for f in sorted(ours.glob('*.json')):
    d = json.loads(f.read_text()); k = json.loads((theirs / f.name).read_text())
    kassets = {a['id'] for a in k['assets']}; kb = {b['id'] for b in k.get('boundaries', [])}
    for p in d['places']:
        ref = p.get('ref', '')
        if ref in kassets: shared += 1
        elif p['id'] in kassets: bad.append(f'{f.name}: {p["id"]} is a Koveraage asset and ref does not say so')
        else: own += 1
    bounds += sum(1 for b in d['boundaries'] if b['id'] in kb)
    extra = [b['id'] for b in d['boundaries'] if b['id'] not in kb]
    if extra: bad.append(f'{f.name}: boundaries Koveraage does not have: {extra}')
    for a in d['assets']:
        if a.get('ref') and a['ref'] not in kassets: bad.append(f'{f.name}: asset {a["id"]} refers to {a["ref"]}, which Koveraage does not have')
    if d['meta']['disclaimer'] != k['meta']['disclaimer']: bad.append(f'{f.name}: the disclaimer differs from Koveraage\'s')
    rings += len(d['rings'])
core = {'internet': 0, 'partner': 1, 'foothold': 2, 'internal': 3, 'isolated': 4}
for f in sorted(ours.glob('*.json')):
    for r in json.loads(f.read_text())['rings']:
        if core.get(r['id']) != r['rank']: bad.append(f'{f.name}: ring {r["id"]} rank {r["rank"]} is not Koveraage\'s')
print(f'{shared} places share an id with Koveraage, {own} are Keyoza\'s own, {bounds} boundaries shared, {rings} rings checked, {len(bad)} problems')
for b in bad: print('  ' + b)
sys.exit(1 if bad else 0)
