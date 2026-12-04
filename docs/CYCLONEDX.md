# CycloneDX, field by field

Checked against `schema/bom-1.7.schema.json` in the CycloneDX specification repository on
2026-12-03. The reader accepts any BOM whose `bomFormat` is `CycloneDX`; the writer writes
`specVersion` 1.7. Code: [`src/cyclonedx.js`](../src/cyclonedx.js). Test: `node test/cyclonedx.mjs`.

## Reading: `KeyozaCycloneDX.read(entries, options)`

`entries` is a list of `{ bom, feed, place, observedAt }`. One BOM is one feed looking at one place.

| CycloneDX | Keyoza | Notes |
|---|---|---|
| the BOM | a feed | `feed.class` defaults to `vendorCbom`, `feed.vantage` to `declared` |
| `metadata.component` | a place | id is its `bom-ref`, else its name |
| `metadata.timestamp` | `observedAt` of every claim, `at` of the look | normalised to `YYYY-MM-DDTHH:MM:SSZ` |
| `compositions[].aggregate` | the look's `aggregate` | verbatim. A BOM with several compositions is `complete` only if all are. None means `not_specified` |
| component, `type: cryptographic-asset` | an asset; the whole component is kept in `cdx` | nested ones too |
| `bom-ref` | asset `id` | |
| `cryptoProperties.assetType` | `type` | `related-crypto-material` becomes `key` |
| `cryptoProperties.oid` | `oid` | |
| every other component, and every other top-level field | `carried.cyclonedx[]` | not analysed, written back |

**Algorithm** (`algorithmProperties`): `algorithmFamily` → `family` (the component name if absent),
`primitive` → `primitive`, `parameterSetIdentifier` → `parameterSet`, and → `bits` when it is all
digits, `mode` → `mode`, `ellipticCurve` or `curve` → `curve`.

**Certificate** (`certificateProperties`): `subjectName` → `subject`, `issuerName` → `issuer`,
`serialNumber` → `serial`, `notValidBefore` → `notBefore`, `notValidAfter` → `notAfter`,
`signatureAlgorithmRef` → `signatureAlgorithm`, `subjectPublicKeyRef` → `subjectKey`, `fingerprint`
→ `fingerprint`. `selfSigned` is set when subject and issuer names are equal. CycloneDX has no field
for the issuing certificate, so `issuerCert` is never set by the reader.

**Protocol** (`protocolProperties`): `type` → `protocol`, `version` → `version`, `cipherSuites[]` →
`suites[]` with `name` and `algorithms`, `cryptoRefArray` → `algorithms`.

**Related crypto material** (`relatedCryptoMaterialProperties`): `type` → `material`, `size` →
`bits`, `algorithmRef` → `algorithm`, `securedBy.algorithmRef` → `securedBy`, `creationDate` →
`createdAt`, `activationDate` → `activatedAt`, `expirationDate` → `expiresAt`, `fingerprint` →
`fingerprint`, `value` → `value` **only for material that is not secret**.

**Uses and claims.** A use is made for every cryptographic asset that nothing else in the BOM points
at, and for every one the BOM's own `dependencies` name from a component that is not a cryptographic
asset. The claim's attribute follows the feed's vantage point: `declared`, `present` for `found`,
`observed`. A `held` feed claims `managed` for keys and certificates. `evidence.occurrences` goes
into the claim's `evidence`.

**The report.** `read` returns `{ dataset, report }`. `report.stripped` lists every secret value that
was dropped, with its JSON pointer. `report.notes` lists every link that could not be followed, date
that could not be read, and nested asset that was lifted.

## Writing: `KeyozaCycloneDX.write(dataset, analysis)`

Returns `{ bom, sidecar }`.

| Keyoza | CycloneDX 1.7 |
|---|---|
| the dataset | `metadata.component`, `bom-ref` `keyoza:dataset:<id>` |
| each feed | `metadata.tools.components[]`, `bom-ref` `keyoza:feed:<id>` |
| each place | a component: the carried original if there was one, else type from the place or `platform` |
| each asset | the `cdx` component as read; for an asset that never was CycloneDX, `cryptoProperties` built from its fields |
| a use | `dependencies`: the place `dependsOn` the asset and what the use is `with` |
| an asset's chain | `dependencies`: the asset `dependsOn` what it rests on, including `issuerCert` |
| a look not read from a BOM | `compositions[]`: `{ aggregate, assemblies: [places] }` |
| a claim | `citations[]`: `pointers` to the component, `timestamp`, `attributedTo` the feed, `note` with the subject, attribute and value |
| coverage, place state, verdicts, managed, owner, lifecycle, `issuerCert`, `selfSigned`, boundary, ring | `properties` named `keyoza:*` on the component |
| everything carried | where it came from: `services`, `externalReferences`, `vulnerabilities`, `annotations`, `properties`, `citations`, `compositions`, `dependencies`; `formulation`, `declarations`, `definitions` from the first BOM that had them |

## What goes beside it: the sidecar

One merged BOM has one `metadata`, one `serialNumber` and one signature. The sidecar
(`keyoza: "sidecar-1"`) carries, in full: every source BOM's `metadata`, `serialNumber`, `version`
and `signature`; every feed with its looks; every claim and adjudication; every use with its purpose
and protection period; and, when an analysis is given, the summary, findings, disagreements and
coverage per place.

## What does not survive, on purpose or by necessity

| What | Why |
|---|---|
| The `value` of secret key material | Dropped on purpose and reported ([adr/0007](adr/0007-never-carry-secrets.md)) |
| Where a nested cryptographic component sat | It is written back at the top level, content unchanged |
| A second reading of the same `bom-ref` from another BOM | The first is kept; the note says so |
| XML and Protocol Buffers BOMs | Not read. JSON only |

## Properties Keyoza writes

`keyoza:contract`, `keyoza:dataset`, `keyoza:feed:class`, `keyoza:feed:vantage`, `keyoza:place`,
`keyoza:boundary`, `keyoza:ring`, `keyoza:place:state`, `keyoza:coverage:<vantage>`,
`keyoza:verdict:<profile>`, `keyoza:managed`, `keyoza:owner`, `keyoza:lifecycle`,
`keyoza:issuerCert`, `keyoza:selfSigned`. The schema says registration of property names in the
CycloneDX property taxonomy is optional; these are not registered.
