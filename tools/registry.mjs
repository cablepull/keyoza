// Builds registry/algorithms.json, the algorithm registry module, from the CycloneDX cryptography registry.
// Copyright (c) 2026 Mehmet Yilmaz. PolyForm Noncommercial 1.0.0
//   node tools/registry.mjs <path to CycloneDX/specification/schema/cryptography-defs.json>
// The registry is CycloneDX's (Apache-2.0); see THIRD-PARTY-NOTICES.md. Only names are taken: family, the patterns of its variants and their primitives, and curve names in the group/name form the CycloneDX schema accepts for ellipticCurve.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const src = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const out = { keyoza: 'registry-1', source: 'CycloneDX cryptography registry, schema/cryptography-defs.json', sourceLastUpdated: src.lastUpdated, licence: 'Apache-2.0 (CycloneDX). Names only.',
  families: src.algorithms.map((a) => ({ family: a.family, variants: a.variant.map((v) => ({ pattern: v.pattern, primitive: v.primitive })) })),
  curves: src.ellipticCurves.flatMap((g) => g.curves.map((c) => g.name + '/' + c.name)).filter((n, i, l) => l.indexOf(n) === i).sort() };
mkdirSync(new URL('../registry/', import.meta.url), { recursive: true });
writeFileSync(new URL('../registry/algorithms.json', import.meta.url), JSON.stringify(out) + '\n');
console.log('registry/algorithms.json', out.families.length + ' families', out.curves.length + ' curves', 'source last updated ' + out.sourceLastUpdated);
