# The input contract, version 1

Keyoza reads one JSON document. It collects, stores and queries nothing else. The schema is
[`dataset.schema.json`](dataset.schema.json), generated from the engine's vocabulary by
`tools/schema.mjs`. The schema checks shape. The validator in both engines also checks that every id
that is referred to exists, that links point at the right type of asset, and that nothing in the
dataset looks like a secret. It reports every problem at once, each with a path, and nothing is
drawn until there are none.

```json
{
  "keyoza": "1",
  "meta": { "id": "mine", "asOf": "2026-12-01T12:00:00Z", "profiles": ["nist-ir-8547"] },
  "rings": [], "boundaries": [], "places": [], "feeds": [], "assets": [],
  "uses": [], "claims": [], "adjudications": [], "profiles": []
}
```

Required: `keyoza`, `meta.id`, `meta.asOf`, `places`, `feeds`, `assets`. Every timestamp is UTC to
the second, exactly `YYYY-MM-DDTHH:MM:SSZ`. Ids must be unique within their list, and no id may be
shared between a place, an asset and a use, because a claim names its subject by id alone.

## meta

| Field | Meaning |
|---|---|
| `id`, `title`, `description`, `disclaimer` | Identity and words for the page |
| `asOf` | The date the dataset describes. Expiry, staleness and profile dates are all read against it |
| `staleDays` | A claim or look older than this is stale. Default 30 |
| `horizonDays` | How far ahead "expiring" looks. Default 365 |
| `profiles` | Ids of the policy profiles to load. The page attaches the modules into `profiles` |
| `pivots` | Link templates to other tools: `{ family, on: "place" or "asset", label, template }`, with `{ref}` replaced |

## rings, boundaries, places

- `rings`: `{ id, name, rank }`. Rank 0 is the most exposed. Copy them from Koveraage; Keyoza defines none.
- `boundaries`: `{ id, name, parent }`. A look's scope can name a boundary and reach everything inside it.
- `places`: `{ id, name, type, boundary, ring, ref }`. Where cryptography lives: a host, a service, a
  device, an application. `ref` is the id of the same thing in Topoyaki or Koveraage.

## feeds and looks

A feed is one source, described by class and vantage point, never by vendor.

| Vantage | Speaks for | Classes |
|---|---|---|
| `declared` | `declared` | `vendorCbom`, `buildCbom`, `sbom`, `declaredRecord` |
| `found` | `present`, `enabled` | `sourceAnalysis`, `binaryAnalysis`, `filesystemDiscovery`, `configurationAudit` |
| `held` | `managed`, `owner`, `lifecycle` | `keyManagement`, `hsm`, `certificateAuthority`, `certificateInventory`, `secretStore` |
| `observed` | `observed` | `networkObservation`, `runtimeInstrumentation` |

Any class may be used with any vantage point; the table is the usual pairing.

A feed's `looks` say where it looked, when, and how completely:

```json
{ "scope": { "boundaries": ["dmz"] }, "at": "2026-11-28T08:00:00Z", "aggregate": "complete",
  "states": ["observed"], "types": ["protocol"] }
```

- `scope`: `{ "all": true }`, `{ "boundaries": [...] }` or `{ "places": [...] }`.
- `aggregate`: a CycloneDX aggregate value, as CycloneDX defines it. **Only `complete` turns silence
  into absence.** Any other value means the feed looked and does not claim to have seen everything.
- `states`: what the look would have listed. Absent means what the vantage point speaks for.
- `types`: the asset types the look would have listed. Absent means all. A certificate inventory
  should say `["certificate"]`, or its silence about keys will count as absence of keys.

## assets

Four types, following CycloneDX `assetType`. `key` is CycloneDX related crypto material.

