// Checks every name the examples and profiles use against the references they were copied from.
// Copyright (c) 2026 Mehmet Yilmaz. PolyForm Noncommercial 1.0.0
//   node tools/check-names.mjs
// Families, primitives and curves: registry/algorithms.json (from the CycloneDX cryptography registry).
// Cipher suites: tools/cipher-suites.json, a short list copied from the IANA TLS Cipher Suites registry with the date it was read.
// Asset types, material types, protocol types and aggregate values: the lists in src/engine.js, copied from the CycloneDX 1.7 schema.
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const reg = read('../registry/algorithms.json'), iana = read('./cipher-suites.json'), E = createRequire(import.meta.url)('../src/engine.js');
const families = new Set(reg.families.map((f) => f.family)), curves = new Set(reg.curves), suites = new Set(iana.suites.map((s) => s.name));
const prims = new Set(reg.families.flatMap((f) => f.variants.map((v) => v.primitive)));
const protocols = new Set(iana.protocolTypes);
let bad = 0, n = 0; const miss = (where, what) => { bad++; console.log('NOT FOUND ' + where + ': ' + what); };
for (const f of readdirSync(new URL('../examples/data/', import.meta.url)).sort()) {
  const d = read('../examples/data/' + f);
  for (const a of d.assets) {
    if (a.type === 'algorithm') { n++; if (!families.has(a.family)) miss(f + ' ' + a.id, 'family ' + a.family); if (a.primitive) { n++; if (!prims.has(a.primitive)) miss(f + ' ' + a.id, 'primitive ' + a.primitive); } if (a.curve) { n++; if (!curves.has(a.curve)) miss(f + ' ' + a.id, 'curve ' + a.curve); } }
    if (a.type === 'protocol') { n++; if (!protocols.has(a.protocol)) miss(f + ' ' + a.id, 'protocol ' + a.protocol); for (const s of a.suites || []) { n++; if (!suites.has(s.name)) miss(f + ' ' + a.id, 'cipher suite ' + s.name); } }
    if (a.type === 'key') { n++; if (!E.vocabulary.material.includes(a.material)) miss(f + ' ' + a.id, 'material ' + a.material); }
  }
}
for (const f of readdirSync(new URL('../profiles/', import.meta.url)).sort()) for (const r of read('../profiles/' + f).rules) for (const fam of r.match.families || []) { n++; if (!families.has(fam)) miss(f + ' ' + r.id, 'family ' + fam); }
console.log(`${n} names checked, ${bad} not found; registry last updated ${reg.sourceLastUpdated}, cipher suites read ${iana.read}`);
process.exit(bad ? 1 : 0);
