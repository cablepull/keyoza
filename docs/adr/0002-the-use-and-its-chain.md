# 2. The unit is a use, and its answer is a chain

- Status: accepted
- Date: 2026-12-03

## Context

A CBOM that says "RSA-2048, 400 occurrences" is a count, not an inventory. Cryptography matters in a place and for a purpose, and it rests on other cryptography: a protocol on cipher suites, suites on algorithms, a certificate on a key and an issuer, a key on wherever it is kept.

## Decision

The unit of analysis is a **use**: an asset in a place for a purpose, optionally `with` other assets such as the certificate a protocol presents. Asset types follow CycloneDX `assetType`: algorithm, certificate, protocol and related crypto material (called `key` in the contract). For each use the engine walks what it rests on and reports seven links in a fixed order: protocol, suite, algorithm, key, certificate, issuer, store. Each link is `yes`, `weak`, `unknown` or `na`. The first link that is weak or unknown is the finding. A use's own keys stop at the issuer: the issuing authority's keys are that authority's use, so one unmanaged root key does not mark every certificate under it.

## Alternatives rejected

- **A matrix of algorithm by count.** It hides the place, which is the thing someone has to go and fix.
- **A free-form dependency graph with no fixed links.** It cannot be read at a glance and cannot be compared between uses.
- **Cipher suites as a fifth asset type.** CycloneDX carries them inside the protocol, and the contract follows CycloneDX.

## Consequences

- Every use has the same seven cells, so absence in a chain has a place on screen.
- An algorithm asset is an algorithm at a parameter set; key size for a verdict is read from the algorithm asset, not the key.
- Combinations are not understood: a hybrid key exchange is judged by each algorithm in it (see docs/NEXT.md).
