---
name: keyoza
description: Build, validate, read and explain a Keyoza dataset, a cryptography bill of materials (CBOM) reconciled across what is declared, found, held and observed. Use when someone asks what cryptography a system depends on, where a key, certificate, algorithm or protocol is used, whether a CBOM is complete, what a NIST, CNSA or BSI profile says about their cryptography, what expires or is retired next, what falls if a key or issuer falls, or wants a CycloneDX CBOM read, merged or drawn.
---

# Keyoza

Keyoza is a front end. It reads one JSON dataset and draws it. It does not scan, hold keys or test
cryptography. Your job with it is one of four: build a dataset from what the user has, read an
analysis back to them, explain one finding, or turn CycloneDX CBOMs into a dataset and back.

Copyright (c) 2026 Mehmet Yilmaz. PolyForm Noncommercial License 1.0.0.

## Three rules. Break none.

1. **Absence needs proof.** No claim means `unknown`. It is `no` only when a feed's look over that
   place is `"aggregate": "complete"` and would have listed the thing. Never say "there is no X"
   from an `unknown`; say "no feed could tell us". Never write `complete` for a source that did not
   say it was.
2. **Four states, four facts.** `declared` (a CBOM or record lists it), `present` (it is in the
   code, binary or on disk), `enabled` (configuration turns it on), `observed` (seen in use). Keep
   them apart in the data and in what you say.
3. **No secrets.** Keys are known by fingerprint, id, type, size and place. No private keys,
   passwords or tokens in any field, `evidence` included. The validator rejects them.

And one about judgment: **Keyoza has no opinion on any algorithm, and neither do you while using
it.** A verdict is a rule in a loaded profile. Name the profile, its version, the rule and the
profile's own term. `unlisted` means no loaded profile speaks; it is not approval.

## Vocabulary you need

| Word | Meaning |
|---|---|
| place | where cryptography lives: host, service, device, application |
| asset | `algorithm`, `protocol`, `certificate` or `key` (CycloneDX related crypto material) |
| use | an asset in a place for a purpose. The unit of everything |
| feed | one source, with a `vantage`: `declared`, `found`, `held`, `observed` |
| look | where a feed looked, when, and its CycloneDX `aggregate` |
| claim | one feed saying one thing about one use, key or certificate |
| chain | seven links of a use: protocol, suite, algorithm, key, certificate, issuer, store |
| kind | the gap: `undeclared`, `unmanaged`, `unknownLink`, `unconfirmed`, `disputed`, `inventoried` |
| profile | a published policy document as dated rules: `acceptable`, `deprecated`, `legacy`, `disallowed` |

Every word and its sentence: `docs/ontology.json`.

## Build a dataset

This section is enough on its own. Copy the example, keep its shapes, change its content.

