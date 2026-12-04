# Keyoza for language models

Read this once and you can build a dataset, read an analysis and explain a finding. The same data
serves people and models: the page draws what `analyze` returns and nothing else.

## What Keyoza is, in five sentences

Keyoza answers "what cryptography do we depend on, where is it, and how do we know?" It reads one
JSON dataset and collects nothing. The unit is a **use**: an asset in a place for a purpose. Four
kinds of source (declared, found, held, observed) say things about uses as **claims**, and Keyoza
shows where they agree, where they disagree, and where nobody looked. It has no opinion on any
algorithm: every verdict comes from a named, dated **profile** loaded as data.

## The three rules that are easy to break

1. **Absence needs proof.** A missing claim is `unknown`, never `no`. It becomes `no` only when a
   feed has a look over that place with `"aggregate": "complete"` that would have listed the thing.
   Never tell a user "there is no X" from an `unknown`. Say "no feed could tell us".
2. **Four states are four facts.** `declared`, `present`, `enabled`, `observed`. Do not merge them.
   "The library supports 3DES" is `present`. "The server negotiates 3DES" is `observed`.
3. **Never put a secret in a dataset.** A key is a fingerprint, an id, a type, a size and a place.
   No private keys, passwords or tokens, in any field, including `evidence`.

## Building a dataset

Work in this order. Full field list: [INPUT-CONTRACT.md](INPUT-CONTRACT.md).

1. `meta`: `id`, `asOf` (`YYYY-MM-DDTHH:MM:SSZ`, exactly), `profiles` (ids you want loaded).
2. `places`: one per host, service, device or application. Reuse ids from Topoyaki or Koveraage if
   the user has them. Give each a `ring` if exposure is known, with `rings` copied from Koveraage.
3. `feeds`: one per source. Choose `vantage` and `class`. Write `looks` honestly: scope, date, and
   `aggregate`. If the source does not claim to be complete, do not write `complete`. Narrow `types`
   (a certificate inventory lists certificates) and `states` (source analysis proves `present`, not
   `enabled`).
4. `assets`: algorithms first, then keys, certificates, protocols, because later ones refer to
   earlier ones. One algorithm asset per algorithm at a parameter set. Use registry family names
   (`RSASSA-PKCS1`, `ECDH`, `AES`, `SHA-2`, `ML-KEM`, …) and IANA cipher suite names. If you do not
   know a link (a certificate's issuer, a key's algorithm), leave it out: the gap is the finding.
5. `uses`: asset + place, `with` for the certificate a protocol presents, `purpose`, `protects`,
   and `protectYears` when the user knows how long the data must stay protected.
6. `claims`: one per thing a feed said. `value` is `true` or `false`; `owner` takes a name.
7. Run `validate`. Fix every problem; each has a path. Then `analyze`.

A minimal valid dataset that already says something:

```json
{ "keyoza": "1", "meta": { "id": "demo", "asOf": "2026-12-01T12:00:00Z", "profiles": ["nist-sp800-131a-r2", "nist-ir-8547"] },
  "places": [{ "id": "srv:web", "name": "Web server" }],
  "feeds": [{ "id": "f:scan", "class": "networkObservation", "vantage": "observed",
              "looks": [{ "scope": { "places": ["srv:web"] }, "at": "2026-11-30T08:00:00Z", "aggregate": "complete" }] }],
  "assets": [{ "id": "alg:3des", "type": "algorithm", "family": "3DES", "bits": 168 },
             { "id": "proto:tls10", "type": "protocol", "protocol": "tls", "version": "1.0",
               "suites": [{ "name": "TLS_RSA_WITH_3DES_EDE_CBC_SHA", "algorithms": ["alg:3des"] }] }],
  "uses": [{ "id": "u:web-tls", "place": "srv:web", "asset": "proto:tls10", "protectYears": 5 }],
  "claims": [{ "subject": "u:web-tls", "attribute": "observed", "value": true, "feed": "f:scan", "observedAt": "2026-11-30T08:00:00Z" }] }
```

With the two NIST profiles loaded this gives one use of kind `undeclared` (observed, and no
declared feed exists, so `declared` is `unknown`), verdict `disallowed` from `nist-sp800-131a-r2`
rule `tdea-disallowed`.

## Reading an analysis

