// Writes the four example datasets in examples/data. Copyright (c) 2026 Mehmet Yilmaz. PolyForm Noncommercial 1.0.0
//   node examples/generate.mjs
// The companies, their places and their boundaries are the family's: the ids match Koveraage and Topoyaki where the same thing appears.
// Nothing here is real. No key material, certificate or secret appears: fingerprints are obvious placeholders.
import { writeFileSync, mkdirSync } from 'node:fs';
const DISCLAIMER = 'This environment is contrived. Any similarity to real companies is coincidental. Similarities to how real environments and intrusions behave are intended.';
const AS_OF = '2026-12-01T12:00:00Z';
const at = (md, hh = '08') => `2026-${md}T${hh}:00:00Z`;
// Exposure rings are Koveraage's core network rings, copied by id, name and rank. Keyoza does not define rings of its own.
const RINGS = [['internet', 'Internet', 0], ['partner', 'Partner or vendor connection', 1], ['foothold', 'From a compromised workstation', 2], ['internal', 'Internal servers only', 3], ['isolated', 'Isolated segment', 4]]
  .map(([id, name, rank]) => ({ id, name, axis: 'network', rank, source: 'koveraage' }));
const PROFILES = ['nist-sp800-131a-r2', 'nist-ir-8547', 'nsa-cnsa-2.0', 'bsi-tr-02102-1'];
const fp = (n) => 'EXAMPLE-FINGERPRINT-' + String(n).padStart(4, '0');

// Algorithms, named from the CycloneDX cryptography registry (family) and the patterns it gives (name). tools/check-names.mjs checks them.
const ALG = {
  'alg:aes-256-gcm': { name: 'AES-256-GCM', family: 'AES', primitive: 'ae', parameterSet: '256', bits: 256, mode: 'gcm' },
  'alg:aes-128-gcm': { name: 'AES-128-GCM', family: 'AES', primitive: 'ae', parameterSet: '128', bits: 128, mode: 'gcm' },
  'alg:aes-128-cbc': { name: 'AES-128-CBC', family: 'AES', primitive: 'block-cipher', parameterSet: '128', bits: 128, mode: 'cbc' },
  'alg:3des-cbc': { name: '3DES-168-CBC', family: '3DES', primitive: 'block-cipher', parameterSet: '168', bits: 168, mode: 'cbc' },
  'alg:rc4-128': { name: 'RC4-128', family: 'RC4', primitive: 'stream-cipher', parameterSet: '128', bits: 128 },
  'alg:rsa-1024-sig': { name: 'RSA-PKCS1-1.5-SHA-1-1024', family: 'RSASSA-PKCS1', primitive: 'signature', parameterSet: '1024', bits: 1024 },
  'alg:rsa-2048-sig': { name: 'RSA-PKCS1-1.5-SHA-256-2048', family: 'RSASSA-PKCS1', primitive: 'signature', parameterSet: '2048', bits: 2048 },
  'alg:rsa-4096-sig': { name: 'RSA-PKCS1-1.5-SHA-256-4096', family: 'RSASSA-PKCS1', primitive: 'signature', parameterSet: '4096', bits: 4096 },
  'alg:rsa-2048-kt': { name: 'RSA-PKCS1-1.5-2048', family: 'RSAES-PKCS1', primitive: 'pke', parameterSet: '2048', bits: 2048 },
  'alg:rsa-oaep-2048': { name: 'RSA-OAEP-SHA-256-MGF1-2048', family: 'RSAES-OAEP', primitive: 'pke', parameterSet: '2048', bits: 2048 },
  'alg:ecdsa-p256': { name: 'ECDSA-P-256-SHA-256', family: 'ECDSA', primitive: 'signature', curve: 'nist/P-256', bits: 256 },
  'alg:ecdhe-p256': { name: 'ECDHE-P-256', family: 'ECDH', primitive: 'key-agree', curve: 'nist/P-256', bits: 256 },
  'alg:x25519': { name: 'x25519', family: 'ECDH', primitive: 'key-agree', curve: 'other/Curve25519', bits: 255 },
  'alg:ed25519': { name: 'Ed25519', family: 'EdDSA', primitive: 'signature', curve: 'other/Ed25519', bits: 255 },
  'alg:ffdh-1024': { name: 'FFDH-1024', family: 'FFDH', primitive: 'key-agree', parameterSet: '1024', bits: 1024 },
  'alg:sha-1': { name: 'SHA-1', family: 'SHA-1', primitive: 'hash', bits: 160 },
  'alg:sha-256': { name: 'SHA-256', family: 'SHA-2', primitive: 'hash', parameterSet: 'SHA-256', bits: 256 },
  'alg:sha-384': { name: 'SHA-384', family: 'SHA-2', primitive: 'hash', parameterSet: 'SHA-384', bits: 384 },
  'alg:md5': { name: 'MD5', family: 'MD5', primitive: 'hash', bits: 128 },
  'alg:hmac-sha-256': { name: 'HMAC-SHA-256', family: 'HMAC', primitive: 'mac', bits: 256 },
  'alg:ml-kem-768': { name: 'ML-KEM-768', family: 'ML-KEM', primitive: 'kem', parameterSet: 'ML-KEM-768' },
  'alg:ml-dsa-65': { name: 'ML-DSA-65', family: 'ML-DSA', primitive: 'signature', parameterSet: 'ML-DSA-65' },
  'alg:slh-dsa': { name: 'SLH-DSA-SHA2-128s', family: 'SLH-DSA', primitive: 'signature', parameterSet: 'SLH-DSA-SHA2-128s' },
  'alg:lms': { name: 'LMS-SHA-256/192', family: 'LMS', primitive: 'signature', parameterSet: 'LMS-SHA-256/192' }
};
// Cipher suites by their IANA names; the values are in docs/VERIFICATION.md.
const SUITE = {
  TLS_AES_128_GCM_SHA256: ['alg:aes-128-gcm', 'alg:sha-256'], TLS_AES_256_GCM_SHA384: ['alg:aes-256-gcm', 'alg:sha-384'],
  TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256: ['alg:ecdhe-p256', 'alg:rsa-2048-sig', 'alg:aes-128-gcm', 'alg:sha-256'],
  TLS_ECDHE_RSA_WITH_AES_256_GCM_SHA384: ['alg:ecdhe-p256', 'alg:rsa-2048-sig', 'alg:aes-256-gcm', 'alg:sha-384'],
  TLS_RSA_WITH_3DES_EDE_CBC_SHA: ['alg:rsa-2048-kt', 'alg:3des-cbc', 'alg:sha-1'], TLS_RSA_WITH_AES_128_CBC_SHA: ['alg:rsa-2048-kt', 'alg:aes-128-cbc', 'alg:sha-1'],
  TLS_RSA_WITH_RC4_128_SHA: ['alg:rsa-2048-kt', 'alg:rc4-128', 'alg:sha-1']
};

