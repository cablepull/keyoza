# Ontology

Every concept and vocabulary in Keyoza. The words and sentences in the tables are taken from the
code (`src/engine.js` and `src/text.js`); `node tools/ontology.mjs --check` fails if the code has a
word this page lacks. The machine-readable copy is [`ontology.json`](ontology.json), written from
the code by `build.mjs` on every build.

## Concepts

| Concept | What it is | In the dataset |
|---|---|---|
| Place | Where cryptography lives: a host, a service, a device, an application | `places[]` |
| Boundary | A grouping of places; a look can reach everything inside one | `boundaries[]` |
| Ring | How exposed a place is. Taken from Koveraage; rank 0 is the most exposed | `rings[]`, `place.ring` |
| Asset | A cryptographic asset, typed as CycloneDX types them | `assets[]` |
| Use | An asset in a place for a purpose. The unit of analysis | `uses[]` |
| Chain | What a use rests on, read as seven links in a fixed order | computed: `use.chain` |
| Feed | One source of information, described by class and vantage point | `feeds[]` |
| Vantage point | The side a feed sees from: declared, found, held or observed | `feed.vantage` |
| Look | Where a feed looked, when, and how completely | `feed.looks[]` |
| Claim | One thing one feed said about one subject at one time | `claims[]` |
| Adjudication | A person's ruling where sources disagree | `adjudications[]` |
| Coverage | For a place and a vantage point: did anyone look, and completely? | computed: `place.coverage` |
| Profile | A published policy document restated as dated rules | `profiles[]`, modules in `profiles/` |
| Verdict | What a profile says about an algorithm or protocol at a date | computed: `asset.verdicts`, `use.verdict` |
| Finding | A use with a gap or a verdict, or a place nobody looked at, ranked | computed: `findings` |
| Provenance | Every claim, look, ruling and rule that bears on one subject | the `provenance` operation |

## Asset types

Follow CycloneDX `assetType`. `key` is CycloneDX `related-crypto-material`.

| Type | Rests on |
|---|---|
| `algorithm` | nothing |
| `protocol` | the algorithms of its suites, and its own algorithms |
| `certificate` | its signature algorithm, its subject key, its issuer |
| `key` | its algorithm, and what secures it |

## Vantage points

| Vantage | Name | Meaning | Speaks for |
|---|---|---|---|
| `declared` | Declared | What vendors and build pipelines say is there: CBOMs, SBOMs, records. | `declared` |
| `found` | Found | What analysis of source, binaries, file systems, keystores and configuration turned up. | `present`, `enabled` |
| `held` | Held | What key services, signing modules, certificate authorities and secret stores keep. | `managed`, `owner`, `lifecycle` |
| `observed` | Observed | What was seen in use: handshakes on the wire, calls at run time. | `observed` |

Feed classes: `vendorCbom`, `buildCbom`, `sbom`, `sourceAnalysis`, `binaryAnalysis`, `filesystemDiscovery`, `configurationAudit`, `keyManagement`, `hsm`, `certificateAuthority`, `certificateInventory`, `secretStore`, `networkObservation`, `runtimeInstrumentation`, `declaredRecord`.

## The four states of a use

| State | Name | Meaning |
|---|---|---|
| `declared` | Declared | A declaration lists this use. |
| `present` | Present | The cryptography is there: in the code, the binary or on disk. |
| `enabled` | Enabled | Configuration turns it on. |
| `observed` | Observed in use | It was seen being used. |

## How a key or certificate is kept

| Attribute | Name | Meaning |
|---|---|---|
| `managed` | In a managed store | A key service, signing module or certificate authority keeps it. |
| `owner` | Owner | Someone is named as answerable for it. |
| `lifecycle` | Lifecycle record | Its rotation, expiry and revocation are tracked. |

## Answers and their proof

| Answer | Shown as |
|---|---|
| `yes` | Yes |
| `no` | No |
| `unknown` | No feed could tell us |
| `disputed` | Sources disagree |

| Proof | Meaning |
|---|---|
| `(empty)` | sources disagree |
| `reported` | a source says so |
| `looked` | a look that claims to be complete did not list it |
| `noFeed` | no feed covers this, so nothing is known |
| `adjudicated` | a person ruled on it |

## Completeness of a look

The CycloneDX `aggregate` values, verbatim: `complete`, `incomplete`, `incomplete_first_party_only`, `incomplete_first_party_proprietary_only`, `incomplete_first_party_opensource_only`, `incomplete_third_party_only`, `incomplete_third_party_proprietary_only`, `incomplete_third_party_opensource_only`, `unknown`, `not_specified`. Only `complete` turns silence into absence.

## Coverage of a place by a vantage point

| Coverage | Name | Meaning |
|---|---|---|
| `full` | Looked, completely | At least one feed from this vantage point looked here and says its look was complete. Only then does silence mean absence. |
| `partial` | Looked, not completely | A feed from this vantage point looked here and does not claim to have seen everything. |
| `none` | Nobody looked | No feed from this vantage point covers this place. Nothing is known, and that is not the same as nothing being there. |

## Place states

| State | Name | Meaning |
|---|---|---|
| `uncovered` | Uncovered | No vantage point looked here at all. This is a gap in the dataset, not a clean result. |
| `partial` | Partly looked at | Someone looked, not completely, and recorded nothing. |
| `empty` | Looked, nothing found | A complete look found no cryptography here. That is a finding. |
| `inventoried` | Inventoried | Cryptography is recorded here. |