| Type | Required | Fields the engines read |
|---|---|---|
| `algorithm` | `family` | `primitive`, `parameterSet`, `bits`, `mode`, `curve` |
| `protocol` | `protocol` | `version`, `suites: [{ name, algorithms }]`, `algorithms` |
| `certificate` | | `notBefore`, `notAfter`, `signatureAlgorithm`, `subjectKey`, `issuerCert`, `selfSigned` |
| `key` | `material` | `bits`, `algorithm`, `securedBy`, `createdAt`, `activatedAt`, `expiresAt` |

All may carry `name`, `ref`, `oid`, `fingerprint`, and `cdx`, the CycloneDX component the asset was
read from. `subject`, `issuer` and `serial` on a certificate are shown and not analysed.

- An **algorithm asset is an algorithm at a parameter set**. `RSA-2048` and `RSA-1024` are two assets.
  Profile rules read `family` and `bits` from the algorithm asset, so a key's size for a verdict is
  its algorithm's `bits`.
- `family`, `primitive` and `curve` are names from the CycloneDX cryptography registry. Cipher suite
  names are IANA's. `material` is a CycloneDX related crypto material type.
- **A key never carries its material.** `value` is accepted only for material that is not secret:
  public-key, ciphertext, signature, digest, initialization-vector, nonce, salt, tag, additional-data.

## uses

```json
{ "id": "u:edge-tls", "place": "lb:edge", "asset": "proto:tls13", "with": ["cert:edge"],
  "purpose": "transport", "protects": "Customer sessions", "protectYears": 1 }
```

A use is an asset in a place for a purpose. `with` names other assets the use involves.
`protectYears` is how long what it protects must stay protected; profiles are evaluated again at
the end of that period.

## claims and adjudications

```json
{ "subject": "u:edge-tls", "attribute": "observed", "value": true, "feed": "f:scan",
  "observedAt": "2026-11-30T08:00:00Z", "evidence": { "port": 443 } }
```

| Subject | Attributes | Value |
|---|---|---|
| a use | `declared`, `present`, `enabled`, `observed` | `true` or `false` |
| a key or certificate | `managed`, `lifecycle` | `true` or `false` |
| a key or certificate | `owner` | the owner's name |

`evidence` is carried through untouched and shown. It must not hold a secret. An adjudication has
`author`, `decidedAt` and `note` in place of `feed`, `observedAt` and `evidence`; the newest one for
a subject and attribute sets the answer.

## profiles

A profile is a published document restated as rules. See [adr/0006](adr/0006-verdicts-come-from-profiles.md)
and the four in [`profiles/`](profiles/).

```json
{ "id": "nist-ir-8547", "name": "NIST IR 8547", "version": "Final", "published": "2026-10-27",
  "checkedAt": "2026-12-03", "checkedAgainst": "https://…",
  "rules": [ { "id": "sig-deprecated", "status": "deprecated", "term": "deprecated after 2030",
               "source": "Section 4.1.1, Table 2", "from": "2031-01-01T00:00:00Z", "until": "2036-01-01T00:00:00Z",
               "match": { "families": ["ECDSA", "EdDSA"] } } ] }
```

`match` needs at least one of `type`, `families`, `primitives`, `protocols`, `versions`,
`parameterSets`, `modes`, `bitsBelow`, `bitsAtLeast`; all that are given must hold. Rules apply to
algorithm and protocol assets. `status` is `acceptable`, `deprecated`, `legacy` or `disallowed`; the
worst matching rule in force wins. `from` is inclusive and `until` exclusive.

## What the validator rejects as a secret

- a key whose `material` is secret and that has a `value`
- any string, anywhere, containing `PRIVATE KEY-----`
- any field named `password`, `passphrase`, `secret`, `privateKey`, `private_key`, `token`, `apiKey`,
  `api_key` or `secretValue`, in any letter case, that holds a non-empty string

## What comes back

`run({ op: "analyze", dataset })` returns `summary`, `places`, `uses`, `assets`, `findings`,
`timeline`, `disagreements` and `profiles`. [LLM-GUIDE.md](LLM-GUIDE.md) says how to read each.
`run({ op: "provenance", dataset, subject })` returns every claim, look, adjudication and profile
rule that bears on one use, asset or place.
