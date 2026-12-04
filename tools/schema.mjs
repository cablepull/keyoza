// Writes schema/dataset.schema.json. The enumerations come from the engine, so the schema cannot drift from it.
// Copyright (c) 2026 Mehmet Yilmaz. PolyForm Noncommercial 1.0.0
//   node tools/schema.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const V = createRequire(import.meta.url)('../src/engine.js').vocabulary;
const str = { type: 'string', minLength: 1 }, time = { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}Z$', description: 'UTC, to the second, exactly this form.' };
const int = { type: 'integer', minimum: 0 }, ids = { type: 'array', items: str }, words = (list) => ({ type: 'array', items: { enum: list } });
const scope = { type: 'object', description: 'Where a look reached.', properties: { all: { const: true }, boundaries: ids, places: ids }, anyOf: [{ required: ['all'] }, { required: ['boundaries'] }, { required: ['places'] }] };
const item = (required, properties) => ({ type: 'object', required: ['id', ...required], properties: { id: str, ...properties } });
const common = { name: { type: 'string' }, ref: { type: 'string', description: 'The id of the same thing in another tool, such as Whoamami.' }, oid: { type: 'string' }, bits: int, cdx: { type: 'object', description: 'The CycloneDX component this asset was read from, carried untouched apart from a dropped secret value. Not read by the engines.' } };
const asset = (type, required, properties) => ({ type: 'object', required: ['id', 'type', ...required], properties: { id: str, type: { const: type }, ...common, ...properties } });
const claim = (timeKey, who) => ({ type: 'object', required: ['subject', 'attribute', 'value', who, timeKey], properties: { subject: { ...str, description: 'A use id, or the id of a key or certificate.' },
  attribute: { enum: [...V.useStates, ...V.assetAttributes], description: 'For a use: ' + V.useStates.join(', ') + '. For a key or certificate: ' + V.assetAttributes.join(', ') + '.' },
  value: { type: ['boolean', 'string'], description: 'true or false; for owner, the name of the owner.' }, [who]: str, [timeKey]: time, ...(who === 'feed' ? { evidence: { description: 'Anything that lets a reader find the source record. Carried through untouched. Never a secret.' } } : { note: { type: 'string' } }) } });
