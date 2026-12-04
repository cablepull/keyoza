// Conformance suite: both engines must give the same answers, and the answers on record.
// Copyright (c) 2026 Mehmet Yilmaz. PolyForm Noncommercial 1.0.0
//   node test/conformance.mjs            compare JavaScript, WebAssembly and test/expected
//   node test/conformance.mjs --update   rewrite test/expected from the JavaScript reference
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync, gunzipSync } from 'node:zlib';
const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const JS = require(join(root, 'src/engine.js'));
const WasmLoader = require(join(root, 'src/wasm-engine.js'));
const Profiles = require(join(root, 'src/profiles.js'));
const update = process.argv.includes('--update');
const library = {};
for (const f of readdirSync(join(root, 'profiles')).sort()) { const p = JSON.parse(readFileSync(join(root, 'profiles', f), 'utf8')); library[p.id] = p; }

function diff(a, b, path, out) {
  if (out.length > 5) return;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') { if (a !== b) out.push(`${path}: ${JSON.stringify(a)} vs ${JSON.stringify(b)}`); return; }
  if (Array.isArray(a) !== Array.isArray(b)) { out.push(`${path}: array vs object`); return; }
  if (Array.isArray(a)) { if (a.length !== b.length) { out.push(`${path}: length ${a.length} vs ${b.length}`); return; } a.forEach((x, i) => diff(x, b[i], `${path}[${i}]`, out)); return; }
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) { if (!(k in a) || !(k in b)) { out.push(`${path}.${k}: missing on one side`); continue; } diff(a[k], b[k], `${path}.${k}`, out); }
}

// every operation, against every subject a dataset names, and a handful of requests no engine should choke on
function requests(ds) {
  const reqs = [{ op: 'none' }, { op: 'validate' }, { op: 'analyze' }];
  const ids = [];
  for (const k of ['places', 'assets', 'uses']) if (ds && Array.isArray(ds[k])) for (const x of ds[k]) if (x && typeof x.id === 'string') ids.push(x.id);
  for (const id of ids) reqs.push({ op: 'provenance', subject: id });
  reqs.push({ op: 'provenance', subject: 'nope' }, { op: 'provenance', subject: 5 }, { op: 'provenance', subject: '' }, { op: 'provenance' }, { op: 'nonsense' }, { op: 5 }, {});
  return reqs;
}
const fixtures = [];
// the examples are checked the way the page runs them: with the profiles they name attached, and once with none
for (const f of readdirSync(join(root, 'examples/data')).sort()) { fixtures.push(['example-' + f.replace('.json', ''), join(root, 'examples/data', f), true]); fixtures.push(['bare-' + f.replace('.json', ''), join(root, 'examples/data', f), false]); }
for (const f of readdirSync(join(root, 'test/fixtures')).sort()) fixtures.push([f.replace('.json', ''), join(root, 'test/fixtures', f), false]);

const wasmPath = join(root, 'dist/keyoza-engine.wasm');
const wasm = existsSync(wasmPath) ? await WasmLoader.create(readFileSync(wasmPath)) : null;
if (!wasm) console.log('note: dist/keyoza-engine.wasm not built; checking the JavaScript engine only');

let failures = 0, checks = 0, requestsRun = 0;
for (const [name, file, withProfiles] of fixtures) {
  let ds = JSON.parse(readFileSync(file, 'utf8'));
  if (withProfiles) ds = Profiles.attach(ds, library).dataset;
  const got = requests(ds).map((r) => ({ request: r, js: JS.run({ ...r, dataset: ds }) }));
  requestsRun += got.length;
  const expectedFile = join(root, 'test/expected', name + '.json.gz');
  if (update) writeFileSync(expectedFile, gzipSync(JSON.stringify(got.map((g) => ({ request: g.request, result: g.js }))), { level: 9 }));
  const expected = existsSync(expectedFile) ? JSON.parse(gunzipSync(readFileSync(expectedFile)).toString('utf8')) : null;
  if (!expected) { console.log(`FAIL ${name}: no expected output on record`); failures++; continue; }
  if (expected.length !== got.length) { console.log(`FAIL ${name}: ${got.length} requests, ${expected.length} on record`); failures++; continue; }
  got.forEach((g, i) => {
    const label = `${name} ${JSON.stringify(g.request)}`;
    let out = []; diff(expected[i].result, JSON.parse(JSON.stringify(g.js)), 'result', out); checks++;
    if (out.length) { failures++; console.log(`FAIL javascript vs record: ${label}\n  ${out.join('\n  ')}`); }
    if (wasm) {
      out = []; diff(JSON.parse(JSON.stringify(g.js)), wasm.run({ ...g.request, dataset: ds }), 'result', out); checks++;
      if (out.length) { failures++; if (failures < 25) console.log(`FAIL webassembly vs javascript: ${label}\n  ${out.join('\n  ')}`); }
    }
  });
}
// requests that are not objects at all
for (const r of [null, 5, 'analyze', []]) {
  const js = JS.run(r); checks++;
  if (wasm) { const out = []; diff(js, wasm.run(r), 'result', out); checks++; if (out.length) { failures++; console.log(`FAIL webassembly vs javascript: ${JSON.stringify(r)}\n  ${out.join('\n  ')}`); } }
}
console.log(`${fixtures.length} fixtures, ${requestsRun + 4} requests, ${checks} checks, ${failures} failures` + (wasm ? `; engines: ${JS.name} ${JS.version}, ${wasm.name} ${wasm.version}` : ''));
process.exit(failures ? 1 : 0);