```json
{
  "keyoza": "1",
  "meta": { "id": "shop", "title": "Shop", "asOf": "2026-12-01T12:00:00Z", "staleDays": 30, "horizonDays": 365,
            "profiles": ["nist-sp800-131a-r2", "nist-ir-8547"] },
  "rings": [ { "id": "internet", "name": "Internet", "rank": 0 }, { "id": "internal", "name": "Internal servers only", "rank": 3 } ],
  "boundaries": [ { "id": "dmz", "name": "Perimeter" }, { "id": "dc", "name": "Datacenter" } ],
  "places": [
    { "id": "srv:web", "name": "Web server", "type": "server", "boundary": "dmz", "ring": "internet", "ref": "srv:web" },
    { "id": "srv:db", "name": "Database", "type": "server", "boundary": "dc", "ring": "internal" }
  ],
  "feeds": [
    { "id": "f:cbom", "name": "Build CBOM", "class": "buildCbom", "vantage": "declared",
      "looks": [ { "scope": { "places": ["srv:web"] }, "at": "2026-11-28T00:00:00Z", "aggregate": "complete" } ] },
    { "id": "f:scan", "name": "Outside TLS scan", "class": "networkObservation", "vantage": "observed",
      "looks": [ { "scope": { "boundaries": ["dmz"] }, "at": "2026-11-30T00:00:00Z", "aggregate": "complete", "types": ["protocol"] } ] },
    { "id": "f:kms", "name": "Key service inventory", "class": "keyManagement", "vantage": "held",
      "looks": [ { "scope": { "all": true }, "at": "2026-12-01T00:00:00Z", "aggregate": "complete", "types": ["key"] } ] }
  ],
  "assets": [
    { "id": "alg:aes-256-gcm", "type": "algorithm", "name": "AES-256-GCM", "family": "AES", "primitive": "ae", "bits": 256, "mode": "gcm" },
    { "id": "alg:sha-384", "type": "algorithm", "name": "SHA-384", "family": "SHA-2", "primitive": "hash", "parameterSet": "SHA-384", "bits": 384 },
    { "id": "alg:rsa-2048", "type": "algorithm", "name": "RSA-PKCS1-1.5-SHA-256-2048", "family": "RSASSA-PKCS1", "primitive": "signature", "bits": 2048 },
    { "id": "key:web", "type": "key", "name": "Web TLS private key", "material": "private-key", "algorithm": "alg:rsa-2048", "bits": 2048,
      "fingerprint": "EXAMPLE-0001", "createdAt": "2026-01-01T00:00:00Z", "expiresAt": "2027-01-15T00:00:00Z" },
    { "id": "cert:web", "type": "certificate", "name": "www.shop.example", "subject": "CN=www.shop.example", "issuer": "CN=Some CA",
      "notBefore": "2026-01-01T00:00:00Z", "notAfter": "2027-01-15T00:00:00Z", "signatureAlgorithm": "alg:rsa-2048", "subjectKey": "key:web" },
    { "id": "proto:tls13", "type": "protocol", "name": "TLS 1.3", "protocol": "tls", "version": "1.3",
      "suites": [ { "name": "TLS_AES_256_GCM_SHA384", "algorithms": ["alg:aes-256-gcm", "alg:sha-384"] } ] }
  ],
  "uses": [
    { "id": "u:web-tls", "place": "srv:web", "asset": "proto:tls13", "with": ["cert:web"],
      "purpose": "transport", "protects": "Customer sessions", "protectYears": 5 }
  ],
  "claims": [
    { "subject": "u:web-tls", "attribute": "declared", "value": true, "feed": "f:cbom", "observedAt": "2026-11-28T00:00:00Z" },
    { "subject": "u:web-tls", "attribute": "observed", "value": true, "feed": "f:scan", "observedAt": "2026-11-30T00:00:00Z", "evidence": { "port": 443 } },
    { "subject": "key:web", "attribute": "managed", "value": true, "feed": "f:kms", "observedAt": "2026-12-01T00:00:00Z" },
    { "subject": "key:web", "attribute": "owner", "value": "web-team", "feed": "f:kms", "observedAt": "2026-12-01T00:00:00Z" },
    { "subject": "key:web", "attribute": "lifecycle", "value": true, "feed": "f:kms", "observedAt": "2026-12-01T00:00:00Z" }
  ],
  "adjudications": []
}
```

What this example gives: `u:web-tls` is `unknownLink` with reason `issuerUnknown`, because
`cert:web` has neither `issuerCert` nor `selfSigned`. `srv:db` is `empty`: the key service looked
completely and holds nothing there. That is a finding about keys and says nothing about protocols.

### The shapes, exactly

- `keyoza` is the string `"1"`. Required: `keyoza`, `meta.id`, `meta.asOf`, `places`, `feeds`, `assets`.
- Every timestamp is `YYYY-MM-DDTHH:MM:SSZ`. If you only have a date, use `T00:00:00Z`.
- Ids are free strings, unique in their list, and never shared between a place, an asset and a use.
  Prefixes such as `alg:`, `key:`, `cert:`, `proto:`, `u:`, `f:` are a habit, not a rule.
- `place.ring` must be an id in `rings`; `place.boundary` an id in `boundaries`. Both are optional.
  Leave them out if you have none. `rank` 0 is the most exposed. Koveraage's network rings are
  `internet` 0, `partner` 1, `foothold` 2, `internal` 3, `isolated` 4.