## The chain

| Link | Name | Meaning |
|---|---|---|
| `protocol` | Protocol | The protocol and its version. |
| `suite` | Cipher suite | The suites or algorithms the protocol is set to use. |
| `algorithm` | Algorithms | Every algorithm the use rests on. |
| `key` | Keys | The keys involved. |
| `certificate` | Certificate | The certificates presented. |
| `issuer` | Issuer | Who issued each certificate. |
| `store` | Key location | Where each secret key is kept. |

| Cell | Meaning |
|---|---|
| `yes` | known and sound |
| `weak` | known and weak |
| `unknown` | nobody reports it |
| `na` | does not apply |

## Gap kinds, most serious first

| Kind | Weight | Name | Meaning |
|---|---|---|---|
| `undeclared` | 10 | Undeclared | Present or in use, and no declaration lists it. |
| `unmanaged` | 8 | Unmanaged | Key material or a certificate outside any managed store, or with no owner or no lifecycle record. |
| `unknownLink` | 7 | Unknown link | A link in the chain of dependence that nobody reports. |
| `unconfirmed` | 4 | Unconfirmed | Declared, and never found or observed. |
| `disputed` | 2 | Disputed | Sources disagree about it and nobody has ruled. |
| `inventoried` | 0 | Inventoried | Declared, confirmed, and every link of its chain is known. |
| `uncovered` | 0 | Uncovered place | No vantage point looked here. A kind of place, not of use. |

## Reasons

| Reason | Sentence |
|---|---|
| `inUseNotDeclared` | It is enabled or was observed in use, and no declaration lists it. |
| `presentNotDeclared` | It is present, and no declaration lists it. |
| `outsideStore` | A key store that looked completely does not hold this key. |
| `noOwner` | A source that would name an owner names none. |
| `noLifecycle` | No rotation, expiry or revocation record is kept for it. |
| `suitesUnknown` | The protocol is known and nobody reports which cipher suites or algorithms it uses. |
| `algorithmUnknown` | Nobody reports the algorithm of a key or the signature algorithm of a certificate. |
| `keyUnknown` | Nobody reports the key a certificate certifies. |
| `validityUnknown` | Nobody reports when a certificate expires. |
| `issuerUnknown` | Nobody reports who issued a certificate, and it is not marked self-signed. |
| `keyLocationUnknown` | No feed could say where the key is kept. |
| `storeDisputed` | Sources disagree about whether the key is in a managed store. |
| `expired` | It has expired. |
| `declaredNotFound` | It is declared, and a source that looked for it did not find it. |
| `nothingCouldConfirm` | It is declared, and no feed is placed to confirm it. |
| `noClaims` | Nothing has been said about it at all. |
| `sourcesDisagree` | Sources disagree and nobody has ruled. |
| `deprecated` | A profile calls it deprecated. |
| `legacy` | A profile allows it for legacy use only. |
| `disallowed` | A profile disallows it. |

## Verdict statuses, least to most severe

| Status | Weight | Name | Meaning |
|---|---|---|---|
| `acceptable` | 0 | Acceptable | A loaded profile approves it. |
| `deprecated` | 3 | Deprecated | A loaded profile says it may be used with accepted risk, or no longer recommends it. |
| `legacy` | 4 | Legacy use | A loaded profile allows it only to process what is already protected. |
| `disallowed` | 6 | Disallowed | A loaded profile no longer allows it. |
| `unlisted` | 0 | Unlisted | No loaded profile speaks about it. That is not approval. |

## Key material

CycloneDX related crypto material types: `private-key`, `public-key`, `secret-key`, `key`, `ciphertext`, `signature`, `digest`, `initialization-vector`, `nonce`, `seed`, `salt`, `shared-secret`, `tag`, `additional-data`, `password`, `credential`, `token`, `other`, `unknown`.

Not secret, and so allowed to carry a value: `public-key`, `ciphertext`, `signature`, `digest`, `initialization-vector`, `nonce`, `salt`, `tag`, `additional-data`. Everything else is treated as secret.

Field names the validator treats as secrets, in any letter case: `password`, `passphrase`, `secret`, `privatekey`, `private_key`, `token`, `apikey`, `api_key`, `secretvalue`.

## Ranking

`score = (kind weight + verdict weight + 2 if enabled or observed) × ring weight + longevity`, and 0 when the kind weight and verdict weight are both 0.

- Verdict weight: the larger of the status weight now, and the status weight at the end of the protection period minus 2.
- Ring weight by rank 0 to 4 and beyond: 5, 4, 3, 2, 1. A place with no ring: 3.
- Longevity: 3 for at least 10 years of protection, 2 for at least 5, 1 for at least 1.

## Timeline events

| Event | Meaning |
|---|---|
| `certificateExpires` | certificate expires |
| `keyExpires` | key expires |
| `retires` | profile verdict changes |

## Names that are not Keyoza's

| Names | Reference |
|---|---|
| Asset types, crypto properties, material types, protocol types, aggregate values | CycloneDX 1.7 JSON schema |
| Algorithm families, primitives, curves | CycloneDX cryptography registry (`registry/algorithms.json` is built from it) |
| Cipher suites | IANA TLS Cipher Suites registry (`tools/cipher-suites.json`) |
| Exposure rings | Koveraage core rings, network axis |
| Verdict terms | Each profile's own document; see the `term` and `source` of each rule |

What was checked against what is in [VERIFICATION.md](VERIFICATION.md).