| Field | Read it as |
|---|---|
| `summary.kinds` | Uses by gap kind. Report in this order: undeclared, unmanaged, unknownLink, unconfirmed, disputed |
| `summary.placeStates.uncovered` | Places nobody looked at. Always report this number. It is a gap in the dataset |
| `summary.coverage` | Coverage cells: `full`, `partial`, `none`, out of places × 4 |
| `findings[]` | Ranked. `on: "use"` has a score; `on: "place"` is an uncovered place, score 0, still a finding |
| `uses[].states.<state>` | `state` (yes, no, unknown, disputed), `proof`, `stale`, who said `yes` and `no`, and `looked`: the feeds whose no is a complete look |
| `uses[].chain[]` | Seven cells in order. `first` is the index of the first weak or unknown one |
| `uses[].kind`, `reason`, `about` | The gap, why, and the asset it is about |
| `uses[].verdict` | `status` now with `profile`, `rule`, `asset`; `atEnd` at the end of `protectYears`; `outlived` true when it gets worse by then; `next` the next change |
| `assets[].verdicts[]` | One per loaded profile: `status`, the profile's own `term`, `source`, `next` |
| `assets[].disagree` | Loaded profiles give this asset different statuses |
| `assets[].falls` | What falls if this asset falls: other assets, uses, places |
| `assets[].managed`, `owner`, `lifecycle` | For keys and certificates |
| `places[].coverage[]` | Per vantage point: `state`, `at`, `stale`, `feeds` |
| `places[].state` | `inventoried`, `empty` (a complete look found nothing), `partial`, `uncovered` |
| `timeline[]` | Dated events in order: `certificateExpires`, `keyExpires`, `retires`. `days` is negative when past |
| `disagreements[]` | Subject, attribute, who said yes and no, whether a person ruled |

## Explaining a finding

Say, in this order: what and where; the gap kind and the reason sentence; which of the four states
are yes, no, unknown and disputed, and who said so; the first weak or unknown link; what the
profiles say, naming the profile, the rule and the profile's own term; what the user can do. Use
`provenance` for the "who said so" part. Wording for every kind, reason and state is in
[`ontology.json`](ontology.json) under `words`.

Example, from the Dashi Labs dataset, use `u:legacy-tls`:

> TLS 1.0 on the legacy reporting VM, which is internet-exposed. **Undeclared**: the outside TLS
> scan observed it on 2026-11-30 and no declaration lists it; no declared feed covers this place, so
> that is "nobody declared it", not "a CBOM says it is absent". The chain is weak at the algorithm
> link: NIST SP 800-131A Rev. 2 disallows two algorithms its cipher suites use, PKCS#1 v1.5 RSA key
> transport after 2023-12-31 (rule `rsa-pkcs1-ke`, Section 6, Table 5, the rule `verdict` names) and
> 3DES encryption after 2023-12-31 (rule `tdea-disallowed`, Section 2, Table 1). Its self-signed
> certificate expired on 2024-06-01, and no feed could say where its private key is kept. It
> protects finance reports that must hold 7 years.

## Mistakes to avoid

- Writing `"aggregate": "complete"` because it makes the picture tidier. It manufactures absence.
- Reading `unlisted` as acceptable. It means no loaded profile has a rule.
- Reading a profile's verdict as Keyoza's. Name the profile, its version and the rule.
- Reporting a verdict without checking which profiles are loaded (`analysis.profiles`). With none
  loaded every verdict is `unlisted`.
- Treating the BSI profile as checked. Its note says it was not checked against the guideline itself.
- Putting key size on the key and expecting a verdict. Rules read `bits` from the algorithm asset.
- Flagging a hybrid key exchange as broken because its classical half retires. Keyoza judges each
  algorithm, not the combination. Say so.
- Making one use for a whole fleet. A use is one place. "400 places" is 400 uses.
- Inventing a link you were not told. An unknown issuer is a finding; a guessed issuer is a lie.
- Carrying any secret, anywhere.

## Operations

```js
Keyoza.engineJS.run({ op: 'validate', dataset })              // { ok, problems: [{ path, message }] }
Keyoza.engineJS.run({ op: 'analyze', dataset })               // the analysis, or { ok: false, problems }
Keyoza.engineJS.run({ op: 'provenance', dataset, subject })   // claims, looks, adjudications, rules
Keyoza.profiles.attach(dataset, { [id]: profile })            // puts loaded profiles into dataset.profiles
Keyoza.cyclonedx.read([{ bom }], { asOf })                    // { dataset, report: { stripped, notes } }
Keyoza.cyclonedx.write(dataset, analysis)                     // { bom, sidecar }
```

The engines read `dataset.profiles`, not `meta.profiles`. Attach profiles before analysing outside
the page. In Node: `require('./src/engine.js')`, `./src/profiles.js`, `./src/cyclonedx.js`.

## A page from a dataset

```html
<div id="app" style="height:100vh"></div>
<script src="https://cdn.jsdelivr.net/gh/cablepull/keyoza@<full-commit-hash>/dist/keyoza.js"></script>
<script>Keyoza.start(document.getElementById('app'), { datasets: [{ title: 'Mine', data: dataset }] });</script>
```

Take the hash from [`releases.json`](releases.json). Deep link:
`#example=<dataset id>&view=<coverage|findings|chains|dependence|lifecycle|profiles|rings|sources>&select=<id>&mode=2d&profiles=<ids>&engine=javascript`.
