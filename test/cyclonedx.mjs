// Round trip: CycloneDX in, Keyoza dataset, CycloneDX out. Nothing may be lost but secret values, and those must be reported.
// Copyright (c) 2026 Mehmet Yilmaz. PolyForm Noncommercial 1.0.0
//   node test/cyclonedx.mjs [more.json ...] [--out dir]     extra files are CycloneDX JSON BOMs to run as well
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const E = require(join(root, 'src/engine.js')), C = require(join(root, 'src/cyclonedx.js'));
const args = process.argv.slice(2), outAt = args.indexOf('--out'), outDir = outAt >= 0 ? args[outAt + 1] : null;
const files = [join(root, 'test/cyclonedx/sample-cbom.json'), ...args.filter((a, i) => outAt < 0 || (i !== outAt && i !== outAt + 1))];
const same = (a, b) => JSON.stringify(sort(a)) === JSON.stringify(sort(b));
function sort(v) { if (Array.isArray(v)) return v.map(sort); if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v).sort()) o[k] = sort(v[k]); return o; } return v; }
function flat(list, out = []) { for (const c of list || []) { if (c && typeof c === 'object') { out.push(c); flat(c.components, out); } } return out; }
let failures = 0, checks = 0;
const fail = (f, m) => { failures++; console.log(`FAIL ${basename(f)}: ${m}`); };
for (const f of files) {
  const bom = JSON.parse(readFileSync(f, 'utf8'));
  const { dataset, report } = C.read([{ bom }], { asOf: '2026-12-01T12:00:00Z' });
  const problems = E.validate(dataset); checks++;
  if (problems.length) { fail(f, 'the dataset read from it does not validate: ' + JSON.stringify(problems.slice(0, 3))); continue; }
  const { bom: out, sidecar } = C.write(dataset, E.analyze(dataset));
  if (outDir) { mkdirSync(outDir, { recursive: true }); writeFileSync(join(outDir, basename(f)), JSON.stringify(out, null, 1)); }
  const stripped = new Set(report.stripped.map((s) => s.ref));
  const written = new Map(); for (const c of flat(out.components)) if (typeof c['bom-ref'] === 'string') written.set(c['bom-ref'], c);
  // 1. every component comes back, the same but for Keyoza's own properties, a dropped secret value, and nested crypto assets lifted to the top
  for (const c of flat(bom.components)) {
    checks++;
    const ref = c['bom-ref']; if (typeof ref !== 'string') continue;
    const w = written.get(ref); if (!w) { fail(f, 'component lost: ' + ref); continue; }
    const strip = (x, isOut) => { const y = JSON.parse(JSON.stringify(x)); delete y.components; if (isOut && y.properties) { y.properties = y.properties.filter((p) => !String(p.name).startsWith('keyoza:')); if (!y.properties.length) delete y.properties; }
      if (stripped.has(ref) && y.cryptoProperties && y.cryptoProperties.relatedCryptoMaterialProperties) delete y.cryptoProperties.relatedCryptoMaterialProperties.value; return y; };
    if (!same(strip(c, false), strip(w, true))) fail(f, 'component changed: ' + ref);
  }
  // 2. no secret value comes back, and every dropped one was reported
  for (const c of flat(out.components)) { checks++; const p = c.cryptoProperties && c.cryptoProperties.relatedCryptoMaterialProperties; if (p && p.value !== undefined && !E.vocabulary.publicMaterial.includes(p.type)) fail(f, 'a secret value was written: ' + c['bom-ref']); }
  for (const c of flat(bom.components)) { const p = c.cryptoProperties && c.cryptoProperties.relatedCryptoMaterialProperties; if (p && p.value !== undefined && !E.vocabulary.publicMaterial.includes(p.type)) { checks++; if (!stripped.has(c['bom-ref'])) fail(f, 'a secret value was dropped without a report: ' + c['bom-ref']); } }
  // 3. every dependency edge, composition and other top-level entry comes back
  const depOut = new Map((out.dependencies || []).map((d) => [d.ref, d]));
  for (const d of bom.dependencies || []) for (const k of ['dependsOn', 'provides']) for (const t of d[k] || []) { checks++; if (!((depOut.get(d.ref) || {})[k] || []).includes(t)) fail(f, `dependency lost: ${d.ref} ${k} ${t}`); }
  for (const k of ['compositions', 'services', 'externalReferences', 'vulnerabilities', 'annotations', 'properties', 'citations']) for (const x of bom[k] || []) { checks++; if (!(out[k] || []).some((y) => same(x, y))) fail(f, `${k} entry lost`); }
  for (const k of ['formulation', 'declarations', 'definitions']) if (bom[k] !== undefined) { checks++; if (!same(bom[k], out[k])) fail(f, `${k} changed`); }
  // 4. what cannot sit in one merged BOM is beside it
  checks++; if (!same(bom.metadata, sidecar.sources[0].metadata) || bom.serialNumber !== sidecar.sources[0].serialNumber) fail(f, 'source metadata is not in the sidecar');
  console.log(`${basename(f)}: ${flat(bom.components).length} components in, ${flat(out.components).length} out, ${report.assets} assets, ${report.uses} uses, ${report.stripped.length} secret values dropped, ${report.notes.length} notes`);
}
console.log(`${files.length} BOMs, ${checks} checks, ${failures} failures`);
process.exit(failures ? 1 : 0);
