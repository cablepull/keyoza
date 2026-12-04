# 7. Keyoza never carries secrets

- Status: accepted
- Date: 2026-12-03

## Context

An inventory of keys is one mistake away from being a store of keys. CycloneDX allows a CBOM to carry the material itself: `relatedCryptoMaterialProperties.value`, for types that include private keys, passwords and tokens.

## Decision

A key is known by fingerprint, identifier, type, size and location. The validator in both engines rejects a dataset in which a key of secret material carries a `value`, any string contains a PEM private key marker, or any field named like a secret (`password`, `token`, `secret`, `privateKey`, `apiKey` and their spellings) holds a string. Each rejection gives the path. Material that is not secret (public keys, digests, signatures, nonces and the like) may carry a value. The CycloneDX reader drops secret values on the way in and reports every drop with its JSON pointer; that is the one deliberate exception to the lossless round trip, decided by the author on 2026-12-03.

## Alternatives rejected

- **Refusing any CBOM that contains a secret value.** It stops the import over something the reader can fix and report.
- **Dropping every value.** It loses public keys and digests for no gain.

## Consequences

- The name-based check is a heuristic. It can reject an innocent field called `token`, and it cannot see a secret in a field with an innocent name.
- Examples use placeholder fingerprints that cannot be mistaken for real ones.
