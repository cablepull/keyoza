# Notes for the next version

Nothing here is decided. These are notes from the first build.

## Things the first build does not do

- **Combinations.** Keyoza judges each algorithm, not a combination. A hybrid key exchange (a
  classical and a post-quantum algorithm together) is flagged for its classical half at the end of
  a long protection period. CycloneDX has a `combiner` primitive; a rule that understands "safe if
  any member is acceptable" may be the way.
- **Use-aware rules.** A profile rule cannot see what an algorithm is used for. SHA-1 is carried as
  `legacy` because SP 800-131A treats signature generation, verification and other uses differently.
  A `purposes` condition on a rule, matched against `use.purpose`, would let a profile say so.
- **Key size on the key.** Rules read `bits` from the algorithm asset. A key whose size differs from
  its algorithm asset is not noticed.
- **Issuers from CycloneDX.** The reader never sets `issuerCert`, because the certificate
  properties have no field for it. `relatedCryptographicAssets` and issuer names could be matched.
- **XML and Protocol Buffers CBOMs.** JSON only.
- **The BSI profile.** It was not checked against the guideline. Someone needs to read the PDF and
  add key lengths, curves, hash functions and parameter sets with section numbers.
- **SP 800-131A Rev. 3.** A draft exists. When it is final, a new profile, not an edit to Rev. 2.
- **Certificate transparency and revocation.** `revoked` is not a state. A certificate's status
  could be a fourth held attribute.
- **Looks with a time window.** A look has one date. An observed feed really has a window; a use
  seen only at the edge of it is weaker evidence.
- **Scale.** The examples have tens of places. The canvas views draw every row; a few thousand
  places need grouping by boundary and a filter.

## Questions a fresh model could not settle from the skill

From the done-check in VERIFICATION.md. None has an answer yet.

- One use per protocol version, or one per cipher suite, when suites differ in standing?
- Which RSA family to write when a source says only "RSA 2048": the registry has no plain `RSA`.
- How to record what an observed feed saw of a certificate. Claims about certificates are only
  `managed`, `owner`, `lifecycle`; "the scan saw this certificate" lives on the use it is `with`.
- How to record an unsourced belief ("we think it encrypts at rest"). Today: not at all.
- `bits` for 3DES: nominal 168 or effective 112. No shipped rule reads it.
- A use that is `unmanaged` and also unconfirmed shows only the first kind.
- A TLS 1.3 suite names no key exchange, so a use built from a suite name alone carries no
  quantum-vulnerable algorithm and IR 8547 has nothing to say. That is a hole, and it looks clean.

## Ideas

- A view per profile: "what must change, by when" as a work list ordered by date.
- Group the Coverage view by boundary, with a row per boundary that can be opened.
- Diff two datasets: what appeared, what disappeared, what changed state.
- A `corrections` export in the family's sense: a file the user carries back to the source systems.
- Tempora deep links, if Tempora grows a stable link form for an entity.
- Registering the `keyoza:` property namespace in the CycloneDX property taxonomy.
- Validation of algorithm names against the registry's variant patterns, not only the family.