function env(id, title, description, pivots) {
  const d = { keyoza: '1', meta: { id, title, description, asOf: AS_OF, disclaimer: DISCLAIMER, staleDays: 30, horizonDays: 365, profiles: PROFILES, pivots },
    reference: { algorithms: 'CycloneDX cryptography registry (schema/cryptography-defs.json, lastUpdated 2026-02-24)', cipherSuites: 'IANA TLS Cipher Suites registry (last updated 2026-11-05)', rings: 'Koveraage core rings, network axis' },
    rings: RINGS, boundaries: [], places: [], feeds: [], assets: [], uses: [], claims: [], adjudications: [] };
  const need = (a) => { if (ALG[a] && !d.assets.some((x) => x.id === a)) d.assets.push({ id: a, type: 'algorithm', ...ALG[a] }); };
  const e = {
    d,
    bound: (list) => { for (const [bid, name, parent] of list) d.boundaries.push(parent ? { id: bid, name, parent } : { id: bid, name }); },
    place: (pid, name, type, boundary, ring, extra = {}) => d.places.push({ id: pid, name, type, ...(boundary ? { boundary } : {}), ...(ring ? { ring } : {}), ref: pid, ...extra }),
    feed: (fid, name, cls, vantage, looks = []) => d.feeds.push({ id: fid, name, class: cls, vantage, looks }),
    proto: (pid, name, protocol, version, suites = [], algorithms = []) => { suites.forEach((s) => SUITE[s].forEach(need)); algorithms.forEach(need);
      d.assets.push({ id: pid, type: 'protocol', name, protocol, version, ...(suites.length ? { suites: suites.map((s) => ({ name: s, algorithms: SUITE[s] })) } : {}), ...(algorithms.length ? { algorithms } : {}) }); },
    cert: (cid, name, o) => { if (o.signatureAlgorithm) need(o.signatureAlgorithm); d.assets.push({ id: cid, type: 'certificate', name, ...o }); },
    key: (kid, name, material, o = {}) => { if (o.algorithm) need(o.algorithm); d.assets.push({ id: kid, type: 'key', name, material, ...o }); },
    alg: (a) => need(a),
    use: (uid, place, asset, o = {}) => { need(asset); (o.with || []).forEach(need); d.uses.push({ id: uid, place, asset, ...o }); },
    say: (feed, subject, attribute, value, when, evidence) => d.claims.push({ subject, attribute, value, feed, observedAt: when, ...(evidence ? { evidence } : {}) }),
    rule: (subject, attribute, value, author, decidedAt, note) => d.adjudications.push({ subject, attribute, value, author, decidedAt, note })
  };
  return e;
}
const look = (scope, when, aggregate = 'complete', extra = {}) => ({ scope, at: when, aggregate, ...extra });
const piv = (id) => [
  { family: 'topoyaki', on: 'place', label: 'Open in Topoyaki', template: `https://cablepull.github.io/topoyaki/app/#example=${id}&select={ref}` },
  { family: 'koveraage', on: 'place', label: 'Open in Koveraage', template: `https://cablepull.github.io/koveraage/app/#example=${id}&view=rings&select={ref}` },
  { family: 'whoamami', on: 'asset', label: 'Open in Whoamami', template: `https://cablepull.github.io/whoamami/app/#example=${id}&select={ref}` }
];