- `feed.vantage` is one of `declared`, `found`, `held`, `observed`. `feed.class` is one of:
  `vendorCbom`, `buildCbom`, `sbom`, `declaredRecord` (declared); `sourceAnalysis`,
  `binaryAnalysis`, `filesystemDiscovery`, `configurationAudit` (found); `keyManagement`, `hsm`,
  `certificateAuthority`, `certificateInventory`, `secretStore` (held); `networkObservation`,
  `runtimeInstrumentation` (observed).
- A **look** is an object in `feed.looks`: `scope`, `at`, `aggregate`, and optionally `types` and
  `states`. They go on the look, not on the feed.
  - `scope` is one of `{ "all": true }`, `{ "places": [ids] }`, `{ "boundaries": [ids] }`.
  - `aggregate` is a CycloneDX value: `complete`, `incomplete`, `incomplete_first_party_only`,
    `incomplete_third_party_only`, `unknown`, `not_specified` (and four finer `incomplete_*` ones).
  - `types`: which of `algorithm`, `certificate`, `protocol`, `key` the look would have listed.
    Left out, it means all four. It is matched against the type of the use's `asset`, or of the
    key or certificate a claim is about.
  - `states`: which of `declared`, `present`, `enabled`, `observed`, `managed`, `owner`,
    `lifecycle` it would have listed. Left out, a declared feed speaks for `declared`; found for
    `present` and `enabled`; held for `managed`, `owner`, `lifecycle`; observed for `observed`.
- **Assets.** `type` is `algorithm`, `protocol`, `certificate` or `key`.
  - algorithm: `family` (required), `primitive` (CycloneDX: `ae`, `block-cipher`, `stream-cipher`,
    `hash`, `mac`, `signature`, `pke`, `kem`, `key-agree`, `kdf`, `xof`, `drbg`, `key-wrap`,
    `combiner`, `other`, `unknown`), `parameterSet`, `bits`, `mode`, `curve`. `bits` is
    optional: the modulus length for RSA and finite-field Diffie-Hellman, the curve size for
    elliptic curves, the key length for ciphers and MACs, the digest length for hashes.
  - protocol: `protocol` (required: `tls`, `ssh`, `ipsec`, `ike`, `dtls`, `quic`, …), `version`,
    `suites: [{ "name", "algorithms": [algorithm ids] }]`, `algorithms: [algorithm ids]`. A cipher
    suite is not an asset; it lives in the protocol's `suites`.
  - certificate: `notBefore`, `notAfter`, `signatureAlgorithm` (an algorithm id), `subjectKey` (a
    key id), `issuerCert` (a certificate id) or `selfSigned: true`; `subject`, `issuer`, `serial`,
    `fingerprint` are shown, not analysed.
  - key: `material` (required), `algorithm` (an algorithm id), `bits`, `fingerprint`, `createdAt`,
    `expiresAt`, `securedBy`. `material` is a CycloneDX type: `private-key`, `public-key`,
    `secret-key`, `key`, `password`, `credential`, `token`, `shared-secret`, `seed`, `digest`,
    `signature`, `ciphertext`, `nonce`, `salt`, `initialization-vector`, `tag`, `additional-data`,
    `other`, `unknown`. Never a `value` for secret material.
  - Family names are the CycloneDX registry's. The common ones: `AES`, `3DES`, `DES`, `RC4`,
    `ChaCha20`, `SHA-1`, `SHA-2`, `SHA-3`, `MD5`, `HMAC`, `RSASSA-PKCS1`, `RSASSA-PSS` (RSA
    signatures), `RSAES-PKCS1`, `RSAES-OAEP` (RSA encryption and key transport), `ECDSA`, `EdDSA`,
    `DSA`, `ECDH` (including x25519), `FFDH`, `ML-KEM`, `ML-DSA`, `SLH-DSA`, `LMS`, `XMSS`. There is
    no family called `RSA`. A `TLS_RSA_WITH_…` suite uses `RSAES-PKCS1` for key exchange.
  - If a source does not tell you a link or a size, leave it out. Do not guess it.
