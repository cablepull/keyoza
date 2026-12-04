# Checks CycloneDX JSON files against the published 1.7 schema. A development check; nothing here ships.
# Copyright (c) 2026 Mehmet Yilmaz. PolyForm Noncommercial 1.0.0
#   python3 tools/validate-cyclonedx.py <path to CycloneDX/specification/schema> file.json [file.json ...]
import json, sys, pathlib
from jsonschema import Draft7Validator
from referencing import Registry, Resource
schema_dir = pathlib.Path(sys.argv[1])
load = lambda n: json.loads((schema_dir / n).read_text())
bom = load('bom-1.7.schema.json')
reg = Registry()
for name, uri in [('spdx.schema.json', 'http://cyclonedx.org/schema/spdx.schema.json'), ('jsf-0.82.schema.json', 'http://cyclonedx.org/schema/jsf-0.82.schema.json'), ('cryptography-defs.schema.json', 'http://cyclonedx.org/schema/cryptography-defs.schema.json')]:
    reg = reg.with_resource(uri, Resource.from_contents(load(name)))
bad = 0
for f in sys.argv[2:]:
    errs = sorted(Draft7Validator(bom, registry=reg).iter_errors(json.loads(pathlib.Path(f).read_text())), key=lambda e: list(e.path))
    print(('ok   ' if not errs else 'FAIL ') + f)
    for e in errs[:8]: print('   /' + '/'.join(str(p) for p in e.path) + ': ' + e.message[:160])
    bad += bool(errs)
sys.exit(1 if bad else 0)
