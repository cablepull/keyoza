// Runs every Keyoza dataset written out in the skills and guides through the validator, so no document teaches a shape the engine rejects.
// Copyright (c) 2026 Mehmet Yilmaz. PolyForm Noncommercial 1.0.0
//   node tools/check-docs.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), E = require('../src/engine.js'), P = require('../src/profiles.js');
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const library = {}; for (const f of readdirSync(new URL('../profiles/', import.meta.url))) { const p = JSON.parse(read('../profiles/' + f)); library[p.id] = p; }
let n = 0, bad = 0;
for (const f of ['../skills/keyoza/SKILL.md', '../skills/keyoza-family/SKILL.md', '../docs/LLM-GUIDE.md', '../docs/INPUT-CONTRACT.md', '../README.md']) {
  for (const m of read(f).matchAll(/```json\n([\s\S]*?)```/g)) {
    let d; try { d = JSON.parse(m[1]); } catch (e) { continue; }          // fragments are not datasets
    if (!d || d.keyoza === undefined || !Array.isArray(d.assets) || !d.assets.length) continue;
    n++; const at = P.attach(d, library), problems = E.validate(at.dataset).concat(at.missing.map((id) => ({ path: 'meta.profiles', message: 'no such profile module: ' + id })));
    if (problems.length) { bad++; console.log('FAIL ' + f + ': ' + JSON.stringify(problems.slice(0, 4))); continue; }
    const a = E.analyze(at.dataset);
    console.log(f.replace('../', '') + ': ' + a.uses.map((u) => `${u.id} ${u.kind}${u.reason ? ' (' + u.reason + ')' : ''} ${u.verdict.status}`).join('; ') + '; places ' + a.places.map((p) => p.id + ' ' + p.state).join(', '));
  }
}
console.log(`${n} datasets in the documents, ${bad} that do not validate`);
process.exit(bad || !n ? 1 : 0);