- **Uses.** `id`, `place` and `asset` are required. `with` is an array of asset ids: the
  certificate a protocol presents, a second algorithm. `purpose` and `protects` are free text.
  `protectYears` is a whole number.
- **Claims.** `subject` is a use id, or the id of a key or certificate. `value` is JSON `true` or
  `false`, never `"yes"`.
  - about a use: `attribute` is `declared`, `present`, `enabled` or `observed`.
  - about a key or certificate: `managed` or `lifecycle` (`true` or `false`), or `owner` (a name).
  - Do not write a `false` claim to stand for silence. A complete look that does not list the
    thing already counts as no. Write `false` only when the source itself says no.
- **Profiles that ship**, by id: `nist-sp800-131a-r2`, `nist-ir-8547`, `nsa-cnsa-2.0`,
  `bsi-tr-02102-1`. Rules match on an algorithm's `family`, `bits`, `parameterSet`, `mode`,
  `primitive` and on a protocol's `protocol` and `version`. They do not read cipher suite names.
  None of the four has a rule about a protocol version, so TLS 1.0 itself is `unlisted`; its
  algorithms carry the verdict.

### What the engine will do with it

- **Kind of a use, first match wins:** `undeclared` (present, enabled or observed, and `declared`
  is not yes) → `unmanaged` (one of its own secret keys or certificates has `managed`, `owner` or
  `lifecycle` equal to no) → `unknownLink` (a chain link is unknown) → `unconfirmed` (none of
  present, enabled, observed is yes) → `disputed` → `inventoried`.
- **Reasons**, by kind. `undeclared`: `inUseNotDeclared`, `presentNotDeclared`. `unmanaged`:
  `outsideStore`, `noOwner`, `noLifecycle`. `unknownLink`: `suitesUnknown`, `algorithmUnknown`,
  `keyUnknown`, `validityUnknown`, `issuerUnknown`, `keyLocationUnknown`, `storeDisputed`.
  `unconfirmed`: `declaredNotFound`, `nothingCouldConfirm`, `noClaims`. `disputed`:
  `sourcesDisagree`. When several links are unknown, the reason is the first in chain order:
  protocol, suite, algorithm, key, certificate, issuer, store. The others are still in `chain`.
- **Unknown links:** a protocol with no suites and no algorithms; a key with no `algorithm`; a
  certificate with no `signatureAlgorithm`, no `subjectKey`, no `notAfter`, or neither `issuerCert`
  nor `selfSigned`; a secret key whose `managed` is unknown (no held feed could say).
- **`unmanaged` needs a no, not an unknown.** A key service with a complete look over the place
  that does not claim the key gives `managed: no` (reason `outsideStore`). No held feed at all
  gives `managed: unknown`, which is an unknown link (`keyLocationUnknown`), not `unmanaged`.
- **Place states:** `inventoried` (a use is recorded there), `empty` (no use, and some complete
  look covers it), `partial` (no use, only incomplete looks), `uncovered` (no look at all). A
  complete look of one kind, such as a key inventory, makes a place `empty` and leaves the other
  three coverage cells at `none`. Say both.
- **Findings** list every use with a score above 0, and every `uncovered` place with score 0.
- **Score:** `(kind weight + verdict weight + 2 if enabled or observed) × ring weight + longevity`.
  Kind: undeclared 10, unmanaged 8, unknownLink 7, unconfirmed 4, disputed 2. Verdict: disallowed
  6, legacy 4, deprecated 3, taking the larger of now and (at the end of `protectYears`, minus 2).
  Ring rank 0 to 4: 5, 4, 3, 2, 1; no ring: 3. Longevity: 3, 2, 1 for 10, 5, 1 years or more.
- Only the first kind that matches is reported. A use that is `unmanaged` may also be unconfirmed;
  read its four states and say so.
