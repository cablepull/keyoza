// docs/ONTOLOGY.md is generated: its tables come from src/engine.js and src/text.js.
// Copyright (c) 2026 Mehmet Yilmaz. PolyForm Noncommercial 1.0.0
//   node tools/ontology.mjs --check    fails if a word in the code is missing from docs/ONTOLOGY.md
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), E = require('../src/engine.js'), T = require('../src/text.js'), V = E.vocabulary;
const doc = readFileSync(new URL('../docs/ONTOLOGY.md', import.meta.url), 'utf8');
const words = [...V.types, ...V.vantages, ...V.useStates, ...V.assetAttributes, ...V.aggregates, ...V.feedClasses, ...V.material, ...V.links, ...V.cells, ...V.resolved, ...V.proofs.filter(Boolean), ...V.kinds.map((k) => k.kind), ...V.placeStates, ...V.coverage, ...V.statuses.map((s) => s.status), ...V.reasons.filter(Boolean), ...V.secretKeys];
const sentences = [T.VANTAGE, T.USE_STATE, T.ASSET_ATTR, T.COVERAGE, T.PLACE_STATE, T.KIND, T.LINK, T.STATUS].flatMap((m) => Object.values(m).map((v) => v[1])).concat(Object.values(T.REASON).filter(Boolean));
const missing = words.filter((w) => !doc.includes('`' + w + '`')).concat(sentences.filter((s) => !doc.includes(s)));
console.log(`${words.length} words and ${sentences.length} sentences checked against docs/ONTOLOGY.md, ${missing.length} missing`);
for (const m of missing) console.log('  missing: ' + m);
process.exit(missing.length ? 1 : 0);