/* ---------------- Dashi Labs: cloud-native SaaS ---------------- */
function dashi() {
  const e = env('dashi-labs', 'Dashi Labs: cloud-native SaaS', 'A build pipeline that writes a CBOM for what it ships, a cloud key service that knows its own keys, and an edge that negotiates more than anyone declared.', piv('dashi-labs'));
  e.bound([['internet', 'Internet'], ['org', 'Dashi Labs cloud organization'], ['prod', 'Account: production', 'org'], ['prod-vpc', 'Production network', 'prod'], ['cluster', 'Cluster: prod-east', 'prod-vpc'],
    ['ns-checkout', 'Namespace: checkout', 'cluster'], ['ns-catalog', 'Namespace: catalog', 'cluster'], ['prod-data', 'Production data', 'prod'], ['shared', 'Account: shared services', 'org']]);
  e.place('lb:edge', 'Public load balancer', 'loadBalancer', 'prod-vpc', 'internet');
  e.place('deploy:checkout-api', 'checkout-api', 'deployment', 'ns-checkout', 'internal');
  e.place('deploy:image-resizer', 'image-resizer', 'deployment', 'ns-catalog', 'internal');
  e.place('node:pe-4', 'prod-east-node-4', 'node', 'cluster', 'internal');
  e.place('bucket:invoices', 'Invoices', 'bucket', 'prod-data', 'internal');
  e.place('bucket:exports', 'Customer exports', 'bucket', 'prod-data', 'partner');
  e.place('bucket:tmp-export', 'tmp-export-2024', 'bucket', 'prod-data', 'internal');
  e.place('ci:pipeline', 'Build and deploy pipeline', 'pipeline', 'shared', 'partner');
  e.place('vm:legacy-reporting', 'legacy-reporting-vm', 'vm', 'prod-vpc', 'internet');
  e.place('ext:preview-env', 'preview.dashilabs.example', 'host', null, 'internet');
  e.feed('f:build-cbom', 'Build pipeline CBOM', 'buildCbom', 'declared', [look({ boundaries: ['cluster'] }, at('11-29')), look({ places: ['ci:pipeline'] }, at('11-29'))]);
  e.feed('f:lb-vendor', 'Load balancer vendor CBOM', 'vendorCbom', 'declared', [look({ places: ['lb:edge'] }, at('09-02'), 'incomplete_third_party_only')]);
  e.feed('f:sast', 'Source cryptography analysis', 'sourceAnalysis', 'found', [look({ boundaries: ['ns-checkout', 'ns-catalog'] }, at('11-30'), 'complete', { states: ['present'] })]);
  e.feed('f:config', 'Cloud configuration audit', 'configurationAudit', 'found', [look({ places: ['lb:edge', 'node:pe-4', 'bucket:invoices', 'bucket:exports'] }, at('11-30'), 'complete', { states: ['enabled'] })]);
  e.feed('f:kms', 'Cloud key service inventory', 'keyManagement', 'held', [look({ boundaries: ['ns-checkout', 'shared'] }, at('12-01', '06'), 'complete', { types: ['key'] }), look({ places: ['bucket:invoices', 'bucket:exports', 'lb:edge'] }, at('12-01', '06'), 'complete', { types: ['key'] })]);
  e.feed('f:certs', 'Certificate inventory', 'certificateInventory', 'held', [look({ places: ['lb:edge'] }, at('11-30'), 'complete', { types: ['certificate'] })]);
  e.feed('f:secrets', 'Pipeline secret store', 'secretStore', 'held', [look({ places: ['ci:pipeline'] }, at('11-30'), 'incomplete', { types: ['key'] })]);
  e.feed('f:scan', 'Outside TLS scan', 'networkObservation', 'observed', [look({ places: ['lb:edge', 'vm:legacy-reporting', 'ext:preview-env'] }, at('11-30'))]);
  e.feed('f:runtime', 'Runtime cryptography tracing', 'runtimeInstrumentation', 'observed', [look({ boundaries: ['ns-checkout'] }, at('11-30'))]);
  // edge: TLS 1.3 as declared, with a certificate whose whole chain is known
  e.proto('proto:tls13', 'TLS 1.3', 'tls', '1.3', ['TLS_AES_128_GCM_SHA256', 'TLS_AES_256_GCM_SHA384'], ['alg:x25519']);
  e.cert('cert:pub-root', 'Example Public Root CA', { subject: 'CN=Example Public Root CA', issuer: 'CN=Example Public Root CA', selfSigned: true, notBefore: '2018-01-01T00:00:00Z', notAfter: '2038-01-01T00:00:00Z', signatureAlgorithm: 'alg:rsa-4096-sig', subjectKey: 'key:pub-root', fingerprint: fp(1) });
  e.key('key:pub-root', 'Example Public Root CA public key', 'public-key', { algorithm: 'alg:rsa-4096-sig', bits: 4096, fingerprint: fp(2) });
  e.cert('cert:pub-int', 'Example Public Issuing CA 3', { subject: 'CN=Example Public Issuing CA 3', issuer: 'CN=Example Public Root CA', issuerCert: 'cert:pub-root', notBefore: '2023-03-01T00:00:00Z', notAfter: '2029-03-01T00:00:00Z', signatureAlgorithm: 'alg:rsa-4096-sig', subjectKey: 'key:pub-int', fingerprint: fp(3) });
  e.key('key:pub-int', 'Example Public Issuing CA 3 public key', 'public-key', { algorithm: 'alg:rsa-2048-sig', bits: 2048, fingerprint: fp(4) });
  e.cert('cert:edge', 'www.dashilabs.example', { subject: 'CN=www.dashilabs.example', issuer: 'CN=Example Public Issuing CA 3', issuerCert: 'cert:pub-int', notBefore: '2026-10-20T00:00:00Z', notAfter: '2027-01-18T00:00:00Z', signatureAlgorithm: 'alg:rsa-2048-sig', subjectKey: 'key:edge', fingerprint: fp(5) });
  e.key('key:edge', 'Edge TLS private key', 'private-key', { algorithm: 'alg:ecdsa-p256', bits: 256, fingerprint: fp(6), createdAt: '2026-10-20T00:00:00Z', expiresAt: '2027-01-18T00:00:00Z' });
  e.use('u:edge-tls13', 'lb:edge', 'proto:tls13', { with: ['cert:edge'], purpose: 'transport', protects: 'Customer sessions', protectYears: 1 });
  e.say('f:lb-vendor', 'u:edge-tls13', 'declared', true, at('09-02')); e.say('f:config', 'u:edge-tls13', 'enabled', true, at('11-30')); e.say('f:scan', 'u:edge-tls13', 'observed', true, at('11-30'), { port: 443 });
  e.say('f:kms', 'key:edge', 'managed', true, at('12-01', '06')); e.say('f:kms', 'key:edge', 'owner', 'platform', at('12-01', '06')); e.say('f:kms', 'key:edge', 'lifecycle', true, at('12-01', '06'));
  e.say('f:certs', 'cert:edge', 'managed', true, at('11-30')); e.say('f:certs', 'cert:edge', 'owner', 'platform', at('11-30')); e.say('f:certs', 'cert:edge', 'lifecycle', true, at('11-30'));
  for (const c of ['cert:pub-int', 'cert:pub-root']) { e.say('f:certs', c, 'managed', true, at('11-30')); e.say('f:certs', c, 'owner', 'Example Public CA', at('11-30')); e.say('f:certs', c, 'lifecycle', true, at('11-30')); }
  // edge: TLS 1.2 is also on, and nobody declared it
  e.proto('proto:tls12', 'TLS 1.2', 'tls', '1.2', ['TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256', 'TLS_ECDHE_RSA_WITH_AES_256_GCM_SHA384']);
  e.use('u:edge-tls12', 'lb:edge', 'proto:tls12', { with: ['cert:edge'], purpose: 'transport', protects: 'Customer sessions', protectYears: 1 });
  e.say('f:config', 'u:edge-tls12', 'enabled', true, at('11-30')); e.say('f:scan', 'u:edge-tls12', 'observed', true, at('11-30'), { port: 443 });
  // the legacy reporting VM: seen from outside, known to no inventory, 3DES and an expired self-signed certificate
  e.proto('proto:tls10-legacy', 'TLS 1.0 (legacy reporting)', 'tls', '1.0', ['TLS_RSA_WITH_3DES_EDE_CBC_SHA', 'TLS_RSA_WITH_AES_128_CBC_SHA']);
  e.cert('cert:legacy', 'reporting.internal (self-signed)', { subject: 'CN=reporting.internal', issuer: 'CN=reporting.internal', selfSigned: true, notBefore: '2019-06-01T00:00:00Z', notAfter: '2024-06-01T00:00:00Z', signatureAlgorithm: 'alg:rsa-1024-sig', subjectKey: 'key:legacy', fingerprint: fp(7) });
  e.key('key:legacy', 'Legacy reporting TLS private key', 'private-key', { algorithm: 'alg:rsa-1024-sig', bits: 1024, fingerprint: fp(8) });
  e.use('u:legacy-tls', 'vm:legacy-reporting', 'proto:tls10-legacy', { with: ['cert:legacy'], purpose: 'transport', protects: 'Finance reports', protectYears: 7 });
  e.say('f:scan', 'u:legacy-tls', 'observed', true, at('11-30'), { port: 8443 });
  // the preview environment: a certificate whose issuer nobody reports
  e.cert('cert:preview', 'preview.dashilabs.example', { subject: 'CN=preview.dashilabs.example', issuer: 'CN=Unrecognised Issuing CA', notBefore: '2026-08-01T00:00:00Z', notAfter: '2027-08-01T00:00:00Z', signatureAlgorithm: 'alg:rsa-2048-sig', fingerprint: fp(9) });
  e.use('u:preview-tls', 'ext:preview-env', 'proto:tls12', { with: ['cert:preview'], purpose: 'transport', protects: 'Preview builds' });
  e.say('f:scan', 'u:preview-tls', 'observed', true, at('11-30'), { port: 443 });
  // checkout: a token-signing key that is declared and present, and sits outside the key service
  e.key('key:jwt-signing', 'Session token signing key', 'private-key', { algorithm: 'alg:rsa-2048-sig', bits: 2048, fingerprint: fp(10), createdAt: '2024-02-10T00:00:00Z' });
  e.use('u:checkout-jwt', 'deploy:checkout-api', 'key:jwt-signing', { purpose: 'signing', protects: 'Session tokens', protectYears: 1 });
  e.say('f:build-cbom', 'u:checkout-jwt', 'declared', true, at('11-29')); e.say('f:sast', 'u:checkout-jwt', 'present', true, at('11-30'), { file: 'config/keys/session.pem', line: 1 }); e.say('f:runtime', 'u:checkout-jwt', 'observed', true, at('11-30'));
  // checkout to its database: everything agrees
  e.use('u:checkout-db-tls', 'deploy:checkout-api', 'proto:tls13', { purpose: 'transport', protects: 'Orders in transit', protectYears: 3 });
  e.say('f:build-cbom', 'u:checkout-db-tls', 'declared', true, at('11-29')); e.say('f:sast', 'u:checkout-db-tls', 'present', true, at('11-30')); e.say('f:runtime', 'u:checkout-db-tls', 'observed', true, at('11-30'));
  // image-resizer: declared in the CBOM, and the analyser that read all the source did not find it
  e.use('u:resizer-md5', 'deploy:image-resizer', 'alg:md5', { purpose: 'integrity', protects: 'Cache keys' });
  e.say('f:build-cbom', 'u:resizer-md5', 'declared', true, at('11-29')); e.say('f:sast', 'u:resizer-md5', 'present', false, at('11-30'));
  // invoices at rest: held, owned, rotated
  e.key('key:invoices-kek', 'Invoices bucket key', 'secret-key', { algorithm: 'alg:aes-256-gcm', bits: 256, fingerprint: fp(11), createdAt: '2026-03-01T00:00:00Z', expiresAt: '2027-03-01T00:00:00Z' });
  e.use('u:invoices-at-rest', 'bucket:invoices', 'key:invoices-kek', { purpose: 'storage', protects: 'Invoices', protectYears: 7 });
  e.say('f:config', 'u:invoices-at-rest', 'enabled', true, at('11-30')); e.say('f:build-cbom', 'u:invoices-at-rest', 'declared', true, at('11-29'));
  e.say('f:kms', 'key:invoices-kek', 'managed', true, at('12-01', '06')); e.say('f:kms', 'key:invoices-kek', 'owner', 'finance-platform', at('12-01', '06')); e.say('f:kms', 'key:invoices-kek', 'lifecycle', true, at('12-01', '06'));
  // customer exports: acceptable today, and it must stay secret past the date the algorithm is retired
  e.key('key:exports-wrap', 'Customer export wrapping key', 'private-key', { algorithm: 'alg:rsa-oaep-2048', bits: 2048, fingerprint: fp(12), createdAt: '2025-05-01T00:00:00Z' });
  e.use('u:exports-envelope', 'bucket:exports', 'key:exports-wrap', { with: ['alg:aes-256-gcm'], purpose: 'storage', protects: 'Customer data exports', protectYears: 10 });
  e.say('f:build-cbom', 'u:exports-envelope', 'declared', true, at('11-29')); e.say('f:config', 'u:exports-envelope', 'enabled', true, at('11-30'));
  e.say('f:kms', 'key:exports-wrap', 'managed', true, at('12-01', '06')); e.say('f:kms', 'key:exports-wrap', 'owner', 'data-platform', at('12-01', '06')); e.say('f:kms', 'key:exports-wrap', 'lifecycle', false, at('12-01', '06'));
  // the pipeline's signing key: two sources name two owners
  e.key('key:ci-signing', 'Release signing key', 'private-key', { algorithm: 'alg:ecdsa-p256', bits: 256, fingerprint: fp(13), createdAt: '2025-01-15T00:00:00Z', ref: 'key:ci-token' });
  e.use('u:ci-signing', 'ci:pipeline', 'key:ci-signing', { purpose: 'signing', protects: 'Release artefacts', protectYears: 5 });
  e.say('f:build-cbom', 'u:ci-signing', 'declared', true, at('11-29')); e.say('f:kms', 'key:ci-signing', 'managed', true, at('12-01', '06')); e.say('f:kms', 'key:ci-signing', 'owner', 'platform', at('12-01', '06'));
  e.say('f:secrets', 'key:ci-signing', 'owner', 'release-engineering', at('11-30')); e.say('f:kms', 'key:ci-signing', 'lifecycle', true, at('12-01', '06')); e.say('f:secrets', 'u:ci-signing', 'present', true, at('11-30'));
  return e.d;
}