- `staleDays` defaults to 30 and `horizonDays` to 365; both live in `meta`. A stale answer keeps
  its value and is marked `stale`.

### Running it

```js
const E = require('./src/engine.js'), P = require('./src/profiles.js');
const library = Object.fromEntries(fs.readdirSync('profiles').map((f) => { const p = JSON.parse(fs.readFileSync('profiles/' + f)); return [p.id, p]; }));
const ds = P.attach(dataset, library).dataset;      // the engines read dataset.profiles
const problems = E.validate(ds);                     // [] or [{ path, message }]
const analysis = E.analyze(ds);
```

Field-by-field reference: `docs/INPUT-CONTRACT.md`.

## Read an analysis to someone

Lead with what is not known, then what is wrong, then what is fine:

1. `summary.placeStates.uncovered` and `summary.coverage.none`: where nobody looked.
2. `findings`, top down. For each: the place, the cryptography, `kind`, `reason`, `verdict`.
3. `summary.outlived`: uses that must stay protected past the date a profile retires their algorithm.
4. `timeline`: what has expired (`days < 0`) and what expires inside `horizonDays`.
5. `disagreements`, and assets with `disagree: true` (profiles disagree).
6. Then the count of `inventoried` uses.

## Explain one finding

Use `provenance` for who said what. Give: what and where; the kind and its reason; each of the four
states with who said so; the first weak or unknown link (`chain[first]`); the verdict with profile,
rule, term and source; `atEnd` and `next` if the use has `protectYears`; one concrete next step.

Next steps by kind:

| Kind | What to do |
|---|---|
| `undeclared` | Get it into a CBOM or record, or find out why it is running |
| `unmanaged` | Move the key into a managed store; name an owner; start a rotation record |
| `unknownLink` | Find the feed that knows the missing link; `about` names the asset |
| `unconfirmed` | Point a found or observed feed at the place, or correct the declaration |
| `disputed` | Reproduce it by hand and add an adjudication with a note |
| uncovered place | Get any vantage point to look there. Until then nothing is known |

## Answer "what falls if this falls?"

`assets[].falls` for the algorithm, key or issuing certificate: `places`, `uses`, `assets`. In the
page: select it and open Dependence. Deep link: `#example=<id>&view=dependence&select=<asset id>`.

## CycloneDX

```js
const C = require('./src/cyclonedx.js');
const { dataset, report } = C.read([{ bom, feed: { id: 'f:build', class: 'buildCbom', vantage: 'declared' } }], { asOf });
// report.stripped: secret values dropped, each with a JSON pointer. Tell the user.
const { bom: merged, sidecar } = C.write(dataset, E.analyze(dataset));
```

One BOM is one feed looking at one place. The BOM's `compositions[].aggregate` becomes the look's
`aggregate`; a BOM with none is `not_specified` and proves no absence. Mapping: `docs/CYCLONEDX.md`.

## Mistakes that change the answer

- `complete` written to tidy the picture. It manufactures absence.
- `unlisted` read as fine.
- A verdict quoted without checking `analysis.profiles`. No profiles loaded, no verdicts.
- The BSI profile treated as checked. Its `note` says it is not.
- Key size put on the key. Rules read the algorithm asset's `bits`.
- A hybrid key exchange called broken because its classical half retires. Keyoza judges each
  algorithm, not the combination; say that.
- One use standing for a fleet.
- A guessed issuer, owner or algorithm. Leave it out and let the gap show.
- A feed with no `types` whose silence then counts against assets it never lists.

## Make a page

```html
<div id="app" style="height:100vh"></div>
<script src="https://cdn.jsdelivr.net/gh/cablepull/keyoza@<full-commit-hash>/dist/keyoza.js"></script>
<script>Keyoza.start(document.getElementById('app'), { datasets: [{ title: 'Mine', data: dataset }] });</script>
```

Hash from `docs/releases.json`. For no network at all, use `dist/keyoza.html` and open a dataset
from the Sources view. Views: `coverage`, `findings`, `chains`, `dependence`, `lifecycle`,
`profiles`, `rings`, `sources`.