const schema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema', $id: 'https://cablepull.github.io/keyoza/dataset.schema.json', title: 'Keyoza dataset, input contract 1',
  description: 'One JSON document. Keyoza reads it and collects, stores and queries nothing else. The schema checks shape; the engines\' validator also checks that every id that is referred to exists and that nothing in the dataset looks like a secret, and reports every problem with its path. Copyright (c) 2026 Mehmet Yilmaz. PolyForm Noncommercial 1.0.0.',
  type: 'object', required: ['keyoza', 'meta', 'places', 'feeds', 'assets'],
  properties: {
    keyoza: { const: '1' },
    meta: { type: 'object', required: ['id', 'asOf'], properties: { id: str, title: { type: 'string' }, description: { type: 'string' }, asOf: time, disclaimer: { type: 'string' }, staleDays: { ...int, default: 30 }, horizonDays: { ...int, default: 365, description: 'How far ahead "expiring" looks.' },
      profiles: { ...ids, description: 'The policy profiles this dataset wants loaded, by id. The page attaches the modules; the engines read dataset.profiles.' },
      pivots: { type: 'array', items: { type: 'object', properties: { family: { type: 'string' }, on: { enum: ['place', 'asset'] }, label: { type: 'string' }, template: { type: 'string', description: '{ref} is replaced by the ref of the selected place or asset.' } } } } } },
    reference: { type: 'object', description: 'Which published references the names were copied from. Not read by the engines.' },
    rings: { type: 'array', description: 'Exposure rings, taken from Koveraage by id, name and rank. Keyoza defines none of its own.', items: item(['rank'], { name: { type: 'string' }, axis: { type: 'string' }, rank: { ...int, description: '0 is the most exposed ring.' } }) },
    boundaries: { type: 'array', items: item([], { name: { type: 'string' }, parent: str }) },
    places: { type: 'array', description: 'Where cryptography lives: a host, a service, a device, an application.', items: item([], { name: { type: 'string' }, type: { type: 'string' }, boundary: str, ring: str, ref: { type: 'string', description: 'The id of the same thing in Topoyaki or Koveraage.' } }) },
    feeds: { type: 'array', items: item(['class', 'vantage'], { name: { type: 'string' }, class: { enum: V.feedClasses }, vantage: { enum: V.vantages },
      looks: { type: 'array', description: 'Where this feed looked, when, and how completely. Only a look whose aggregate is "complete" turns silence into absence.', items: { type: 'object', required: ['scope', 'at', 'aggregate'], properties: { scope, at: time,
        aggregate: { enum: V.aggregates, description: 'The CycloneDX aggregate value, carried as CycloneDX defines it.' }, states: { ...words([...V.useStates, ...V.assetAttributes]), description: 'What the look would have listed. Absent means what the vantage point speaks for.' }, types: { ...words(V.types), description: 'The asset types the look would have listed. Absent means all.' } } } } }) },
    assets: { type: 'array', description: 'Cryptographic assets. The four types follow CycloneDX assetType; "key" is CycloneDX related-crypto-material.', items: { oneOf: [
      asset('algorithm', ['family'], { family: { ...str, description: 'The algorithm family, by its published name.' }, primitive: { type: 'string' }, parameterSet: { type: 'string' }, mode: { type: 'string' }, curve: { type: 'string' } }),
      asset('protocol', ['protocol'], { protocol: str, version: { type: 'string' }, suites: { type: 'array', items: { type: 'object', required: ['name'], properties: { name: str, algorithms: ids } } }, algorithms: ids }),
      asset('certificate', [], { subject: { type: 'string' }, issuer: { type: 'string' }, serial: { type: 'string' }, fingerprint: { type: 'string' }, notBefore: time, notAfter: time, signatureAlgorithm: str, subjectKey: str, issuerCert: str, selfSigned: { type: 'boolean' } }),
      asset('key', ['material'], { material: { enum: V.material }, fingerprint: { type: 'string' }, algorithm: str, securedBy: str, createdAt: time, activatedAt: time, expiresAt: time, value: { description: 'Only for material that is not secret: ' + V.publicMaterial.join(', ') + '. Anything else is rejected.' } })] } },
    uses: { type: 'array', description: 'The unit of analysis: an asset in a place for a purpose.', items: item(['place', 'asset'], { place: str, asset: str, with: { ...ids, description: 'Other assets the use involves, such as the certificate a protocol presents.' }, purpose: { type: 'string' }, protects: { type: 'string' }, protectYears: { ...int, description: 'How long what it protects must stay protected.' } }) },
    profiles: { type: 'array', description: 'Policy profiles: named, dated documents restated as rules. Every verdict comes from one of these.', items: item(['rules'], { name: { type: 'string' }, publisher: { type: 'string' }, document: { type: 'string' }, version: { type: 'string' }, published: { type: 'string' }, checkedAt: { type: 'string' }, checkedAgainst: { type: 'string' }, note: { type: 'string' },
      rules: { type: 'array', items: item(['status', 'match'], { status: { enum: V.statuses.map((s) => s.status) }, term: { type: 'string', description: 'The profile\'s own words.' }, source: { type: 'string', description: 'Where in the document.' }, checked: { type: 'string' }, note: { type: 'string' }, from: time, until: time,
        match: { type: 'object', minProperties: 1, properties: { type: { enum: V.types }, families: ids, primitives: ids, protocols: ids, versions: ids, parameterSets: ids, modes: ids, bitsBelow: int, bitsAtLeast: int } } }) } }) },
    claims: { type: 'array', description: 'Who said what, and when.', items: claim('observedAt', 'feed') },
    adjudications: { type: 'array', description: 'A person\'s ruling where sources disagree.', items: claim('decidedAt', 'author') },
    carried: { type: 'object', description: 'What a CycloneDX BOM held that Keyoza does not analyse, kept so it can be written back. Not read by the engines.' }
  }
};
mkdirSync(new URL('../schema/', import.meta.url), { recursive: true });
writeFileSync(new URL('../schema/dataset.schema.json', import.meta.url), JSON.stringify(schema, null, 1) + '\n');
console.log('schema/dataset.schema.json');