/* ---------------- Miso Mutual: hybrid enterprise ---------------- */
function miso() {
  const e = env('miso-mutual', 'Miso Mutual: hybrid enterprise', 'An internal certificate authority that most things depend on and that expires next spring, a remote access gateway on a short Diffie-Hellman group, and a claims application nobody declared.', piv('miso-mutual'));
  e.bound([['internet', 'Internet'], ['dmz', 'Perimeter network'], ['office', 'Office network'], ['dc', 'Datacenter'], ['tier0', 'Identity tier', 'dc'], ['apps', 'Application servers', 'dc'], ['backup', 'Backup network', 'dc'], ['tenant', 'Cloud tenant']]);
  e.place('srv:mailgw', 'Mail gateway', 'server', 'dmz', 'internet'); e.place('srv:vpn', 'Remote access gateway', 'server', 'dmz', 'internet');
  e.place('srv:old-claims', 'Claims application (2019)', 'server', 'dmz', 'internet'); e.place('srv:fax', 'Fax gateway', 'server', 'dmz', 'partner');
  e.place('vm:tenant-web', 'Customer portal', 'vm', 'tenant', 'internet'); e.place('srv:dc1', 'Domain controller 1', 'server', 'tier0', 'internal');
  e.place('srv:files', 'File server', 'server', 'apps', 'foothold'); e.place('srv:backup', 'Backup server', 'server', 'backup', 'internal');
  e.place('srv:print', 'Print server', 'server', 'office', 'foothold'); e.place('dev:nas', 'Unlabelled storage appliance', 'device', 'dc', 'internal');
  e.place('ca:issuing', 'Issuing certificate authority', 'server', 'tier0', 'internal', { ref: 'srv:dc2' }); e.place('hsm:root', 'Offline root signing module', 'device', 'tier0', 'isolated', { ref: '' });
  e.feed('f:gw-vendor', 'Gateway vendor CBOM', 'vendorCbom', 'declared', [look({ places: ['srv:vpn', 'srv:mailgw'] }, at('06-15'), 'incomplete_third_party_only')]);
  e.feed('f:cmdb', 'Configuration database notes', 'declaredRecord', 'declared', [look({ boundaries: ['dmz', 'dc'] }, at('10-01'), 'unknown')]);
  e.feed('f:hostscan', 'Host certificate and keystore discovery', 'filesystemDiscovery', 'found', [look({ places: ['srv:dc1', 'srv:files', 'srv:backup', 'srv:print', 'ca:issuing'] }, at('11-25'), 'complete', { states: ['present'] }), look({ boundaries: ['dmz'] }, at('11-25'), 'incomplete', { states: ['present'] })]);
  e.feed('f:config', 'Server configuration audit', 'configurationAudit', 'found', [look({ places: ['srv:mailgw', 'srv:vpn', 'srv:print'] }, at('11-20'), 'complete', { states: ['enabled'] })]);
  e.feed('f:ca', 'Certificate authority database', 'certificateAuthority', 'held', [look({ places: ['srv:mailgw', 'srv:vpn', 'srv:old-claims', 'srv:fax', 'srv:dc1', 'srv:files', 'ca:issuing', 'hsm:root'] }, at('11-30'), 'complete', { types: ['certificate'] })]);
  e.feed('f:hsm', 'Signing module inventory', 'hsm', 'held', [look({ places: ['hsm:root', 'ca:issuing'] }, at('07-01'), 'complete', { types: ['key'] })]);
  e.feed('f:scan', 'Outside TLS and IKE scan', 'networkObservation', 'observed', [look({ boundaries: ['dmz', 'tenant'] }, at('11-28'))]);
  e.feed('f:ids', 'Perimeter sensor handshake log', 'networkObservation', 'observed', [look({ places: ['srv:mailgw'] }, at('11-29'), 'complete', { types: ['protocol'] })]);
  // the internal PKI: one root, one issuing CA, and everything under it
  e.cert('cert:root', 'Miso Mutual Root CA', { subject: 'CN=Miso Mutual Root CA', issuer: 'CN=Miso Mutual Root CA', selfSigned: true, notBefore: '2016-05-01T00:00:00Z', notAfter: '2036-05-01T00:00:00Z', signatureAlgorithm: 'alg:rsa-4096-sig', subjectKey: 'key:root', fingerprint: fp(20) });
  e.key('key:root', 'Root CA private key', 'private-key', { algorithm: 'alg:rsa-4096-sig', bits: 4096, fingerprint: fp(21), createdAt: '2016-05-01T00:00:00Z' });
  e.cert('cert:issuing', 'Miso Mutual Issuing CA 1', { subject: 'CN=Miso Mutual Issuing CA 1', issuer: 'CN=Miso Mutual Root CA', issuerCert: 'cert:root', notBefore: '2017-04-20T00:00:00Z', notAfter: '2027-04-20T00:00:00Z', signatureAlgorithm: 'alg:rsa-4096-sig', subjectKey: 'key:issuing', fingerprint: fp(22) });
  e.key('key:issuing', 'Issuing CA private key', 'private-key', { algorithm: 'alg:rsa-2048-sig', bits: 2048, fingerprint: fp(23), createdAt: '2017-04-20T00:00:00Z' });
  e.use('u:root-signing', 'hsm:root', 'cert:root', { purpose: 'signing', protects: 'The trust of every internal certificate', protectYears: 10 });
  e.use('u:issuing-signing', 'ca:issuing', 'cert:issuing', { purpose: 'signing', protects: 'Internal server and user certificates', protectYears: 5 });
  e.say('f:cmdb', 'u:root-signing', 'declared', true, at('10-01')); e.say('f:cmdb', 'u:issuing-signing', 'declared', true, at('10-01')); e.say('f:hostscan', 'u:issuing-signing', 'present', true, at('11-25'));
  e.say('f:hsm', 'key:root', 'managed', true, at('07-01')); e.say('f:hsm', 'key:root', 'owner', 'security-engineering', at('07-01')); e.say('f:hsm', 'key:root', 'lifecycle', false, at('07-01'));
  e.say('f:hsm', 'key:issuing', 'managed', true, at('07-01')); e.say('f:hsm', 'key:issuing', 'owner', 'security-engineering', at('07-01')); e.say('f:hsm', 'key:issuing', 'lifecycle', true, at('07-01'));
  for (const c of ['cert:root', 'cert:issuing']) { e.say('f:ca', c, 'managed', true, at('11-30')); e.say('f:ca', c, 'owner', 'security-engineering', at('11-30')); e.say('f:ca', c, 'lifecycle', true, at('11-30')); }
  const leaf = (n, host, place, notAfter, k) => {
    e.cert('cert:' + n, host, { subject: 'CN=' + host, issuer: 'CN=Miso Mutual Issuing CA 1', issuerCert: 'cert:issuing', notBefore: '2026-02-01T00:00:00Z', notAfter, signatureAlgorithm: 'alg:rsa-2048-sig', subjectKey: 'key:' + n, fingerprint: fp(k) });
    e.key('key:' + n, host + ' private key', 'private-key', { algorithm: 'alg:rsa-2048-sig', bits: 2048, fingerprint: fp(k + 1) });
    e.say('f:ca', 'cert:' + n, 'managed', true, at('11-30')); e.say('f:ca', 'cert:' + n, 'owner', 'infrastructure', at('11-30')); e.say('f:ca', 'cert:' + n, 'lifecycle', true, at('11-30'));
    e.say('f:hostscan', 'key:' + n, 'managed', true, at('11-25'));
  };
  e.proto('proto:tls12', 'TLS 1.2', 'tls', '1.2', ['TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256', 'TLS_ECDHE_RSA_WITH_AES_256_GCM_SHA384']);
  leaf('mailgw', 'mail.misomutual.example', 'srv:mailgw', '2027-02-01T00:00:00Z', 24); leaf('dc1', 'dc1.corp.misomutual.example', 'srv:dc1', '2027-02-01T00:00:00Z', 26); leaf('files', 'files.corp.misomutual.example', 'srv:files', '2026-12-20T00:00:00Z', 28);
  e.use('u:mailgw-tls', 'srv:mailgw', 'proto:tls12', { with: ['cert:mailgw'], purpose: 'transport', protects: 'Mail in transit', protectYears: 3 });
  e.say('f:gw-vendor', 'u:mailgw-tls', 'declared', true, at('06-15')); e.say('f:config', 'u:mailgw-tls', 'enabled', true, at('11-20')); e.say('f:scan', 'u:mailgw-tls', 'observed', true, at('11-28')); e.say('f:ids', 'u:mailgw-tls', 'observed', true, at('11-29'));
  e.use('u:dc1-ldaps', 'srv:dc1', 'proto:tls12', { with: ['cert:dc1'], purpose: 'authentication', protects: 'Directory binds', protectYears: 1 });
  e.say('f:cmdb', 'u:dc1-ldaps', 'declared', true, at('10-01')); e.say('f:hostscan', 'u:dc1-ldaps', 'present', true, at('11-25'));
  e.use('u:files-tls', 'srv:files', 'proto:tls12', { with: ['cert:files'], purpose: 'transport', protects: 'Claims documents in transit', protectYears: 7 });
  e.say('f:cmdb', 'u:files-tls', 'declared', true, at('10-01')); e.say('f:hostscan', 'u:files-tls', 'present', true, at('11-25'));
  // the mail gateway also answers TLS 1.0: the audit says it is off, one sensor saw it, the other sensor that logs every handshake did not
  e.proto('proto:tls10', 'TLS 1.0', 'tls', '1.0', ['TLS_RSA_WITH_AES_128_CBC_SHA']);
  e.use('u:mailgw-tls10', 'srv:mailgw', 'proto:tls10', { with: ['cert:mailgw'], purpose: 'transport', protects: 'Mail in transit', protectYears: 3 });
  e.say('f:config', 'u:mailgw-tls10', 'enabled', false, at('11-20')); e.say('f:scan', 'u:mailgw-tls10', 'observed', true, at('11-28'), { port: 25, starttls: true });
  e.rule('u:mailgw-tls10', 'observed', true, 'r.okonkwo', at('11-30', '15'), 'Reproduced by hand against port 25. The perimeter sensor does not parse STARTTLS.');
  // remote access: IKE on a 1024-bit group
  e.proto('proto:ike', 'IKEv2', 'ike', '2', [], ['alg:ffdh-1024', 'alg:aes-256-gcm', 'alg:sha-256', 'alg:rsa-2048-sig']);
  e.use('u:vpn-ike', 'srv:vpn', 'proto:ike', { purpose: 'transport', protects: 'All remote access sessions', protectYears: 5 });
  e.say('f:gw-vendor', 'u:vpn-ike', 'declared', true, at('06-15')); e.say('f:config', 'u:vpn-ike', 'enabled', true, at('11-20')); e.say('f:scan', 'u:vpn-ike', 'observed', true, at('11-28'), { port: 500 });
  // the 2019 claims application: RC4 and static RSA, seen from outside, in no declaration
  e.proto('proto:tls10-claims', 'TLS 1.0 (claims application)', 'tls', '1.0', ['TLS_RSA_WITH_RC4_128_SHA', 'TLS_RSA_WITH_AES_128_CBC_SHA']);
  e.cert('cert:old-claims', 'claims.misomutual.example', { subject: 'CN=claims.misomutual.example', issuer: 'CN=Miso Mutual Issuing CA 1', issuerCert: 'cert:issuing', notBefore: '2024-09-01T00:00:00Z', notAfter: '2026-09-01T00:00:00Z', signatureAlgorithm: 'alg:rsa-2048-sig', fingerprint: fp(30) });
  e.use('u:old-claims-tls', 'srv:old-claims', 'proto:tls10-claims', { with: ['cert:old-claims'], purpose: 'transport', protects: 'Claims and policyholder records', protectYears: 10 });
  e.say('f:scan', 'u:old-claims-tls', 'observed', true, at('11-28'), { port: 443 }); e.say('f:ca', 'cert:old-claims', 'managed', true, at('11-30')); e.say('f:ca', 'cert:old-claims', 'lifecycle', true, at('11-30'));
  // the fax gateway: declared as "ssh", observed, and nobody can say which algorithms
  e.proto('proto:ssh-fax', 'SSH (fax gateway)', 'ssh', '2');
  e.use('u:fax-ssh', 'srv:fax', 'proto:ssh-fax', { purpose: 'transport', protects: 'Vendor maintenance sessions' });
  e.say('f:cmdb', 'u:fax-ssh', 'declared', true, at('10-01')); e.say('f:scan', 'u:fax-ssh', 'observed', true, at('11-28'), { port: 22 });
  // the customer portal: a certificate from a public CA that no feed describes
  e.cert('cert:portal', 'portal.misomutual.example', { subject: 'CN=portal.misomutual.example', issuer: 'CN=Example Public Issuing CA 3', notBefore: '2026-09-10T00:00:00Z', notAfter: '2027-09-10T00:00:00Z', signatureAlgorithm: 'alg:rsa-2048-sig', subjectKey: 'key:portal', fingerprint: fp(31) });
  e.key('key:portal', 'Portal TLS public key', 'public-key', { algorithm: 'alg:ecdsa-p256', bits: 256, fingerprint: fp(32) });
  e.proto('proto:tls13', 'TLS 1.3', 'tls', '1.3', ['TLS_AES_128_GCM_SHA256', 'TLS_AES_256_GCM_SHA384']);
  e.use('u:portal-tls', 'vm:tenant-web', 'proto:tls13', { with: ['cert:portal'], purpose: 'transport', protects: 'Policyholder sessions', protectYears: 3 });
  e.say('f:cmdb', 'u:portal-tls', 'declared', true, '2026-10-01T08:00:00Z'); e.say('f:scan', 'u:portal-tls', 'observed', true, at('11-28'));
  // backups: an encryption key that no one can place
  e.key('key:backup', 'Backup set encryption key', 'secret-key', { algorithm: 'alg:aes-256-gcm', bits: 256, fingerprint: fp(33), createdAt: '2021-01-10T00:00:00Z' });
  e.use('u:backup-enc', 'srv:backup', 'key:backup', { purpose: 'storage', protects: 'Every backup set', protectYears: 10 });
  e.say('f:cmdb', 'u:backup-enc', 'declared', true, at('10-01')); e.say('f:hostscan', 'u:backup-enc', 'present', true, at('11-25'));
  return e.d;
}

