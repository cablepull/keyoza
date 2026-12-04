# 8. CycloneDX is the reference model, read in and written out

- Status: accepted
- Date: 2026-12-03

## Context

CycloneDX is where CBOMs are defined (asset types, crypto properties, dependencies with `provides`, compositions). Checked for this build against the 1.7 JSON schema in the CycloneDX specification repository. The family's libraries each have their own contract, and Keyoza needs to say things a BOM has no field for: four states, coverage, disagreement.

## Decision

The input contract is Keyoza's own, with a reader and a writer for CycloneDX beside the engines (`src/cyclonedx.js`). Reading keeps each cryptographic component whole in the asset's `cdx` field and everything else of the BOM in `carried`. Writing produces one merged CBOM in CycloneDX 1.7 and a sidecar. What Keyoza knows beyond a BOM goes out twice: in the form the specification permits (`properties` named `keyoza:*`, `compositions` for looks, and one 1.7 `citation` per claim attributed to the feed, which is listed as a tool), and in full in the sidecar. Each source BOM's `metadata`, `serialNumber` and signature cannot sit in one merged document and go in the sidecar. The round trip is a test.

## Alternatives rejected

- **Making the contract CycloneDX itself with a sidecar.** The author chose the family pattern on 2026-12-03; and claims, looks and uses would all have lived in the sidecar anyway.
- **Putting the converter in both engines.** It is input and output, not analysis. One implementation, tested by round trip.

## Consequences

- A nested cryptographic component is written back at the top level; its content is unchanged.
- Properties in the `keyoza:` namespace are not registered in the CycloneDX property taxonomy; registration is optional per the schema.
- A new CycloneDX version means re-checking the reader, the writer and docs/CYCLONEDX.md.