/* ---------------- Umami Assist: AI agent platform ---------------- */
function umami() {
  const e = env('umami-assist', 'Umami Assist: AI agent platform', 'A platform that already negotiates a post-quantum key exchange with its model provider, signs model artefacts with an algorithm two profiles disagree about, and runs a tool server no inventory lists.', piv('umami-assist'));
  e.bound([['untrusted', 'Untrusted content'], ['provider', 'Model provider'], ['platform', 'Agent platform'], ['runtime', 'Agent runtime', 'platform'], ['tools', 'Tool servers', 'platform'], ['data', 'Platform data', 'platform'], ['tenant', 'Customer systems']]);
  e.place('orchestrator', 'Orchestrator', 'agent', 'runtime', 'internal'); e.place('memory', 'Conversation memory', 'service', 'runtime', 'internal');
  e.place('tool:mail', 'Mail tool', 'toolServer', 'tools', 'partner'); e.place('tool:shell', 'Shell tool (unlisted)', 'toolServer', 'tools', 'foothold');
  e.place('tool:crm-legacy', 'Legacy CRM tool', 'toolServer', 'tools', 'partner'); e.place('secret:vault', 'Secrets manager', 'secret', 'data', 'internal');
  e.place('vec:kb', 'Knowledge index', 'vectorStore', 'data', 'internal'); e.place('conv:store', 'Conversation store', 'datastore', 'data', 'internal');
  e.place('mailbox', 'Support mailbox', 'application', 'tenant', 'partner'); e.place('ext:web', 'Public web pages', 'externalSystem', 'untrusted', 'internet');
  e.feed('f:build-cbom', 'Platform build CBOM', 'buildCbom', 'declared', [look({ boundaries: ['runtime'] }, at('11-30')), look({ places: ['tool:mail', 'tool:crm-legacy', 'conv:store', 'vec:kb', 'secret:vault'] }, at('11-30'))]);
  e.feed('f:binary', 'Container image cryptography scan', 'binaryAnalysis', 'found', [look({ boundaries: ['runtime', 'tools'] }, at('11-29'), 'complete', { states: ['present'] })]);
  e.feed('f:config', 'Service configuration audit', 'configurationAudit', 'found', [look({ places: ['conv:store', 'tool:crm-legacy'] }, at('10-20'), 'complete', { states: ['enabled'] })]);
  e.feed('f:vault', 'Secrets manager inventory', 'secretStore', 'held', [look({ boundaries: ['platform'] }, at('12-01', '05'), 'complete', { types: ['key'] })]);
  e.feed('f:runtime', 'Agent runtime tracing', 'runtimeInstrumentation', 'observed', [look({ boundaries: ['runtime', 'tools'] }, at('12-01', '05'))]);
  e.feed('f:egress', 'Egress proxy handshake log', 'networkObservation', 'observed', [look({ places: ['orchestrator', 'tool:mail', 'tool:crm-legacy'] }, at('12-01', '05'), 'complete', { types: ['protocol'] })]);
  // orchestrator to the model provider: a hybrid key exchange
  e.proto('proto:tls13-hybrid', 'TLS 1.3 with hybrid key exchange', 'tls', '1.3', ['TLS_AES_256_GCM_SHA384'], ['alg:ml-kem-768', 'alg:x25519']);
  e.use('u:provider-tls', 'orchestrator', 'proto:tls13-hybrid', { purpose: 'transport', protects: 'Prompts and completions', protectYears: 10 });
  e.say('f:build-cbom', 'u:provider-tls', 'declared', true, at('11-30')); e.say('f:binary', 'u:provider-tls', 'present', true, at('11-29')); e.say('f:egress', 'u:provider-tls', 'observed', true, at('12-01', '05')); e.say('f:runtime', 'u:provider-tls', 'observed', true, at('12-01', '05'));
  // model artefacts are signed with SLH-DSA: one profile approves it, another rules it out
  e.key('key:model-signing', 'Model artefact signing key', 'private-key', { algorithm: 'alg:slh-dsa', fingerprint: fp(40), createdAt: '2026-06-01T00:00:00Z' });
  e.use('u:model-signing', 'orchestrator', 'key:model-signing', { purpose: 'signing', protects: 'Model and prompt-template integrity', protectYears: 10 });
  e.say('f:build-cbom', 'u:model-signing', 'declared', true, at('11-30')); e.say('f:binary', 'u:model-signing', 'present', true, at('11-29')); e.say('f:runtime', 'u:model-signing', 'observed', true, at('12-01', '05'));
  e.say('f:vault', 'key:model-signing', 'managed', true, at('12-01', '05')); e.say('f:vault', 'key:model-signing', 'owner', 'ml-platform', at('12-01', '05')); e.say('f:vault', 'key:model-signing', 'lifecycle', true, at('12-01', '05'));
  // the mail tool: a delegated token with no owner on record
  e.key('key:mailbox-token', 'Support mailbox delegated token', 'token', { fingerprint: fp(41), createdAt: '2026-01-05T00:00:00Z', expiresAt: '2027-01-05T00:00:00Z', algorithm: 'alg:hmac-sha-256' });
  e.use('u:mail-token', 'tool:mail', 'key:mailbox-token', { purpose: 'authentication', protects: 'Access to the customer support mailbox', protectYears: 1 });
  e.say('f:build-cbom', 'u:mail-token', 'declared', true, at('11-30')); e.say('f:runtime', 'u:mail-token', 'observed', true, at('12-01', '05')); e.say('f:vault', 'key:mailbox-token', 'managed', true, at('12-01', '05')); e.say('f:vault', 'key:mailbox-token', 'lifecycle', true, at('12-01', '05'));
  // the unlisted shell tool: an SSH host key on disk, used at run time, declared nowhere
  e.proto('proto:ssh-shell', 'SSH (shell tool)', 'ssh', '2', [], ['alg:ed25519', 'alg:x25519', 'alg:aes-256-gcm']);
  e.key('key:shell-host', 'Shell tool host key', 'private-key', { algorithm: 'alg:ed25519', bits: 255, fingerprint: fp(42) });
  e.use('u:shell-ssh', 'tool:shell', 'proto:ssh-shell', { with: ['key:shell-host'], purpose: 'transport', protects: 'Commands run for the agent' });
  e.say('f:binary', 'u:shell-ssh', 'present', true, at('11-29'), { path: '/etc/ssh/ssh_host_ed25519_key' }); e.say('f:runtime', 'u:shell-ssh', 'observed', true, at('12-01', '05'));
  // the legacy CRM tool still offers 3DES
  e.proto('proto:tls12-crm', 'TLS 1.2 (legacy CRM)', 'tls', '1.2', ['TLS_RSA_WITH_3DES_EDE_CBC_SHA', 'TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256']);
  e.use('u:crm-tls', 'tool:crm-legacy', 'proto:tls12-crm', { purpose: 'transport', protects: 'Customer records', protectYears: 7 });
  e.say('f:build-cbom', 'u:crm-tls', 'declared', true, at('11-30')); e.say('f:config', 'u:crm-tls', 'enabled', true, at('10-20')); e.say('f:egress', 'u:crm-tls', 'observed', true, at('12-01', '05'));
  // the conversation store: the audit says TLS is enforced, and the audit is six weeks old
  e.proto('proto:tls13', 'TLS 1.3', 'tls', '1.3', ['TLS_AES_128_GCM_SHA256', 'TLS_AES_256_GCM_SHA384']);
  e.use('u:conv-tls', 'conv:store', 'proto:tls13', { purpose: 'transport', protects: 'Conversations in transit', protectYears: 3 });
  e.say('f:build-cbom', 'u:conv-tls', 'declared', true, at('11-30')); e.say('f:config', 'u:conv-tls', 'enabled', true, at('10-20'));
  // the knowledge index: declared encrypted at rest, and nothing looks there
  e.key('key:kb', 'Knowledge index encryption key', 'secret-key', { algorithm: 'alg:aes-256-gcm', bits: 256, fingerprint: fp(43) });
  e.use('u:kb-at-rest', 'vec:kb', 'key:kb', { purpose: 'storage', protects: 'Customer documents as embeddings', protectYears: 5 });
  e.say('f:build-cbom', 'u:kb-at-rest', 'declared', true, at('11-30')); e.say('f:vault', 'key:kb', 'managed', true, at('12-01', '05')); e.say('f:vault', 'key:kb', 'owner', 'data-platform', at('12-01', '05')); e.say('f:vault', 'key:kb', 'lifecycle', true, at('12-01', '05'));
  // the vault seal
  e.key('key:vault-seal', 'Secrets manager seal key', 'secret-key', { algorithm: 'alg:aes-256-gcm', bits: 256, fingerprint: fp(44), createdAt: '2026-02-01T00:00:00Z' });
  e.use('u:vault-seal', 'secret:vault', 'key:vault-seal', { purpose: 'keyManagement', protects: 'Every secret the platform holds', protectYears: 10 });
  e.say('f:build-cbom', 'u:vault-seal', 'declared', true, at('11-30')); e.say('f:vault', 'key:vault-seal', 'managed', true, at('12-01', '05')); e.say('f:vault', 'key:vault-seal', 'owner', 'platform-security', at('12-01', '05')); e.say('f:vault', 'key:vault-seal', 'lifecycle', true, at('12-01', '05'));
  e.say('f:vault', 'u:vault-seal', 'present', true, at('12-01', '05'));
  return e.d;
}

/* ---------------- Tamago Water: treatment plant ---------------- */
function tamago() {
  const e = env('tamago-water', 'Tamago Water: treatment plant', 'Controllers that will run for twenty years on the firmware signature they shipped with, vendor declarations nothing on site can confirm, and a safety system nobody has looked at.', piv('tamago-water'));
  e.bound([['vendor', 'Vendor support'], ['it', 'Level 4: business network'], ['otdmz', 'Level 3.5: plant perimeter'], ['ops', 'Level 3: operations'], ['control', 'Level 2: supervisory control'], ['field', 'Level 1: controllers'],
    ['dosing', 'Chemical dosing', 'field'], ['filtration', 'Filtration', 'field'], ['sis', 'Safety system', 'field']]);
  e.place('gw:remote', 'Remote access gateway', 'gateway', 'otdmz', 'partner'); e.place('srv:patch', 'Patch relay', 'server', 'otdmz', 'partner');
  e.place('srv:scada', 'SCADA server', 'server', 'ops', 'internal'); e.place('wks:eng', 'Engineering workstation', 'workstation', 'control', 'foothold');
  e.place('hmi:2', 'Operator station 2', 'hmi', 'control', 'internal'); e.place('plc:dosing-1', 'Chlorine dosing controller 1', 'plc', 'dosing', 'isolated');
  e.place('plc:dosing-2', 'Chlorine dosing controller 2', 'plc', 'dosing', 'isolated'); e.place('dev:modem', 'Cellular modem', 'device', 'dosing', 'internet');
  e.place('plc:old-filter', 'Filter bed controller 4 (retired)', 'plc', 'filtration', 'isolated'); e.place('plc:sis', 'Safety controller', 'plc', 'sis', 'isolated');
  e.feed('f:plc-vendor', 'Controller vendor CBOM', 'vendorCbom', 'declared', [look({ boundaries: ['dosing'] }, '2025-03-10T08:00:00Z', 'incomplete_third_party_proprietary_only')]);
  e.feed('f:gw-vendor', 'Gateway vendor CBOM', 'vendorCbom', 'declared', [look({ places: ['gw:remote'] }, at('08-12'), 'incomplete_third_party_only')]);
  e.feed('f:walkdown', 'Plant asset walkdown', 'declaredRecord', 'declared', [look({ boundaries: ['ops', 'control'] }, at('09-30'), 'not_specified')]);
  e.feed('f:config', 'Perimeter configuration audit', 'configurationAudit', 'found', [look({ places: ['gw:remote', 'srv:patch'] }, at('11-15'), 'complete', { states: ['enabled'] })]);
  e.feed('f:passive', 'Passive plant network monitor', 'networkObservation', 'observed', [look({ boundaries: ['ops', 'control'] }, at('11-30')), look({ boundaries: ['dosing'] }, at('11-30'), 'incomplete')]);
  e.feed('f:outside', 'Outside scan of cellular ranges', 'networkObservation', 'observed', [look({ places: ['dev:modem'] }, at('11-22'))]);
  // remote access: sound today, and the plant's remote sessions must stay private for fifteen years
  e.proto('proto:ike', 'IKEv2', 'ike', '2', [], ['alg:ecdhe-p256', 'alg:aes-256-gcm', 'alg:sha-384', 'alg:rsa-2048-sig']);
  e.cert('cert:gw', 'remote.tamagowater.example', { subject: 'CN=remote.tamagowater.example', issuer: 'CN=Gateway Vendor Device CA', notBefore: '2024-01-01T00:00:00Z', notAfter: '2034-01-01T00:00:00Z', signatureAlgorithm: 'alg:rsa-2048-sig', subjectKey: 'key:gw', fingerprint: fp(60) });
  e.key('key:gw', 'Gateway device private key', 'private-key', { algorithm: 'alg:rsa-2048-sig', bits: 2048, fingerprint: fp(61) });
  e.use('u:remote-ike', 'gw:remote', 'proto:ike', { with: ['cert:gw'], purpose: 'transport', protects: 'Vendor and operator remote sessions', protectYears: 15 });
  e.say('f:gw-vendor', 'u:remote-ike', 'declared', true, at('08-12')); e.say('f:config', 'u:remote-ike', 'enabled', true, at('11-15'));
  // firmware on the dosing controllers is verified with a 1024-bit key, for the life of the controller
  e.key('key:fw-verify', 'Controller firmware verification key', 'public-key', { algorithm: 'alg:rsa-1024-sig', bits: 1024, fingerprint: fp(62), createdAt: '2014-07-01T00:00:00Z' });
  e.use('u:plc1-firmware', 'plc:dosing-1', 'key:fw-verify', { purpose: 'integrity', protects: 'What runs on the dosing controller', protectYears: 20 });
  e.use('u:plc2-firmware', 'plc:dosing-2', 'key:fw-verify', { purpose: 'integrity', protects: 'What runs on the dosing controller', protectYears: 20 });
  e.say('f:plc-vendor', 'u:plc1-firmware', 'declared', true, '2025-03-10T08:00:00Z'); e.say('f:plc-vendor', 'u:plc2-firmware', 'declared', true, '2025-03-10T08:00:00Z');
  e.say('f:passive', 'u:plc1-firmware', 'observed', true, at('11-30'), { note: 'firmware download seen during maintenance' });
  // the vendor says the next firmware line uses LMS; nothing on site can tell
  e.key('key:fw-lms', 'Next-generation firmware verification key', 'public-key', { algorithm: 'alg:lms', fingerprint: fp(63) });
  e.use('u:plc2-firmware-lms', 'plc:dosing-2', 'key:fw-lms', { purpose: 'integrity', protects: 'What runs on the dosing controller', protectYears: 20 });
  e.say('f:plc-vendor', 'u:plc2-firmware-lms', 'declared', true, '2025-03-10T08:00:00Z');
  // SCADA to the operator stations: a self-signed certificate that ran out
  e.proto('proto:tls12', 'TLS 1.2', 'tls', '1.2', ['TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256']);
  e.cert('cert:scada', 'scada01 (self-signed)', { subject: 'CN=scada01', issuer: 'CN=scada01', selfSigned: true, notBefore: '2021-10-01T00:00:00Z', notAfter: '2026-10-01T00:00:00Z', signatureAlgorithm: 'alg:rsa-2048-sig', subjectKey: 'key:scada', fingerprint: fp(64) });
  e.key('key:scada', 'SCADA server private key', 'private-key', { algorithm: 'alg:rsa-2048-sig', bits: 2048, fingerprint: fp(65) });
  e.use('u:scada-tls', 'srv:scada', 'proto:tls12', { with: ['cert:scada'], purpose: 'transport', protects: 'Operator commands and process values', protectYears: 5 });
  e.say('f:walkdown', 'u:scada-tls', 'declared', true, at('09-30')); e.say('f:passive', 'u:scada-tls', 'observed', true, at('11-30'));
  e.use('u:hmi-tls', 'hmi:2', 'proto:tls12', { with: ['cert:scada'], purpose: 'transport', protects: 'Operator commands and process values', protectYears: 5 });
  e.say('f:passive', 'u:hmi-tls', 'observed', true, at('11-30'));
  // the cellular modem on the dosing skid answers from the internet with 3DES
  e.proto('proto:tls10-modem', 'TLS 1.0 (modem management)', 'tls', '1.0', ['TLS_RSA_WITH_3DES_EDE_CBC_SHA']);
  e.use('u:modem-mgmt', 'dev:modem', 'proto:tls10-modem', { purpose: 'transport', protects: 'A route to the dosing controllers', protectYears: 15 });
  e.say('f:outside', 'u:modem-mgmt', 'observed', true, at('11-22'), { port: 443 });
  // engineering workstation: project files signed, per the walkdown notes, and never confirmed
  e.key('key:project-signing', 'Controller project signing key', 'private-key', { algorithm: 'alg:ecdsa-p256', bits: 256, fingerprint: fp(66) });
  e.use('u:eng-project-signing', 'wks:eng', 'key:project-signing', { purpose: 'signing', protects: 'Controller logic downloads', protectYears: 20 });
  e.say('f:walkdown', 'u:eng-project-signing', 'declared', true, at('09-30'));
  return e.d;
}

mkdirSync(new URL('./data/', import.meta.url), { recursive: true });
for (const d of [dashi(), miso(), umami(), tamago()]) {
  writeFileSync(new URL('./data/' + d.meta.id + '.json', import.meta.url), JSON.stringify(d, null, 1) + '\n');
  console.log('examples/data/' + d.meta.id + '.json', d.places.length + ' places', d.assets.length + ' assets', d.uses.length + ' uses', d.claims.length + ' claims');
}
